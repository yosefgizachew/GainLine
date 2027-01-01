import { beforeEach, describe, expect, it, vi } from 'vitest';

const idbStores = new Map<string, Map<string, Record<string, unknown>>>();
const remoteTables = new Map<string, Map<string, Record<string, unknown>>>();
let failRemoteProfileUpsert: string | null = null;
let failRemoteProfileSelect: string | null = null;
let failBodyMeasurementsSelect: { code?: string; message: string } | null = null;

function getStore(name: string) {
  if (!idbStores.has(name)) idbStores.set(name, new Map());
  return idbStores.get(name)!;
}

function getRemote(name: string) {
  if (!remoteTables.has(name)) remoteTables.set(name, new Map());
  return remoteTables.get(name)!;
}

vi.mock('#lib/db/idb', () => ({
  idbGet: async (store: string, key: string) => getStore(store).get(key) ?? null,
  idbGetAll: async (store: string) => [...getStore(store).values()],
  idbPut: async (store: string, value: Record<string, unknown>) => {
    const keyPath = store === 'profiles' ? 'user_id' : store === 'meta' ? 'key' : 'id';
    getStore(store).set(String(value[keyPath]), value);
  },
  idbPutMany: async (store: string, values: Record<string, unknown>[]) => {
    const keyPath = store === 'profiles' ? 'user_id' : store === 'meta' ? 'key' : 'id';
    for (const value of values) {
      getStore(store).set(String(value[keyPath]), value);
    }
  },
  idbPutBatchAtomic: async (ops: Array<{ store: string; value: Record<string, unknown> }>) => {
    for (const op of ops) {
      const keyPath = op.store === 'profiles' ? 'user_id' : op.store === 'meta' ? 'key' : 'id';
      getStore(op.store).set(String(op.value[keyPath]), op.value);
    }
  },
  idbDelete: async (store: string, key: string) => {
    getStore(store).delete(key);
  },
  idbDeleteOutboxIfUnchanged: async (expected: { id: string; updatedAt: string; payload: unknown }) => {
    const cur = getStore('outbox').get(expected.id) as
      | { updatedAt: string; payload: unknown }
      | undefined;
    if (cur && cur.updatedAt === expected.updatedAt && JSON.stringify(cur.payload) === JSON.stringify(expected.payload)) {
      getStore('outbox').delete(expected.id);
      return true;
    }
    return false;
  },
  idbClearAll: async () => {
    idbStores.clear();
  },
  idbClearSyncedCache: async () => {
    idbStores.clear();
  },
  enqueueOutbox: async (item: Record<string, unknown>) => {
    getStore('outbox').set(String(item.id), item);
  },
}));

vi.mock('#lib/db/supabase', () => {
  const client = {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      signOut: async () => ({ error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      mfa: { getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: 'aal1' } }) },
    },
    from: (table: string) => {
      const filters: Array<{ col: string; op: 'eq' | 'gte'; val: unknown }> = [];
      const builder = {
        select: () => builder,
        eq: (col: string, val: unknown) => {
          filters.push({ col, op: 'eq', val });
          return builder;
        },
        gte: (col: string, val: unknown) => {
          filters.push({ col, op: 'gte', val });
          return builder;
        },
        maybeSingle: async () => {
          if (table === 'profiles' && failRemoteProfileSelect) {
            return { data: null, error: { message: failRemoteProfileSelect } };
          }
          const rows = [...getRemote(table).values()].filter((r) =>
            filters.every((f) => (f.op === 'eq' ? r[f.col] === f.val : String(r[f.col] ?? '') >= String(f.val))),
          );
          return { data: rows[0] ?? null, error: null };
        },
        then: (resolve: (v: unknown) => void) => {
          if (table === 'profiles' && failRemoteProfileSelect) {
            resolve({ data: null, error: { message: failRemoteProfileSelect } });
            return;
          }
          if (table === 'body_measurements' && failBodyMeasurementsSelect) {
            resolve({ data: null, error: failBodyMeasurementsSelect });
            return;
          }
          const rows = [...getRemote(table).values()].filter((r) =>
            filters.every((f) => (f.op === 'eq' ? r[f.col] === f.val : String(r[f.col] ?? '') >= String(f.val))),
          );
          resolve({ data: rows, error: null });
        },
        upsert: async (payload: Record<string, unknown>, opts?: { onConflict?: string }) => {
          if (table === 'profiles' && failRemoteProfileUpsert) {
            return { error: { message: failRemoteProfileUpsert } };
          }
          const keyCol = opts?.onConflict ?? (table === 'profiles' ? 'user_id' : 'id');
          getRemote(table).set(String(payload[keyCol]), { ...payload });
          return { error: null };
        },
      };
      return builder;
    },
  };
  return {
    getSupabase: () => client,
    isSupabaseConfigured: true,
    supabaseConfigStatus: { ok: true, reason: null },
    validateSupabaseConfig: () => ({ ok: true, reason: null }),
  };
});

