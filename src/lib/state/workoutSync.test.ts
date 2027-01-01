import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OutboxItem, SyncTable } from '#lib/db/types';

const idbStores = new Map<string, Map<string, Record<string, unknown>>>();
const remoteTables = new Map<string, Map<string, Record<string, unknown>>>();
const upsertCalls: Array<{ table: string; id: string; payload: Record<string, unknown>; onConflict?: string }> = [];

let onlineFlag = true;
let failUpsertForTable: string | null = null;
let upsertDelayMs = 0;
let onUpsertHook: ((table: string, payload: Record<string, unknown>) => Promise<void> | void) | null = null;

function getStore(name: string) {
  if (!idbStores.has(name)) idbStores.set(name, new Map());
  return idbStores.get(name)!;
}

function getRemote(name: string) {
  if (!remoteTables.has(name)) remoteTables.set(name, new Map());
  return remoteTables.get(name)!;
}

function keyFor(store: string, value: Record<string, unknown>): string {
  return String(store === 'profiles' ? value.user_id : store === 'meta' ? value.key : value.id);
}

vi.mock('#lib/db/idb', () => ({
  idbGet: async (store: string, key: string) => getStore(store).get(key) ?? null,
  idbGetAll: async (store: string) => [...getStore(store).values()],
  idbPut: async (store: string, value: Record<string, unknown>) => {
    getStore(store).set(keyFor(store, value), structuredClone(value));
  },
  idbPutMany: async (store: string, values: Record<string, unknown>[]) => {
    for (const v of values) {
      getStore(store).set(keyFor(store, v), structuredClone(v));
    }
  },
  idbPutBatchAtomic: async (ops: Array<{ store: string; value: Record<string, unknown> }>) => {
    for (const op of ops) {
      getStore(op.store).set(keyFor(op.store, op.value), structuredClone(op.value));
    }
  },
  idbDelete: async (store: string, key: string) => {
    getStore(store).delete(key);
  },
  idbDeleteOutboxIfUnchanged: async (expected: OutboxItem) => {
    const cur = getStore('outbox').get(expected.id) as unknown as OutboxItem | undefined;
    if (
      cur &&
      cur.updatedAt === expected.updatedAt &&
      JSON.stringify(cur.payload) === JSON.stringify(expected.payload)
    ) {
      getStore('outbox').delete(expected.id);
      return true;
    }
    return false;
  },
  idbClearAll: async () => {
    idbStores.clear();
  },
  idbClearSyncedCache: async (userId?: string) => {
    const outbox = [...getStore('outbox').values()] as unknown as OutboxItem[];
    const protectedByTable = new Map<SyncTable, Set<string>>();
    for (const item of outbox) {
      const set = protectedByTable.get(item.table) ?? new Set<string>();
      set.add(item.recordId);
      protectedByTable.set(item.table, set);
    }
    for (const table of ['workouts', 'workout_exercises', 'sets', 'profiles'] as SyncTable[]) {
      const p = protectedByTable.get(table);
      for (const [k, row] of [...getStore(table).entries()]) {
        if (p?.has(k)) continue;
        if (userId && row.user_id && String(row.user_id) !== userId) continue;
        getStore(table).delete(k);
      }
    }
    if (userId) {
      const hasPending = outbox.some(
        (i) => i.payload?.user_id === userId || (i.table === 'profiles' && i.recordId === userId),
      );
      if (!hasPending) getStore('meta').delete(`last_sync_at:${userId}`);
    }
  },
  enqueueOutbox: async (item: Record<string, unknown>) => {
    getStore('outbox').set(String(item.id), structuredClone(item));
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
          const rows = [...getRemote(table).values()].filter((r) =>
            filters.every((f) => (f.op === 'eq' ? r[f.col] === f.val : String(r[f.col] ?? '') >= String(f.val))),
          );
          return { data: rows[0] ?? null, error: null };
        },
        then: (resolve: (v: unknown) => void) => {
          const rows = [...getRemote(table).values()].filter((r) =>
            filters.every((f) => (f.op === 'eq' ? r[f.col] === f.val : String(r[f.col] ?? '') >= String(f.val))),
          );
          resolve({ data: rows, error: null });
        },
        upsert: async (payload: Record<string, unknown>, opts?: { onConflict?: string }) => {
          if (onUpsertHook) {
            await onUpsertHook(table, payload);
          }
          if (upsertDelayMs > 0) {
            await new Promise((r) => setTimeout(r, upsertDelayMs));
          }
          const keyCol = opts?.onConflict ?? (table === 'profiles' ? 'user_id' : 'id');
          upsertCalls.push({ table, id: String(payload[keyCol]), payload: structuredClone(payload), onConflict: opts?.onConflict });
          if (failUpsertForTable === table) {
            return { error: { message: `Simulated failure on ${table}` } };
          }
          getRemote(table).set(String(payload[keyCol]), structuredClone(payload));
          return { error: null };
        },
      };
      return builder;
    },
  };
  return {
    isSupabaseConfigured: true,
    supabaseConfigStatus: { ok: true, reason: null },
    getSupabase: () => client,
  };
});

