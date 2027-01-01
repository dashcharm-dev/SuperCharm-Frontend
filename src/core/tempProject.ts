const key = 'supercharm.tempProject.v1';
const external = 'indexedDB';
let revision = 0;
let connection: Promise<IDBDatabase> | undefined;
let writingExternal = false;

function openStore() {
  return connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('supercharm.tempProject', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('projects');
    request.onerror = () => { connection = undefined; reject(request.error); };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); connection = undefined; };
      resolve(db);
    };
  });
}

async function access(action: 'put' | 'get' | 'delete', text?: string) {
  const db = await openStore();
  return new Promise<string | undefined>((resolve, reject) => {
    const tx = db.transaction('projects', action === 'get' ? 'readonly' : 'readwrite');
    const store = tx.objectStore('projects');
    const result = action === 'get' ? store.get(key) :
      action === 'put' ? store.put(text, key) : store.delete(key);
    tx.oncomplete = () => resolve(result.result as string | undefined);
    tx.onabort = () => reject(tx.error);
  });
}

export async function saveTemporary(text: string) {
  const current = ++revision;
  const previous = localStorage.getItem(key);
  try {
    if (previous !== text) localStorage.setItem(key, text);
    if (previous === external || writingExternal) clearExternal();
    return;
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'QuotaExceededError')) throw error;
  }
  writingExternal = true;
  try {
    // Skip obsolete snapshots queued while IndexedDB was opening.
    await openStore();
    if (current !== revision) return;
    await access('put', text);
    if (current === revision) localStorage.setItem(key, external);
  } finally {
    if (current === revision) writingExternal = false;
  }
}

function clearExternal() {
  writingExternal = false;
  void access('delete').catch(() => {});
}

export function clearTemporary() {
  ++revision;
  const wasExternal = localStorage.getItem(key) === external;
  localStorage.removeItem(key);
  if (wasExternal || writingExternal) clearExternal();
}

export async function readTemporary() {
  const value = localStorage.getItem(key);
  return value === external ? access('get') : value;
}
