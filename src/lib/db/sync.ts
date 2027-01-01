import { assertAuthenticatedUserId } from '#lib/auth/security';
import { enqueueOutbox, idbDelete, idbGet, idbGetAll, idbPut } from './idb';
import { getSupabase } from './supabase';
import type { OutboxItem, SyncTable } from './types';

const SYNC_TABLES: SyncTable[] = [
  'profiles',
  'weight_logs',
  'food_logs',
  'custom_foods',
  'saved_meals',
  'weekly_checkins',
  'body_measurements',
];

const OPTIONAL_SYNC_TABLES = new Set<SyncTable>(['body_measurements']);

function isMissingTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === 'PGRST205' || err.code === '42P01') return true;
  const msg = (err.message ?? '').toLowerCase();
  return msg.includes('schema cache') || (msg.includes('relation') && msg.includes('does not exist'));
}

function recordKey(table: SyncTable, record: Record<string, unknown>): string {
  return String(table === 'profiles' ? record.user_id : record.id);
}

/**
 * Last-write-wins helper based on ISO `updated_at`.
 */
function isNewerOrEqual(incomingUpdatedAt: string, existingUpdatedAt?: string): boolean {
  if (!existingUpdatedAt) return true;
  return new Date(incomingUpdatedAt).getTime() >= new Date(existingUpdatedAt).getTime();
}

export async function queueLocalWrite(
  table: SyncTable,
  record: Record<string, unknown>,
  isCloudUser: boolean,
): Promise<void> {
  assertAuthenticatedUserId(record.user_id as string | undefined);
  await idbPut(table, record);
  if (!isCloudUser) return;
  const recordId = recordKey(table, record);
  const outboxItem: OutboxItem = {
    id: `${table}:${recordId}`,
    table,
    recordId,
    payload: record,
    updatedAt: String(record.updated_at ?? new Date().toISOString()),
  };
  await enqueueOutbox(outboxItem);
}

export interface SyncResult {
  pushed: number;
  pulled: number;
  error: string | null;
}

function formatSyncError(raw: string): string {
  const low = raw.toLowerCase();
  if (low.includes('failed to fetch') || low.includes('network') || low.includes('timeout')) {
    return 'Network unavailable during cloud sync. Changes remain saved locally and will retry automatically.';
  }
  if (low.includes('jwt') || low.includes('expired') || low.includes('unauthorized')) {
    return 'Your session expired. Sign in again to resume cloud sync.';
  }
  if (low.includes('row-level security') || low.includes('permission denied')) {
    return 'Cloud permission denied for this record. Sign out and sign back in if this persists.';
  }
  return raw;
}

/**
 * Simple LWW sync:
 * 1) Push pending offline outbox entries using upsert (conflict on primary key).
 * 2) Pull rows updated since last sync cursor and merge with local cache via updated_at.
 */
export async function syncWithSupabase(userId: string): Promise<SyncResult> {
  const supabase = getSupabase();
  if (!supabase) return { pushed: 0, pulled: 0, error: null };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { pushed: 0, pulled: 0, error: 'offline' };
  }

  let pushed = 0;
  let pulled = 0;

  try {
    // 1. Flush outbox
    const outbox = await idbGetAll<OutboxItem>('outbox');
    const sorted = [...outbox].sort(
      (a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
    );

    for (const item of sorted) {
      const conflictCol = item.table === 'profiles' ? 'user_id' : 'id';
      const { error } = await supabase
        .from(item.table)
        .upsert(item.payload, { onConflict: conflictCol });
      if (error) {
        console.error(`[GainLine Sync] Push failed for ${item.table}:`, error.message);
        return { pushed, pulled, error: formatSyncError(error.message) };
      }
      await idbDelete('outbox', item.id);
      pushed += 1;
    }

    // 2. Pull updates since cursor (scoped per user so account switches/re-logins never miss data)
    const cursorKey = `last_sync_at:${userId}`;
    const cursorMeta = await idbGet<{ key: string; value: string }>('meta', cursorKey);
    const since = cursorMeta?.value ?? '1970-01-01T00:00:00.000Z';
    const nextCursor = new Date().toISOString();
    let optionalTableError: string | null = null;

    for (const table of SYNC_TABLES) {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('user_id', userId)
        .gte('updated_at', since);

      if (error) {
        console.error(`[GainLine Sync] Pull failed for ${table}:`, error.message);
        if (OPTIONAL_SYNC_TABLES.has(table) && isMissingTableError(error)) {
          optionalTableError = formatSyncError(error.message);
          continue;
        }
        return { pushed, pulled, error: formatSyncError(error.message) };
      }

      for (const remote of (data ?? []) as Record<string, unknown>[]) {
        const key = recordKey(table, remote);
        const local = await idbGet<Record<string, unknown>>(table, key);
        const remoteUpdated = String(remote.updated_at ?? '');
        const localUpdated = local ? String(local.updated_at ?? '') : undefined;
        if (isNewerOrEqual(remoteUpdated, localUpdated)) {
          await idbPut(table, remote);
          pulled += 1;
        }
      }
    }

    if (!optionalTableError) {
      await idbPut('meta', { key: cursorKey, value: nextCursor });
    }
    return { pushed, pulled, error: optionalTableError };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Sync failed';
    console.error('[GainLine Sync] Exception:', msg);
    return {
      pushed,
      pulled,
      error: formatSyncError(msg),
    };
  }
}

export async function fetchRemoteProfile(
  userId: string,
): Promise<{ profile: Record<string, unknown> | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { profile: null, error: null };
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    console.error('[TrackFuel Sync] fetchRemoteProfile failed:', error.message);
    return { profile: null, error: formatSyncError(error.message) };
  }
  if (!data) return { profile: null, error: null };
  await idbPut('profiles', data as Record<string, unknown>);
  return { profile: data as Record<string, unknown>, error: null };
}

export async function getOutboxCount(): Promise<number> {
  const items = await idbGetAll<OutboxItem>('outbox');
  return items.length;
}
