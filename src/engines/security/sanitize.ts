/**
 * Defences for content that came from somebody else's file: Word documents, eBooks, HTML pages, archives.
 * Browser only where it needs DOMParser; everything else is pure.
 */

/** Link target with control characters and spaces removed the way browsers read it, or "" if it could run code. */
export function safeUrl(raw: string | null | undefined, image = false): string {
  const url = (raw ?? "").trim();
  // Browsers ignore tabs, new lines and leading control characters inside a scheme ("java\nscript:").
  const seen = url.replace(/[\u0000-\u0020\u007f-\u00a0\u00ad\u200b-\u200f\u2028-\u202e\u2060\ufeff]/g, "");
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(seen)?.[1].toLowerCase();
  if (!scheme) return url;
  if (["http", "https", "mailto", "tel"].includes(scheme)) return url;
  if (image && /^data:image\/(png|jpe?g|gif|webp|avif|bmp);/i.test(seen)) return seen;
  return "";
}

const DROP = "script,iframe,frame,frameset,object,embed,applet,base,link,meta,noscript,template,portal,foreignObject,animate,set,animateTransform,animateMotion";
const URL_ATTRS = new Set(["href", "xlink:href", "src", "action", "formaction", "poster", "background", "cite", "data", "ping", "srcset"]);

/** Removes everything that can run code or load other pages from a parsed document, in place. */
export function cleanDocument(doc: Document): Document {
  doc.querySelectorAll(DROP).forEach((n) => n.remove());
  // querySelectorAll matches HTML names in lower case only; SVG and MathML ones are checked by name here.
  for (const el of [...doc.querySelectorAll("*")]) {
    if (/^(script|foreignobject|animate\w*|set|use)$/i.test(el.localName) && el.namespaceURI !== "http://www.w3.org/1999/xhtml") {
      el.remove();
      continue;
    }
    for (const a of [...el.attributes]) {
      const name = a.name.toLowerCase();
      if (name.startsWith("on") || name === "srcdoc" || name === "ping" || name === "srcset") el.removeAttribute(a.name);
      else if (URL_ATTRS.has(name)) {
        const ok = safeUrl(a.value, name === "src" || name === "poster");
        if (ok) el.setAttribute(a.name, ok);
        else el.removeAttribute(a.name);
      } else if (name === "style" && /expression\s*\(|javascript:|-moz-binding|behavior\s*:/i.test(a.value)) el.removeAttribute(a.name);
    }
  }
  return doc;
}

/** HTML fragment without scripts, event handlers, embedded pages or links that run code. */
export function cleanHtml(html: string): string {
  return cleanDocument(new DOMParser().parseFromString(html, "text/html")).body.innerHTML;
}

const DOC_POLICY =
  "default-src 'none'; img-src data: blob: https:; media-src data: blob:; style-src 'unsafe-inline'; font-src data:; form-action 'none'; base-uri 'none'";
const POLICY_TAG = `<meta http-equiv="Content-Security-Policy" content="${DOC_POLICY}">`;

/** Adds a policy that forbids scripts and network code to a whole document, so a saved copy is as safe as the preview. */
export function lockDocument(html: string): string {
  if (html.startsWith(`<!doctype html>${POLICY_TAG}`)) return html;
  // Always first in the file: a tag placed after hostile markup could be commented out by it.
  return `<!doctype html>${POLICY_TAG}${html.replace(/^\s*<!doctype[^>]*>/i, "")}`;
}

/* ───────────────────────── Archives ───────────────────────── */

export const UNPACK_LIMIT = 1024 * 1024 * 1024;
const MAX_ENTRIES = 20_000;
export class BombError extends Error {
  constructor() {
    super("This archive unpacks to far more data than a browser can hold");
  }
}

/** Throws when an archive claims to unpack to an unreasonable size ("zip bomb"). Pass each entry as it is listed. */
export function unpackGuard(packed: number, limit = UNPACK_LIMIT) {
  let total = 0, count = 0;
  return (size: number) => {
    total += size;
    count++;
    if (total > limit || count > MAX_ENTRIES || (total > 100 * 1024 * 1024 && total > packed * 300)) throw new BombError();
  };
}

/** Unzips after checking the declared sizes. fflate never writes more than an entry declares. */
export async function safeUnzip(bytes: Uint8Array, limit = UNPACK_LIMIT, wanted: (name: string) => boolean = () => true): Promise<Record<string, Uint8Array>> {
  const { unzipSync } = await import("fflate");
  const add = unpackGuard(bytes.length, limit);
  unzipSync(bytes, {
    filter: (f) => {
      add(f.originalSize);
      return false;
    },
  });
  return unzipSync(bytes, { filter: (f) => wanted(f.name) && f.name !== "__proto__" });
}

/** Gunzips piece by piece and stops as soon as the output passes the limit. */
export async function safeGunzip(bytes: Uint8Array, limit = UNPACK_LIMIT): Promise<Uint8Array> {
  const { Gunzip } = await import("fflate");
  const parts: Uint8Array[] = [];
  const add = unpackGuard(bytes.length, limit);
  let total = 0, ended = false;
  const g = new Gunzip((chunk, last) => {
    // One chunk is not one entry, so only its size is counted.
    if (total + chunk.length > limit) throw new BombError();
    total += chunk.length;
    parts.push(chunk);
    ended = last;
  });
  for (let i = 0; i < bytes.length; i += 65_536) g.push(bytes.subarray(i, i + 65_536), i + 65_536 >= bytes.length);
  if (!ended) throw new Error("The file ends too early");
  add(total);
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/* ───────────────────────── File names ───────────────────────── */

/** Removes hidden direction marks ("invoice\u202Efdp.exe" shows as "invoiceexe.pdf") and characters no system allows. */
export function safeFileName(name: string): string {
  const s = name
    .replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .replace(/[/\\:*?"<>|]/g, "_")
    .replace(/^\.+/, "")
    .trim();
  return [...s].slice(-180).join("") || "file";
}
