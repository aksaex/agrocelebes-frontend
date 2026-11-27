const DATABASE_NAME = 'agrocelebes_offline_v1';
const DATABASE_VERSION = 1;
const QUEUE_STORE = 'sync_queue';
const CACHE_STORE = 'cache_store';
export const OFFLINE_QUEUE_CHANGED_EVENT = 'agrocelebes:offline-queue-changed';

let databasePromise;

function openDatabase() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB tidak tersedia pada perangkat ini.'));
  }
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(QUEUE_STORE)) {
          database.createObjectStore(QUEUE_STORE, { keyPath: 'idempotency_key' });
        }
        if (!database.objectStoreNames.contains(CACHE_STORE)) {
          database.createObjectStore(CACHE_STORE, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Gagal membuka IndexedDB.'));
      request.onblocked = () => reject(new Error('Upgrade IndexedDB tertahan oleh tab aplikasi lain.'));
    }).catch(error => {
      databasePromise = undefined;
      throw error;
    });
  }
  return databasePromise;
}

function runTransaction(storeName, mode, operation) {
  return openDatabase().then(database => new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode);
    const store = transaction.objectStore(storeName);
    let result;
    try {
      result = operation(store);
    } catch (error) {
      reject(error);
      return;
    }
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error || new Error('Operasi IndexedDB gagal.'));
    transaction.onabort = () => reject(transaction.error || new Error('Operasi IndexedDB dibatalkan.'));
  }));
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Permintaan IndexedDB gagal.'));
  });
}

function notifyQueueChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(OFFLINE_QUEUE_CHANGED_EVENT));
  }
}

export async function getSyncQueue() {
  return runTransaction(QUEUE_STORE, 'readonly', store => requestResult(store.getAll()));
}

export async function putSyncQueueEntry(entry) {
  if (!entry || typeof entry.idempotency_key !== 'string' || !entry.idempotency_key) {
    throw new TypeError('Antrian wajib memiliki idempotency_key.');
  }
  await runTransaction(QUEUE_STORE, 'readwrite', store => store.put(entry));
  notifyQueueChanged();
}

export async function deleteSyncQueueEntry(idempotencyKey) {
  await runTransaction(QUEUE_STORE, 'readwrite', store => store.delete(idempotencyKey));
  notifyQueueChanged();
}

export async function getSyncQueueCount() {
  const entries = await getSyncQueue();
  return entries.length;
}

export async function getOfflineCache(key) {
  const entry = await runTransaction(CACHE_STORE, 'readonly', store => requestResult(store.get(key)));
  return entry?.value;
}

export async function setOfflineCache(key, value) {
  await runTransaction(CACHE_STORE, 'readwrite', store => store.put({ key, value }));
}
