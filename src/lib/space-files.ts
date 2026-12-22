/** Files a visitor chose to keep, in this browser's IndexedDB. Nothing is stored unless they press Keep. */
export interface KeptFile {
  id: number;
  name: string;
  size: number;
  type: string;
  tool: string;
  savedAt: number;
  blob: Blob;
}
const DB = "dailyuse-space", STORE = "files";
export const KEEP_LIMIT_MB = 100;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = run(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error ?? req.error);
    });
  } finally {
    db.close();
  }
}

export async function keepFile(name: string, blob: Blob, tool: string) {
  const used = (await listKept()).reduce((a, f) => a + f.size, 0);
  if (used + blob.size > KEEP_LIMIT_MB * 1024 * 1024) throw new Error(`Your space holds up to ${KEEP_LIMIT_MB} MB. Remove a file first.`);
  await withStore("readwrite", (s) => s.add({ name, size: blob.size, type: blob.type, tool, savedAt: Date.now(), blob }));
}
export const listKept = async () => (await withStore<KeptFile[]>("readonly", (s) => s.getAll())).sort((a, b) => b.savedAt - a.savedAt);
export const removeKept = (id: number) => withStore("readwrite", (s) => s.delete(id));
export const clearKept = () => withStore("readwrite", (s) => s.clear());
