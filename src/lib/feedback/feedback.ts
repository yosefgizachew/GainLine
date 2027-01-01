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
