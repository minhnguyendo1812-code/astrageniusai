// IndexedDB for chats/folders + localStorage for settings
const DB_NAME = 'astra_genius';
const DB_VERSION = 1;
let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('chats')) db.createObjectStore('chats', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('folders')) db.createObjectStore('folders', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export const db = {
  async getAll(store) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, 'readonly');
      const req = t.objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },
  async put(store, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, 'readwrite');
      t.objectStore(store).put(value);
      t.oncomplete = () => resolve(value);
      t.onerror = () => reject(t.error);
    });
  },
  async delete(store, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, 'readwrite');
      t.objectStore(store).delete(key);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  },
  async clear(store) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, 'readwrite');
      t.objectStore(store).clear();
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }
};

// Settings via localStorage (small data)
export const settings = {
  get(key, def) {
    try { const v = localStorage.getItem('tm_' + key); return v === null ? def : JSON.parse(v); }
    catch { return def; }
  },
  set(key, value) {
    try { localStorage.setItem('tm_' + key, JSON.stringify(value)); } catch {}
  }
};

// Migration from old localStorage keys (backward-compat)
export async function migrateFromLocalStorage() {
  const oldChats = localStorage.getItem('tm_chats');
  if (oldChats) {
    try {
      const chats = JSON.parse(oldChats);
      if (Array.isArray(chats)) {
        for (const c of chats) await db.put('chats', c);
        localStorage.removeItem('tm_chats');
      }
    } catch {}
  }
}