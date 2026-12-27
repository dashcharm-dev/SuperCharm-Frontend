const key = 'supercharm.tempProject.v1';
const external = 'indexedDB';
let revision = 0;
let connection: Promise<IDBDatabase> | undefined;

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
  const wasExternal = localStorage.getItem(key) === external;
  try {
    localStorage.setItem(key, text);
    if (wasExternal || connection) void access('delete').catch(() => {});
    return;
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'QuotaExceededError')) throw error;
  }
  // Publish the pointer only after the larger snapshot is durable.
  await access('put', text);
  if (current === revision) localStorage.setItem(key, external);
}

export function clearTemporary() {
  ++revision;
  const wasExternal = localStorage.getItem(key) === external;
  localStorage.removeItem(key);
  if (wasExternal || connection) void access('delete').catch(() => {});
}

export async function readTemporary() {
  const value = localStorage.getItem(key);
  return value === external ? access('get') : value;
}
