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
];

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

/**
 * Simple LWW sync:
 * 1) Push pending offline outbox entries using upsert (conflict on primary key).
 * 2) Pull rows updated since last sync cursor and merge with local cache via updated_at.
 */
export async function syncWithSupabase(userId: string): Promise<SyncResult> {
  const supabase = getSupabase();
  if (!supabase) return { pushed: 0, pulled: 0, error: null };
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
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
        return { pushed, pulled, error: error.message };
      }
      await idbDelete('outbox', item.id);
      pushed += 1;
    }

    // 2. Pull updates since cursor
    const cursorMeta = await idbGet<{ key: string; value: string }>('meta', 'last_sync_at');
    const since = cursorMeta?.value ?? '1970-01-01T00:00:00.000Z';
    const nextCursor = new Date().toISOString();

    for (const table of SYNC_TABLES) {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('user_id', userId)
        .gte('updated_at', since);

      if (error) {
        return { pushed, pulled, error: error.message };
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

    await idbPut('meta', { key: 'last_sync_at', value: nextCursor });
    return { pushed, pulled, error: null };
  } catch (err) {
    return {
      pushed,
      pulled,
      error: err instanceof Error ? err.message : 'Sync failed',
    };
  }
}

export async function getOutboxCount(): Promise<number> {
  const items = await idbGetAll<OutboxItem>('outbox');
  return items.length;
}
