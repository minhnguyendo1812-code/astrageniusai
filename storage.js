let dbp = null;
function openDB() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open('astra_genius', 1);
    r.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('chats')) db.createObjectStore('chats', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('folders')) db.createObjectStore('folders', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}

export const db = {
  async getAll(s) {
    const d = await openDB();
    return new Promise((res, rej) => {
      const r = d.transaction(s, 'readonly').objectStore(s).getAll();
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  },
  async put(s, v) {
    const d = await openDB();
    return new Promise((res, rej) => {
      const t = d.transaction(s, 'readwrite');
      t.objectStore(s).put(v);
      t.oncomplete = () => res(v);
      t.onerror = () => rej(t.error);
    });
  },
  async del(s, k) {
    const d = await openDB();
    return new Promise((res, rej) => {
      const t = d.transaction(s, 'readwrite');
      t.objectStore(s).delete(k);
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
    });
  },
  async clear(s) {
    const d = await openDB();
    return new Promise((res, rej) => {
      const t = d.transaction(s, 'readwrite');
      t.objectStore(s).clear();
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
    });
  }
};

export const settings = {
  get(k, d) {
    try {
      const v = localStorage.getItem('tm_' + k);
      return v === null ? d : JSON.parse(v);
    } catch { return d; }
  },
  set(k, v) {
    try { localStorage.setItem('tm_' + k, JSON.stringify(v)); } catch {}
  }
};
