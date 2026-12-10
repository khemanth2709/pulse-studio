const DB = "pulse-studio-local", VERSION = 2;
export function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      for (const name of ["presets", "sessions", "audio", "settings"]) {
        const store = database.objectStoreNames.contains(name) ? request.transaction.objectStore(name) : database.createObjectStore(name, { keyPath: "id" });
        if (name === "presets" && !store.indexNames.contains("name")) store.createIndex("name", "name", { unique: false });
        if (["presets", "sessions"].includes(name) && !store.indexNames.contains("updatedAt")) store.createIndex("updatedAt", "updatedAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Database upgrade is blocked by another open Pulse Studio tab."));
  });
}
export async function put(storeName, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => { const tx = db.transaction(storeName, "readwrite"); tx.objectStore(storeName).put(value); tx.oncomplete = () => { db.close(); resolve(value); }; tx.onerror = () => { db.close(); reject(tx.error); }; });
}
export async function all(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => { const r = db.transaction(storeName).objectStore(storeName).getAll(); r.onsuccess = () => { db.close(); resolve(r.result); }; r.onerror = () => { db.close(); reject(r.error); }; });
}
export async function get(storeName, id) {
  const db = await openDB();
  return new Promise((resolve, reject) => { const r = db.transaction(storeName).objectStore(storeName).get(id); r.onsuccess = () => { db.close(); resolve(r.result); }; r.onerror = () => { db.close(); reject(r.error); }; });
}
export async function remove(storeName, id) {
  const db = await openDB();
  return new Promise((resolve, reject) => { const tx = db.transaction(storeName, "readwrite"); tx.objectStore(storeName).delete(id); tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => { db.close(); reject(tx.error); }; });
}
