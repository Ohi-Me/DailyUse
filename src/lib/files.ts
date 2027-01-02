import { safeFileName } from "@/engines/security/sanitize";

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

/** Types a browser would open as a page. Saved as plain data instead, so a file never runs as part of this site. */
const ACTIVE = /html|svg|xml|javascript/i;

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(ACTIVE.test(blob.type) ? new Blob([blob], { type: "application/octet-stream" }) : blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeFileName(name);
  a.click();
  // Revoking immediately can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function baseName(name: string): string {
  return name.replace(/\.[^./\\]+$/, "") || "file";
}

/** Matches a file against registry extensions such as ["jpg", "png"]. */
export function hasExtension(file: File, accept: readonly string[]): boolean {
  const ext = file.name.slice(file.name.lastIndexOf(".") + 1).toLowerCase();
  return accept.includes(ext);
}

/** Turns a data: URL into bytes. fetch() can't be used for this: the site's policy blocks it for data: URLs. */
export function dataUrlBytes(url: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0));
}