describe('Returning user login & onboarding persistence regression', () => {
  beforeEach(() => {
    idbStores.clear();
    remoteTables.clear();
    failRemoteProfileUpsert = null;
    failRemoteProfileSelect = null;
  });

  it('persists onboarding_completed=true + display_name to Supabase, survives logout/idbClearAll, and restores on re-login', async () => {
    const { authState } = await import('./auth.svelte');
    const { appState } = await import('#lib/state/app.svelte');
    const { resolveRouteGuard } = await import('./security');

    // 1. Fresh Google user signs in
    authState.initialized = true;
    authState.user = {
      id: 'user-yosef-1',
      email: 'yosef@example.com',
      displayName: 'Yosef',
      avatarUrl: null,
      providers: ['google'],
      identities: [{ id: 'id-1', provider: 'google', email: 'yosef@example.com' }],
      aal: 'aal1',
      isLocalOnly: false,
    };

    await appState.completeOnboarding({
      sex: 'male',
      age: 26,
      height_cm: 178,
      weight_kg: 78,
      activity_level: 'moderate',
      goal: 'gain',
      rate_magnitude_kg_per_week: 0.25,
      units: 'kg',
      target_kcal_override: 2850.6 as unknown as number, // verify integer rounding for Postgres
      estimated_tdee_override: 2575.4 as unknown as number,
    });

    // Verify persisted in remote Supabase profiles table
    const remoteProfile = getRemote('profiles').get('user-yosef-1');
    expect(remoteProfile).toBeDefined();
    expect(remoteProfile?.onboarding_completed).toBe(true);
    expect(remoteProfile?.display_name).toBe('Yosef');
    expect(Number.isInteger(remoteProfile?.target_kcal)).toBe(true);
    expect(Number.isInteger(remoteProfile?.estimated_tdee_kcal)).toBe(true);

    // 2. Logout wipes IDB and resets in-memory session state
    await authState.signOut();
    expect(authState.user).toBeNull();
    expect(appState.profile).toBeNull();
    expect(getStore('profiles').size).toBe(0);

    // 3. Returning user logs back in on a clean cache
    authState.user = {
      id: 'user-yosef-1',
      email: 'yosef@example.com',
      displayName: 'Yosef',
      avatarUrl: null,
      providers: ['google'],
      identities: [{ id: 'id-1', provider: 'google', email: 'yosef@example.com' }],
      aal: 'aal1',
      isLocalOnly: false,
    };

    await appState.loadFromCache();
    await appState.syncNow();

    expect(appState.profile?.onboarding_completed).toBe(true);
    expect(appState.profile?.display_name).toBe('Yosef');
    expect(
      resolveRouteGuard({
        initialized: true,
        loading: false,
        hasUser: true,
        onboardingCompleted: Boolean(appState.profile?.onboarding_completed),
        pathname: '/',
      }).redirectTo,
    ).toBeNull();
  });

  it('throws on cloud profile upsert failure instead of silently faking completion, and surfaces fetch errors instead of resetting onboarding', async () => {
    const { authState } = await import('./auth.svelte');
    const { appState } = await import('#lib/state/app.svelte');

    authState.initialized = true;
    authState.user = {
      id: 'user-err-1',
      email: 'err@example.com',
      displayName: 'Test',
      avatarUrl: null,
      providers: ['google'],
      identities: [{ id: 'id-2', provider: 'google' }],
      aal: 'aal1',
      isLocalOnly: false,
    };

    failRemoteProfileUpsert = 'new row violates check constraint';
    await expect(
      appState.completeOnboarding({
        sex: 'male',
        age: 26,
        height_cm: 178,
        weight_kg: 78,
        activity_level: 'moderate',
        goal: 'maintain',
        rate_magnitude_kg_per_week: 0,
        units: 'kg',
      }),
    ).rejects.toThrow('Could not save your profile to the cloud');

    // Transient select error must set lastSyncError so auth/callback does NOT treat user as new
    failRemoteProfileUpsert = null;
    failRemoteProfileSelect = 'Network timeout';
    appState.resetSessionState();
    await appState.loadFromCache();
    await appState.syncNow();
    expect(appState.profile).toBeNull();
    expect(appState.lastSyncError).toBeTruthy();
    expect(appState.profileError).toBeTruthy();
  });

  it('allows first-time user onboarding when optional body_measurements table is missing, while surfacing sync error', async () => {
    const { authState } = await import('./auth.svelte');
    const { appState } = await import('#lib/state/app.svelte');

    failRemoteProfileSelect = null;
    failBodyMeasurementsSelect = {
      code: 'PGRST205',
      message: "Could not find the table 'public.body_measurements' in the schema cache",
    };

    authState.user = {
      id: 'new-google-user',
      email: 'new@example.com',
      displayName: 'New User',
      avatarUrl: null,
      providers: ['google'],
      identities: [],
      aal: 'aal1',
      isLocalOnly: false,
    };

    await appState.loadFromCache();
    await appState.syncNow();

    expect(appState.profile).toBeNull();
    expect(appState.profileError).toBeNull();
    expect(appState.lastSyncError).toContain('body_measurements');
    failBodyMeasurementsSelect = null;
  });

  it('isolates profiles and sync cursors across account switches', async () => {
    const { authState } = await import('./auth.svelte');
    const { appState } = await import('#lib/state/app.svelte');

    getRemote('profiles').set('user-A', {
      user_id: 'user-A',
      display_name: 'Alice',
      onboarding_completed: true,
      updated_at: '2026-01-01T00:00:00.000Z',
    });
    getRemote('profiles').set('user-B', {
      user_id: 'user-B',
      display_name: 'Bob',
      onboarding_completed: true,
      updated_at: '2026-01-01T00:00:00.000Z',
    });

    // User A logs in
    authState.user = {
      id: 'user-A',
      email: 'a@example.com',
      displayName: 'Alice',
      avatarUrl: null,
      providers: ['google'],
      identities: [],
      aal: 'aal1',
      isLocalOnly: false,
    };
    await appState.loadFromCache();
    await appState.syncNow();
    expect(appState.profile?.display_name).toBe('Alice');

    // Switch to User B
    await authState.signOut();
    authState.user = {
      id: 'user-B',
      email: 'b@example.com',
      displayName: 'Bob',
      avatarUrl: null,
      providers: ['google'],
      identities: [],
      aal: 'aal1',
      isLocalOnly: false,
    };
    await appState.loadFromCache();
    await appState.syncNow();
    expect(appState.profile?.user_id).toBe('user-B');
    expect(appState.profile?.display_name).toBe('Bob');
    expect(appState.profile?.onboarding_completed).toBe(true);
  });
});
