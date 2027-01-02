import { beforeEach, describe, expect, it, vi } from 'vitest';

const idbMeta = new Map<string, Record<string, unknown>>();
const remoteFeedback = new Map<string, Record<string, unknown>>();
let onlineFlag = true;
let failInsert: string | null = null;
let failSelect: string | null = null;

vi.mock('#lib/db/idb', () => ({
  idbGet: async (_store: string, key: string) => idbMeta.get(key) ?? null,
  idbPut: async (_store: string, value: Record<string, unknown>) => {
    idbMeta.set(String(value.key), structuredClone(value));
  },
}));

vi.mock('#lib/db/supabase', () => ({
  getSupabase: () => ({
    from: () => ({
      upsert: async (payload: Record<string, unknown>) => {
        if (failInsert) return { error: { message: failInsert } };
        if (!remoteFeedback.has(String(payload.id))) {
          remoteFeedback.set(String(payload.id), {
            ...structuredClone(payload),
            created_at: payload.created_at ?? new Date().toISOString(),
          });
        }
        return { error: null };
      },
      select: () => ({
        eq: (_col: string, uid: string) => ({
          order: () => ({
            limit: async () => {
              if (failSelect) return { data: null, error: { message: failSelect } };
              const rows = Array.from(remoteFeedback.values()).filter((r) => r.user_id === uid);
              return { data: rows, error: null };
            },
          }),
        }),
      }),
    }),
  }),
}));

describe('Beta feedback submission & offline fallback', () => {
  beforeEach(() => {
    idbMeta.clear();
    remoteFeedback.clear();
    onlineFlag = true;
    failInsert = null;
    failSelect = null;
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        get onLine() {
          return onlineFlag;
        },
        userAgent: 'Vitest',
      },
      configurable: true,
    });
  });

  it('saves offline feedback locally with version/platform metadata and retries cleanly without duplicates', async () => {
    const { loadLocalFeedback, retryFeedbackItem, submitBetaFeedback } = await import('./feedback');

    onlineFlag = false;
    const res1 = await submitBetaFeedback({
      id: 'fb-1',
      userId: 'user-a',
      category: 'sync',
      route: '/lift',
      message: 'Workout sync badge stayed pending while offline.',
    });

    expect(res1.item.synced).toBe(false);
    expect(res1.error).toContain('Offline');
    expect(res1.item.app_version).toContain('TrackFuel');
    expect(res1.item.device_info?.platform).toBe('web');
    expect(remoteFeedback.size).toBe(0);

    const saved = await loadLocalFeedback('user-a');
    expect(saved.length).toBe(1);
    expect(saved[0].synced).toBe(false);

    // Reconnect and retry
    onlineFlag = true;
    const retry = await retryFeedbackItem('user-a', 'fb-1');
    expect(retry.synced).toBe(true);
    expect(retry.error).toBeNull();
    expect(remoteFeedback.size).toBe(1);

    // Duplicate submission with same id is a no-op
    const dup = await submitBetaFeedback({
      id: 'fb-1',
      userId: 'user-a',
      category: 'sync',
      route: '/lift',
      message: 'Workout sync badge stayed pending while offline.',
    });
    expect(dup.item.synced).toBe(true);
    expect(remoteFeedback.size).toBe(1);
  });

  it('retains feedback locally when cloud insert returns an error and isolates per user', async () => {
    const { loadLocalFeedback, submitBetaFeedback } = await import('./feedback');
    failInsert = 'Network timeout';

    const res = await submitBetaFeedback({
      id: 'fb-2',
      userId: 'user-a',
      category: 'bug',
      route: '/analytics',
      message: 'Radar chart tooltip clipped on narrow screen.',
    });

    expect(res.item.synced).toBe(false);
    expect(res.error).toBe('Network timeout');
    expect((await loadLocalFeedback('user-a')).length).toBe(1);
    expect((await loadLocalFeedback('user-b')).length).toBe(0);
  });

  it('syncs feedback across devices for the same user and surfaces cloud pull errors', async () => {
    const { submitBetaFeedback, syncFeedback } = await import('./feedback');

    // Device A submits feedback to cloud
    await submitBetaFeedback({
      id: 'fb-device-a',
      userId: 'user-a',
      category: 'sync',
      route: '/lift',
      message: 'Submitted from Device A.',
    });

    // Simulate Device B (empty local IDB) logging in with same Google account
    idbMeta.clear();
    const deviceBSync = await syncFeedback('user-a');
    expect(deviceBSync.error).toBeNull();
    expect(deviceBSync.list.map((r) => r.id)).toContain('fb-device-a');

    // Surface pull errors instead of silently falling back
    failSelect = 'Cloud permission denied';
    const errSync = await syncFeedback('user-a');
    expect(errSync.error).toBe('Cloud permission denied');
  });
});
