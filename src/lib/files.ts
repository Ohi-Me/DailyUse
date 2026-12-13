export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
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
