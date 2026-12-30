/**
 * Files a visitor chose to keep, in this browser's IndexedDB. Nothing is stored unless they press Keep.
 * With a passphrase set, names and contents are stored only as AES-256-GCM ciphertext. The key is made from the
 * passphrase (PBKDF2), never stored, cannot be exported, and is dropped after a quiet spell or when the tab closes.
 */
export interface KeptFile {
  id: number;
  name: string;
  size: number;
  type: string;
  tool: string;
  savedAt: number;
  blob: Blob;
}
type Plain = Omit<KeptFile, "id">;
interface Sealed {
  iv: Uint8Array;
  data: ArrayBuffer;
}
/** What the database holds: a readable file, or one sealed box with everything about it inside. */
type Row = { id?: number } & (Plain | { size: number; sealed: Sealed });
interface LockRow {
  id: "lock";
  salt: Uint8Array;
  rounds: number;
  check: Sealed;
}

const DB = "dailyuse-space", STORE = "files", LOCK = "lock";
export const KEEP_LIMIT_MB = 100;
export const MIN_PASSPHRASE = 8;
const ROUNDS = 600_000;
const IDLE_MS = 10 * 60_000;

export class LockedError extends Error {
  constructor() {
    super("Your kept files are locked. Unlock them in My space first.");
  }
}

let key: CryptoKey | null = null;
let idle: ReturnType<typeof setTimeout> | undefined;
function touch() {
  clearTimeout(idle);
  if (key) idle = setTimeout(lockNow, IDLE_MS);
}
/** Forgets the key. The files stay, unreadable until the passphrase is typed again. */
export function lockNow() {
  key = null;
  clearTimeout(idle);
  if (typeof window !== "undefined") window.dispatchEvent(new Event("du-locked"));
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 2);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
      if (!r.result.objectStoreNames.contains(LOCK)) r.result.createObjectStore(LOCK, { keyPath: "id" });
    };
    r.onsuccess = () => {
      // Lets a newer version of the site in another tab update the database.
      r.result.onversionchange = () => r.result.close();
      resolve(r.result);
    };
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error("Close other DailyUse tabs and try again."));
  });
}

/** Runs one all-or-nothing transaction over both stores. */
async function transact<T>(mode: IDBTransactionMode, run: (files: IDBObjectStore, lock: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction([STORE, LOCK], mode);
      const req = run(tx.objectStore(STORE), tx.objectStore(LOCK));
      tx.oncomplete = () => resolve((req ? req.result : undefined) as T);
      tx.onerror = tx.onabort = () => reject(tx.error ?? new Error("This browser couldn't store the file."));
    });
  } finally {
    db.close();
  }
}

/* ───────────────────────── Sealing ───────────────────────── */

export async function makeKey(passphrase: string, salt: Uint8Array, rounds = ROUNDS): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as BufferSource, iterations: rounds, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function seal(k: CryptoKey, bytes: Uint8Array): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv, data: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, bytes as BufferSource) };
}
const unseal = async (k: CryptoKey, s: Sealed) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: s.iv as BufferSource }, k, s.data));

/** One box holds the name, type and contents together, so none of them can be read or swapped on its own. */
export async function sealFile(k: CryptoKey, f: Plain): Promise<Sealed> {
  const head = new TextEncoder().encode(JSON.stringify({ name: f.name, type: f.type, tool: f.tool, savedAt: f.savedAt }));
  const body = new Uint8Array(await f.blob.arrayBuffer());
  const all = new Uint8Array(4 + head.length + body.length);
  new DataView(all.buffer).setUint32(0, head.length);
  all.set(head, 4);
  all.set(body, 4 + head.length);
  return seal(k, all);
}
export async function openFile(k: CryptoKey, s: Sealed): Promise<Plain> {
  const all = await unseal(k, s);
  const n = new DataView(all.buffer).getUint32(0);
  const head = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n))) as Omit<Plain, "blob" | "size">;
  const blob = new Blob([all.subarray(4 + n) as BlobPart], { type: head.type });
  return { ...head, size: blob.size, blob };
}

/* ───────────────────────── Lock ───────────────────────── */

const lockRow = () => transact<LockRow | undefined>("readonly", (_f, l) => l.get("lock") as IDBRequest<LockRow | undefined>);
const rows = () => transact<Row[]>("readonly", (f) => f.getAll() as IDBRequest<Row[]>);

/** "none": no passphrase. "locked": one is needed. "open": it has been given in this tab. */
export async function lockState(): Promise<"none" | "locked" | "open"> {
  return (await lockRow()) ? (key ? "open" : "locked") : "none";
}

async function readAll(): Promise<KeptFile[]> {
  const list: KeptFile[] = [];
  for (const r of await rows()) {
    if (!("sealed" in r)) list.push(r as KeptFile);
    else if (key) list.push({ id: r.id!, ...(await openFile(key, r.sealed)) });
  }
  return list;
}

export async function unlock(passphrase: string): Promise<boolean> {
  const row = await lockRow();
  if (!row) return true;
  const k = await makeKey(passphrase, row.salt, row.rounds);
  try {
    await unseal(k, row.check);
  } catch {
    return false;
  }
  key = k;
  touch();
  return true;
}

/** Encrypts every kept file under a new passphrase. Files and lock change in one step, so a crash can't split them. */
export async function setLock(passphrase: string) {
  if (passphrase.length < MIN_PASSPHRASE) throw new Error(`Use at least ${MIN_PASSPHRASE} characters.`);
  if ((await lockState()) === "locked") throw new LockedError();
  const files = await readAll();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const k = await makeKey(passphrase, salt);
  const check = await seal(k, new TextEncoder().encode("dailyuse"));
  const sealed = await Promise.all(files.map(async (f) => ({ id: f.id, size: f.size, sealed: await sealFile(k, f) })));
  await transact("readwrite", (s, l) => {
    sealed.forEach((r) => s.put(r));
    l.put({ id: "lock", salt, rounds: ROUNDS, check } satisfies LockRow);
  });
  key = k;
  touch();
}

export async function removeLock() {
  if ((await lockState()) === "locked") throw new LockedError();
  const files = await readAll();
  await transact("readwrite", (s, l) => {
    files.forEach((f) => s.put(f));
    l.clear();
  });
  lockNow();
}

/* ───────────────────────── Files ───────────────────────── */

export async function keepFile(name: string, blob: Blob, tool: string) {
  const state = await lockState();
  if (state === "locked") throw new LockedError();
  const used = (await rows()).reduce((a, f) => a + f.size, 0);
  if (used + blob.size > KEEP_LIMIT_MB * 1024 * 1024) throw new Error(`Your space holds up to ${KEEP_LIMIT_MB} MB. Remove a file first.`);
  const file: Plain = { name, size: blob.size, type: blob.type, tool, savedAt: Date.now(), blob };
  const row: Row = key && state === "open" ? { size: blob.size, sealed: await sealFile(key, file) } : file;
  await transact("readwrite", (s) => s.add(row));
  touch();
}
export async function listKept(): Promise<KeptFile[]> {
  touch();
  return (await readAll()).sort((a, b) => b.savedAt - a.savedAt);
}
export const removeKept = (id: number) => transact("readwrite", (s) => void s.delete(id));
/** Removes every file and the passphrase. */
export async function clearKept() {
  await transact("readwrite", (s, l) => {
    s.clear();
    l.clear();
  });
  lockNow();
}
