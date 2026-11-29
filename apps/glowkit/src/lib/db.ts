/**
 * Local persistence. One IndexedDB record holds the whole app state (small, personal data).
 * Swappable: a Capacitor build can replace this module with @capacitor/preferences or SQLite
 * without touching the UI, because the app only calls load/save/clear.
 */
const DB = 'glowkit';
const STORE = 'kv';
const KEY = 'state';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(req.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

export const loadRaw = (): Promise<unknown> => tx('readonly', (s) => s.get(KEY));
export const saveRaw = (value: unknown): Promise<unknown> => tx('readwrite', (s) => s.put(value, KEY));
export const clearAll = (): Promise<unknown> => tx('readwrite', (s) => s.clear());

/** Ask the browser not to evict our data under storage pressure. Returns whether storage is persistent. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}
