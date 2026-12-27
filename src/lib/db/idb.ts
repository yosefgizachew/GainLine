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

export async function enqueueOutbox(item: OutboxItem): Promise<void> {
  // Coalesce by table+recordId using last-write-wins timestamp
  await idbPut('outbox', item);
}
