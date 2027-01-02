import { APP_NAME, BUILD_STAMP } from '#lib/brand';
import { idbGet, idbPut } from '#lib/db/idb';
import { getSupabase } from '#lib/db/supabase';
import { getPlatform } from '#lib/platform/index';
import { uuid } from '#lib/units/convert';

export type FeedbackCategory = 'bug' | 'sync' | 'ui' | 'performance' | 'other';

export interface BetaFeedbackDeviceInfo {
  platform: string;
  userAgent: string;
  viewport: string;
}

export interface LocalFeedbackItem {
  id: string;
  user_id: string;
  category: FeedbackCategory;
  route: string;
  app_version: string;
  message: string;
  device_info?: BetaFeedbackDeviceInfo;
  created_at: string;
  synced: boolean;
  last_error?: string | null;
}

export function feedbackStorageKey(userId: string): string {
  return `beta_feedback_local:${userId}`;
}

export async function loadLocalFeedback(userId: string): Promise<LocalFeedbackItem[]> {
  if (!userId) return [];
  const saved = await idbGet<{ key: string; value: LocalFeedbackItem[] }>(
    'meta',
    feedbackStorageKey(userId),
  );
  return saved?.value ?? [];
}

async function saveLocalFeedback(userId: string, items: LocalFeedbackItem[]): Promise<void> {
  await idbPut('meta', { key: feedbackStorageKey(userId), value: items.slice(0, 20) });
}

function withTimeout<T>(promise: PromiseLike<T>, ms: number, msg: string): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error(msg)), ms)),
  ]);
}

async function pushFeedbackItem(item: LocalFeedbackItem): Promise<{ ok: boolean; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, error: 'Cloud service is not configured.' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, error: 'Offline: saved locally and ready to retry when back online.' };
  }

  try {
    const res = await withTimeout(
      supabase.from('beta_feedback').upsert(
        {
          id: item.id,
          user_id: item.user_id,
          category: item.category,
          route: item.route,
          app_version: item.app_version,
          message: item.message,
          device_info: item.device_info ?? {
            platform: getPlatform().name,
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
            viewport:
              typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '',
          },
        },
        { onConflict: 'id', ignoreDuplicates: true },
      ),
      10_000,
      'Request timed out while sending feedback.',
    );

    if (res.error) {
      return { ok: false, error: res.error.message };
    }
    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error while sending feedback.',
    };
  }
}

export async function submitBetaFeedback(input: {
  id?: string;
  userId: string;
  category: FeedbackCategory;
  route: string;
  message: string;
}): Promise<{ item: LocalFeedbackItem; list: LocalFeedbackItem[]; error: string | null }> {
  const cleanMsg = input.message.trim();
  if (cleanMsg.length < 5) {
    throw new Error('Please describe the issue in at least 5 characters.');
  }
  if (cleanMsg.length > 4000) {
    throw new Error('Message must be 4,000 characters or fewer.');
  }
  if (!input.userId) {
    throw new Error('Sign in to submit feedback.');
  }

  const existing = await loadLocalFeedback(input.userId);
  const existingItem = input.id ? existing.find((r) => r.id === input.id) : undefined;
  if (existingItem?.synced) {
    return { item: existingItem, list: existing, error: null };
  }

  const item: LocalFeedbackItem = existingItem ?? {
    id: input.id ?? uuid(),
    user_id: input.userId,
    category: input.category,
    route: input.route.trim(),
    app_version: `${APP_NAME} v${BUILD_STAMP.version} (${BUILD_STAMP.commit})`,
    message: cleanMsg,
    device_info: {
      platform: getPlatform().name,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      viewport: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '',
    },
    created_at: new Date().toISOString(),
    synced: false,
    last_error: null,
  };

  const push = await pushFeedbackItem(item);
  item.synced = push.ok;
  item.last_error = push.error;

  const list = [item, ...existing.filter((r) => r.id !== item.id)].slice(0, 20);
  await saveLocalFeedback(input.userId, list);
  return { item, list, error: push.error };
}

export async function retryFeedbackItem(
  userId: string,
  feedbackId: string,
): Promise<{ list: LocalFeedbackItem[]; synced: boolean; error: string | null }> {
  const existing = await loadLocalFeedback(userId);
  const target = existing.find((r) => r.id === feedbackId);
  if (!target) {
    return { list: existing, synced: false, error: 'Feedback item not found.' };
  }
  if (target.synced) {
    return { list: existing, synced: true, error: null };
  }

  const push = await pushFeedbackItem(target);
  const updated: LocalFeedbackItem = {
    ...target,
    synced: push.ok,
    last_error: push.error,
  };
  const list = existing.map((r) => (r.id === feedbackId ? updated : r));
  await saveLocalFeedback(userId, list);
  return { list, synced: push.ok, error: push.error };
}

export async function syncFeedback(
  userId: string,
): Promise<{ list: LocalFeedbackItem[]; error: string | null }> {
  if (!userId) return { list: [], error: null };
  let local = await loadLocalFeedback(userId);
  const supabase = getSupabase();
  if (!supabase) {
    return { list: local, error: 'Cloud service is not configured.' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { list: local, error: 'offline' };
  }

  let syncError: string | null = null;
  // 1. Push any unsynced local feedback items
  for (const item of local) {
    if (item.synced) continue;
    const push = await pushFeedbackItem(item);
    local = local.map((r) =>
      r.id === item.id ? { ...r, synced: push.ok, last_error: push.error } : r,
    );
    if (!push.ok && !syncError) {
      syncError = push.error;
    }
  }

  // 2. Pull remote feedback rows for this user across devices
  try {
    const res = await withTimeout(
      supabase
        .from('beta_feedback')
        .select('id,user_id,category,route,app_version,message,device_info,created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20),
      10_000,
      'Request timed out while loading feedback.',
    );

    if (res.error) {
      await saveLocalFeedback(userId, local);
      return { list: local, error: res.error.message };
    }

    const byId = new Map<string, LocalFeedbackItem>();
    for (const item of local) {
      if (!item.synced) {
        byId.set(item.id, item);
      }
    }
    for (const row of (res.data ?? []) as Array<{
      id: string;
      user_id: string;
      category: FeedbackCategory;
      route: string;
      app_version: string;
      message: string;
      device_info?: BetaFeedbackDeviceInfo;
      created_at: string;
    }>) {
      if (!byId.has(row.id)) {
        byId.set(row.id, {
          id: row.id,
          user_id: row.user_id,
          category: row.category,
          route: row.route,
          app_version: row.app_version,
          message: row.message,
          device_info: row.device_info,
          created_at: row.created_at,
          synced: true,
          last_error: null,
        });
      }
    }
    const merged = Array.from(byId.values())
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 20);
    await saveLocalFeedback(userId, merged);
    return { list: merged, error: syncError };
  } catch (err) {
    await saveLocalFeedback(userId, local);
    return {
      list: local,
      error: err instanceof Error ? err.message : 'Network error while syncing feedback.',
    };
  }
}
