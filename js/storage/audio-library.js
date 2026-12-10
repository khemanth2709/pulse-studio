import * as db from "./idb.js";

const OPFS_DIRECTORY = "pulse-studio-audio";
const metadata = (file, id, storage) => ({
  id, name: file.name, type: file.type || "application/octet-stream", size: file.size,
  lastModified: file.lastModified || 0, stored: storage, updatedAt: Date.now()
});

export async function saveLocalAudio(file, id) {
  let opfsError = null;
  if (navigator.storage?.getDirectory) {
    try {
      const root = await navigator.storage.getDirectory();
      const directory = await root.getDirectoryHandle(OPFS_DIRECTORY, { create: true });
      const handle = await directory.getFileHandle(id, { create: true });
      const writer = await handle.createWritable({ keepExistingData: false });
      await writer.write(file);
      await writer.close();
      const info = metadata(file, id, "opfs");
      await db.put("audio", info);
      return { ...info, persistent: true };
    } catch (error) { opfsError = error; }
  }
  try {
    const info = metadata(file, id, "indexeddb");
    await db.put("audio", { ...info, blob: file });
    return { ...info, persistent: true, warning: opfsError ? `OPFS unavailable; used IndexedDB (${opfsError.message})` : "OPFS unavailable; used IndexedDB" };
  } catch (error) {
    return { ...metadata(file, id, "memory"), persistent: false, warning: `Audio is playable in this tab, but could not be saved locally: ${error.message}` };
  }
}

export async function readLocalAudio(id) {
  if (!id) return null;
  try {
    if (navigator.storage?.getDirectory) {
      const root = await navigator.storage.getDirectory();
      const directory = await root.getDirectoryHandle(OPFS_DIRECTORY);
      const handle = await directory.getFileHandle(id);
      return await handle.getFile();
    }
  } catch { /* fall through to IndexedDB */ }
  try {
    const record = await db.get("audio", id);
    return record?.blob || null;
  } catch { return null; }
}

export async function deleteLocalAudio(id) {
  if (!id) return;
  try {
    const root = await navigator.storage?.getDirectory?.();
    const directory = await root?.getDirectoryHandle(OPFS_DIRECTORY);
    await directory?.removeEntry(id);
  } catch { /* file may be stored in IndexedDB or already absent */ }
  await db.remove("audio", id).catch(() => {});
}

export async function getAudioLibrarySummary() {
  const records = await db.all("audio");
  const usage = await navigator.storage?.estimate?.().catch(() => null);
  return {
    count: records.length,
    totalBytes: records.reduce((sum, record) => sum + (record.size || record.blob?.size || 0), 0),
    opfsCount: records.filter(record => record.stored === "opfs").length,
    indexedDbCount: records.filter(record => record.stored === "indexeddb").length,
    quotaBytes: usage?.quota || null,
    usageBytes: usage?.usage || null
  };
}
