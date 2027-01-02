/**
 * Hands files dropped on the home page to the tool the visitor picks next. The files stay in this tab's memory.
 * They are kept briefly after the first read because a tool can mount twice while its page is loading.
 */
const TTL = 30_000;
const GRACE = 3_000;
let pending: { files: File[]; until: number } | null = null;

export function setPendingFiles(files: File[], now = Date.now()) {
  pending = files.length ? { files, until: now + TTL } : null;
}

export function readPendingFiles(now = Date.now()): File[] {
  if (!pending || now > pending.until) {
    pending = null;
    return [];
  }
  pending.until = Math.min(pending.until, now + GRACE);
  return pending.files;
}
