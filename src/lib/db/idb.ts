import type { OutboxItem, SyncTable } from './types';

const DB_NAME = 'trackfuel_v1';
const DB_VERSION = 3;

const STORES: Array<SyncTable | 'outbox' | 'meta'> = [
  'profiles',
  'weight_logs',
  'food_logs',
  'custom_foods',
  'saved_meals',
  'weekly_checkins',
  'body_measurements',
  'workouts',
  'workout_exercises',
  'sets',
  'outbox',
  'meta',
];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const store of STORES) {
        if (!db.objectStoreNames.contains(store)) {
          const keyPath = store === 'profiles' ? 'user_id' : store === 'meta' ? 'key' : 'id';
          db.createObjectStore(store, { keyPath });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
    req.onblocked = () => {
      dbPromise = null;
    };
  });
  return dbPromise;
}

function hasIdb(): boolean {
  return typeof indexedDB !== 'undefined';
}

export async function idbGetAll<T>(store: SyncTable | 'outbox'): Promise<T[]> {
  if (!hasIdb()) return [];
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGet<T>(store: SyncTable | 'meta', key: string): Promise<T | null> {
  if (!hasIdb()) return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

function toPlainClone<T>(value: T): T {
  try {
    return JSON.parse(JSON.stringify(value)) as T;
  } catch {
    return value;
  }
}

export async function idbPut<T>(store: SyncTable | 'outbox' | 'meta', value: T): Promise<void> {
  if (!hasIdb()) return;
  const db = await openDb();
  const plain = toPlainClone(value);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(plain);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbPutMany<T>(store: SyncTable | 'outbox' | 'meta', values: T[]): Promise<void> {
  if (!hasIdb() || values.length === 0) return;
  const db = await openDb();
  const plains = values.map((v) => toPlainClone(v));
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    for (const item of plains) {
      os.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbPutBatchAtomic(
  ops: Array<{ store: SyncTable | 'outbox' | 'meta'; value: unknown }>,
): Promise<void> {
  if (!hasIdb() || ops.length === 0) return;
  const db = await openDb();
  const storeNames = [...new Set(ops.map((o) => o.store))];
  const prepared = ops.map((o) => ({ store: o.store, value: toPlainClone(o.value) }));
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, 'readwrite');
    for (const item of prepared) {
      tx.objectStore(item.store).put(item.value);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbDeleteOutboxIfUnchanged(expected: OutboxItem): Promise<boolean> {
  if (!hasIdb()) return false;
  const db = await openDb();
  const expectedPayloadJson = JSON.stringify(toPlainClone(expected.payload));
  return new Promise((resolve, reject) => {
    const tx = db.transaction('outbox', 'readwrite');
    const os = tx.objectStore('outbox');
    const getReq = os.get(expected.id);
    let deleted = false;
    getReq.onsuccess = () => {
      const current = getReq.result as OutboxItem | undefined;
      if (
        current &&
        current.updatedAt === expected.updatedAt &&
        JSON.stringify(current.payload) === expectedPayloadJson
      ) {
        os.delete(expected.id);
        deleted = true;
      }
    };
    tx.oncomplete = () => resolve(deleted);
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbDelete(store: SyncTable | 'outbox' | 'meta', key: string): Promise<void> {
  if (!hasIdb()) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbClearAll(): Promise<void> {
  if (!hasIdb()) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES, 'readwrite');
    for (const store of STORES) {
      tx.objectStore(store).clear();
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Clears synced cached data for the signing-out user while preserving:
 * - all pending offline outbox records,
 * - any local records referenced by pending outbox items,
 * - other users' cached records, and
 * - local lifting metadata (routines, settings, custom exercises, local-only data).
 */
export async function idbClearSyncedCache(userId?: string): Promise<void> {
  if (!hasIdb()) return;
  const outbox = await idbGetAll<OutboxItem>('outbox');

  const protectedByTable = new Map<SyncTable, Set<string>>();
  for (const item of outbox) {
    let set = protectedByTable.get(item.table);
    if (!set) {
      set = new Set<string>();
      protectedByTable.set(item.table, set);
    }
    set.add(item.recordId);
  }

  const dataStores: SyncTable[] = [
    'profiles',
    'weight_logs',
    'food_logs',
    'custom_foods',
    'saved_meals',
    'weekly_checkins',
    'body_measurements',
    'workouts',
    'workout_exercises',
    'sets',
  ];

  for (const table of dataStores) {
    const protectedKeys = protectedByTable.get(table);
    const rows = await idbGetAll<Record<string, unknown>>(table);
    for (const row of rows) {
      const key = String(table === 'profiles' ? row.user_id : row.id);
      if (protectedKeys?.has(key)) continue;
      if (userId && row.user_id && String(row.user_id) !== userId) continue;
      await idbDelete(table, key);
    }
  }

  if (userId) {
    const hasPendingForUser = outbox.some(
      (item) => item.payload?.user_id === userId || (item.table === 'profiles' && item.recordId === userId),
    );
    if (!hasPendingForUser) {
      await idbDelete('meta', `last_sync_at:${userId}`);
    }
  }
}

export async function enqueueOutbox(item: OutboxItem): Promise<void> {
  // Coalesce by table+recordId using last-write-wins timestamp
  await idbPut('outbox', item);
}