function setUser(id: string, name: string) {
  return {
    id,
    email: `${id}@example.com`,
    displayName: name,
    avatarUrl: null,
    providers: ['google' as const],
    identities: [],
    aal: 'aal1' as const,
    isLocalOnly: false,
  };
}

describe('Local-first workout persistence & sync layer', () => {
  beforeEach(() => {
    idbStores.clear();
    remoteTables.clear();
    upsertCalls.length = 0;
    onlineFlag = true;
    failUpsertForTable = null;
    upsertDelayMs = 0;
    onUpsertHook = null;
    Object.defineProperty(globalThis, 'navigator', {
      value: { get onLine() { return onlineFlag; } },
      configurable: true,
    });
  });

  it('persists offline workout creation, editing, exercise removal, and completion atomically, then syncs on reconnection', async () => {
    const { authState } = await import('#lib/auth/auth.svelte');
    const { liftingState } = await import('./lifting.svelte');

    authState.user = setUser('user-1', 'User One');
    liftingState.resetSessionState();
    await liftingState.ensureLoaded();

    onlineFlag = false;
    const workout = await liftingState.startWorkout('Push Day');
    const we1 = await liftingState.addExerciseToWorkout(workout.id, 'barbell-bench-press-medium-grip', 2);
    const we2 = await liftingState.addExerciseToWorkout(workout.id, 'barbell-curl', 1);

    await liftingState.updateWorkoutDetails(workout.id, { name: 'Push Day Edited' });
    await liftingState.removeWorkoutExercise(we2.id);

    // Every mutation updated IDB stores and queued outbox entries
    expect(getStore('workouts').get(workout.id)?.name).toBe('Push Day Edited');
    expect(getStore('workout_exercises').get(we2.id)?.deleted_at).toBeTruthy();
    expect(getStore('outbox').has(`workout_exercises:${we2.id}`)).toBe(true);

    await liftingState.finishWorkout(workout.id, false);
    await new Promise((r) => setTimeout(r, 20));

    expect(liftingState.getWorkoutSyncStatus(workout.id)).toBe('Saved locally');
    expect(getRemote('workouts').size).toBe(0);

    // Simulate app restart while offline
    liftingState.resetSessionState();
    await liftingState.ensureLoaded();
    expect(liftingState.completedWorkouts.find((w) => w.id === workout.id)?.name).toBe('Push Day Edited');
    expect(liftingState.getWorkoutSyncStatus(workout.id)).toBe('Saved locally');

    // Reconnect and sync
    onlineFlag = true;
    await liftingState.syncNow();

    expect(liftingState.getWorkoutSyncStatus(workout.id)).toBe('Synced');
    expect(getStore('outbox').size).toBe(0);
    expect(getRemote('workouts').get(workout.id)?.name).toBe('Push Day Edited');
    expect(getRemote('workout_exercises').get(we1.id)?.deleted_at).toBeNull();
    expect(getRemote('workout_exercises').get(we2.id)?.deleted_at).toBeTruthy();
  });

  it('does not delete a newer outbox replacement when an older in-flight upload finishes (outbox race)', async () => {
    const { authState } = await import('#lib/auth/auth.svelte');
    const { liftingState } = await import('./lifting.svelte');

    authState.user = setUser('user-1', 'User One');
    liftingState.resetSessionState();
    await liftingState.ensureLoaded();

    const workout = await liftingState.startWorkout('Race Test');
    const we = await liftingState.addExerciseToWorkout(workout.id, 'barbell-bench-press-medium-grip', 1);
    const setId = liftingState.sets.find((s) => s.workout_exercise_id === we.id)!.id;

    let editedMidUpload = false;
    onUpsertHook = async (table) => {
      if (table === 'sets' && !editedMidUpload) {
        editedMidUpload = true;
        // Edit the set while the first upload of that set is in flight!
        await new Promise((r) => setTimeout(r, 5));
        await liftingState.updateSet(setId, { reps: 15, weight_kg: 110 });
      }
    };

    await liftingState.finishWorkout(workout.id, false);
    await new Promise((r) => setTimeout(r, 80));

    // The follow-up sync must have uploaded the newer edit (reps=15, weight_kg=110)
    expect(getStore('outbox').size).toBe(0);
    expect(getRemote('sets').get(setId)?.reps).toBe(15);
    expect(getRemote('sets').get(setId)?.weight_kg).toBe(110);
  });

  it('queues workouts, workout_exercises, and sets together on delete and restore', async () => {
    const { authState } = await import('#lib/auth/auth.svelte');
    const { liftingState } = await import('./lifting.svelte');

    authState.user = setUser('user-1', 'User One');
    liftingState.resetSessionState();
    await liftingState.ensureLoaded();

    onlineFlag = false;
    const workout = await liftingState.startWorkout('Delete/Restore');
    const we = await liftingState.addExerciseToWorkout(workout.id, 'barbell-curl', 1);
    const setId = liftingState.sets.find((s) => s.workout_exercise_id === we.id)!.id;

    await liftingState.deleteWorkouts([workout.id]);
    expect(getStore('workouts').get(workout.id)?.deleted_at).toBeTruthy();
    expect(getStore('workout_exercises').get(we.id)?.deleted_at).toBeTruthy();
    expect(getStore('sets').get(setId)?.deleted_at).toBeTruthy();
    expect(getStore('outbox').has(`workouts:${workout.id}`)).toBe(true);
    expect(getStore('outbox').has(`workout_exercises:${we.id}`)).toBe(true);
    expect(getStore('outbox').has(`sets:${setId}`)).toBe(true);

    await liftingState.restoreWorkouts([workout.id]);
    expect(getStore('workouts').get(workout.id)?.deleted_at).toBeNull();
    expect(getStore('workout_exercises').get(we.id)?.deleted_at).toBeNull();
    expect(getStore('sets').get(setId)?.deleted_at).toBeNull();
  });

  it('preserves routines, settings, and pending outbox across sign-out (both pending and empty outboxes) and isolates accounts', async () => {
    const { authState } = await import('#lib/auth/auth.svelte');
    const { liftingState } = await import('./lifting.svelte');

    // User A creates a routine, updates settings, and logs an offline workout
    authState.user = setUser('user-A', 'Alice');
    liftingState.resetSessionState();
    await liftingState.ensureLoaded();

    await liftingState.saveRoutine({ name: 'Alice PPL', items: [{ exercise_id: 'barbell-curl', target_sets: 3 }] });
    await liftingState.setMyEquipment(['barbell', 'dumbbell']);

    onlineFlag = false;
    const workoutA = await liftingState.startWorkout('Alice Offline Workout');
    await liftingState.addExerciseToWorkout(workoutA.id, 'barbell-curl', 1);
    await liftingState.finishWorkout(workoutA.id, false);
    await new Promise((r) => setTimeout(r, 20));

    // Sign out with pending outbox -> routines, settings, and pending workout preserved
    await authState.signOut();
    expect(getStore('outbox').size).toBe(3);
    expect(getStore('meta').get('lifting_data_v1:user-A')).toBeTruthy();

    // Switch to User B -> User B does NOT see User A's workouts/routines and cannot write to User A's meta key
    authState.user = setUser('user-B', 'Bob');
    await liftingState.ensureLoaded();
    expect(liftingState.workouts.length).toBe(0);
    expect(liftingState.routines.length).toBe(0);

    const workoutB = await liftingState.startWorkout('Bob Workout');
    await liftingState.finishWorkout(workoutB.id, false);
    await new Promise((r) => setTimeout(r, 20));

    // User A's meta key still has Alice's routine and workout untouched
    const aliceMeta = getStore('meta').get('lifting_data_v1:user-A') as { value: { routines: Array<{ name: string }> } };
    expect(aliceMeta.value.routines[0].name).toBe('Alice PPL');

    // Sign out User B with EMPTY outbox -> Bob's local lifting metadata (routines/settings) is STILL preserved!
    onlineFlag = true;
    await liftingState.syncNow(); // flushes Bob's outbox only, leaves Alice's outbox untouched
    expect(getStore('outbox').size).toBe(3); // Alice's 3 items still in outbox
    await authState.signOut();
    expect(getStore('meta').get('lifting_data_v1:user-B')).toBeTruthy();

    // Sign back in as Alice -> Alice's routine, settings, and offline workout restore immediately and sync
    authState.user = setUser('user-A', 'Alice');
    await liftingState.ensureLoaded();
    expect(liftingState.routines[0].name).toBe('Alice PPL');
    expect(liftingState.myEquipment).toEqual(['barbell', 'dumbbell']);
    expect(liftingState.completedWorkouts.some((w) => w.id === workoutA.id)).toBe(true);

    await liftingState.syncNow();
    expect(getStore('outbox').size).toBe(0);
    expect(getRemote('workouts').has(workoutA.id)).toBe(true);
  });
});
