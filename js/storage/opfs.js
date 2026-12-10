import * as db from "./idb.js";
export async function saveAudio(file, id) {
  if (navigator.storage?.getDirectory) {
    try {
      const root = await navigator.storage.getDirectory();
      const directory = await root.getDirectoryHandle("pulse-studio-audio", { create: true });
      const handle = await directory.getFileHandle(id, { create: true });
      const writable = await handle.createWritable(); await writable.write(file); await writable.close();
      return { stored: "opfs", id };
    } catch (error) { console.warn("OPFS write failed; storing audio in IndexedDB", error); }
  }
  await db.put("audio", { id, name: file.name, type: file.type, size: file.size, stored: "indexeddb", blob: file });
  return { stored: "indexeddb", id };
}
export async function readAudio(id) {
  try {
    if (navigator.storage?.getDirectory) {
      const root = await navigator.storage.getDirectory();
      const directory = await root.getDirectoryHandle("pulse-studio-audio");
      const handle = await directory.getFileHandle(id);
      return await handle.getFile();
    }
  } catch (error) { /* Continue to IndexedDB fallback. */ }
  const entry = await db.get("audio", id);
  return entry?.blob || null;
}
export async function deleteAudio(id) {
  try { const root = await navigator.storage.getDirectory(); const dir = await root.getDirectoryHandle("pulse-studio-audio"); await dir.removeEntry(id); } catch {}
  await db.remove("audio", id).catch(() => {});
}
