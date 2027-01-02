/**
 * Pure file helpers: streaming checksums the Web Crypto API lacks (MD5, CRC-32), hex dumps, file-type detection from
 * magic bytes, batch-rename patterns, password-based AES-GCM file encryption, HMAC and TOTP. Browser and Node 20+.
 */

// ---------- checksums ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

/** Streaming CRC-32: pass the previous value to continue across chunks. */
export function crc32(data: Uint8Array, prev = 0): number {
  let c = ~prev >>> 0;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);

/** MD5 of a byte array, as lowercase hex. For checksums only; MD5 isn't secure. */
export function md5(data: Uint8Array): string {
  const len = data.length;
  const padded = new Uint8Array(((len + 8) >>> 6) * 64 + 64);
  padded.set(data);
  padded[len] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, (len * 8) >>> 0, true);
  dv.setUint32(padded.length - 4, Math.floor(len / 0x20000000), true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const m = new Uint32Array(16);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) m[i] = dv.getUint32(off + i * 4, true);
    let a = a0, b = b0, c = c0, d = d0;
    for (let i = 0; i < 64; i++) {
      let f: number, g: number;
      if (i < 16) { f = (b & c) | (~b & d); g = i; }
      else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
      else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (b | ~d); g = (7 * i) % 16; }
      const tmp = d;
      d = c;
      c = b;
      const x = (a + f + K[i] + m[g]) >>> 0;
      b = (b + ((x << S[i]) | (x >>> (32 - S[i])))) >>> 0;
      a = tmp;
    }
    a0 = (a0 + a) >>> 0; b0 = (b0 + b) >>> 0; c0 = (c0 + c) >>> 0; d0 = (d0 + d) >>> 0;
  }
  const out = new DataView(new ArrayBuffer(16));
  [a0, b0, c0, d0].forEach((v, i) => out.setUint32(i * 4, v, true));
  return toHex(new Uint8Array(out.buffer));
}

export const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

// ---------- hex dump ----------

/** Classic 16-bytes-per-row hex dump with offsets and a printable-ASCII column. */
export function hexDump(bytes: Uint8Array, start = 0, width = 16): string {
  const rows: string[] = [];
  const half = width / 2;
  for (let i = 0; i < bytes.length; i += width) {
    const chunk = bytes.subarray(i, i + width);
    const hex = Array.from(chunk, (b) => b.toString(16).padStart(2, "0"));
    const left = hex.slice(0, half).join(" ").padEnd(half * 3 - 1);
    const right = hex.slice(half).join(" ").padEnd(half * 3 - 1);
    const text = Array.from(chunk, (b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : ".")).join("");
    rows.push(`${(start + i).toString(16).padStart(8, "0")}  ${left}  ${right}  |${text}|`);
  }
  return rows.join("\n");
}

// ---------- file type detection ----------

export interface FileKind { ext: string; mime: string; name: string }

const at = (b: Uint8Array, off: number, sig: number[]) => sig.every((x, i) => b[off + i] === x);
const ascii = (b: Uint8Array, off: number, s: string) => [...s].every((ch, i) => b[off + i] === ch.charCodeAt(0));

/** Identifies a file from its first bytes (pass at least the first 2 KB), ignoring its name. */
export function detectType(b: Uint8Array): FileKind | undefined {
  const k = (ext: string, mime: string, name: string) => ({ ext, mime, name });
  if (at(b, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return k("png", "image/png", "PNG image");
  if (at(b, 0, [0xff, 0xd8, 0xff])) return k("jpg", "image/jpeg", "JPEG image");
  if (ascii(b, 0, "GIF87a") || ascii(b, 0, "GIF89a")) return k("gif", "image/gif", "GIF image");
  if (ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP")) return k("webp", "image/webp", "WebP image");
  if (ascii(b, 0, "RIFF") && ascii(b, 8, "WAVE")) return k("wav", "audio/wav", "WAV audio");
  if (ascii(b, 0, "RIFF") && ascii(b, 8, "AVI ")) return k("avi", "video/x-msvideo", "AVI video");
  if (ascii(b, 4, "ftyp")) {
    const brand = String.fromCharCode(...b.subarray(8, 12));
    if (/^(avif|avis)/.test(brand)) return k("avif", "image/avif", "AVIF image");
    if (/^(heic|heix|mif1|msf1|hevc)/.test(brand)) return k("heic", "image/heic", "HEIC image");
    if (/^M4A/.test(brand)) return k("m4a", "audio/mp4", "M4A audio");
    if (/^qt/.test(brand)) return k("mov", "video/quicktime", "QuickTime video");
    if (/^3g/.test(brand)) return k("3gp", "video/3gpp", "3GP video");
    return k("mp4", "video/mp4", "MP4 video");
  }
  if (ascii(b, 0, "%PDF-")) return k("pdf", "application/pdf", "PDF document");
  if (at(b, 0, [0x50, 0x4b, 0x03, 0x04]) || at(b, 0, [0x50, 0x4b, 0x05, 0x06])) {
    const head = new TextDecoder("latin1").decode(b.subarray(0, Math.min(b.length, 4096)));
    if (head.includes("mimetypeapplication/epub+zip")) return k("epub", "application/epub+zip", "EPUB eBook");
    if (head.includes("mimetypeapplication/vnd.oasis.opendocument.text")) return k("odt", "application/vnd.oasis.opendocument.text", "OpenDocument text");
    if (head.includes("mimetypeapplication/vnd.oasis.opendocument.spreadsheet")) return k("ods", "application/vnd.oasis.opendocument.spreadsheet", "OpenDocument spreadsheet");
    if (head.includes("word/")) return k("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Word document");
    if (head.includes("xl/")) return k("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Excel workbook");
    if (head.includes("ppt/")) return k("pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "PowerPoint presentation");
    if (head.includes("AndroidManifest.xml")) return k("apk", "application/vnd.android.package-archive", "Android app");
    if (head.includes("META-INF/MANIFEST.MF")) return k("jar", "application/java-archive", "Java archive");
    return k("zip", "application/zip", "ZIP archive");
  }
  if (at(b, 0, [0x1f, 0x8b])) return k("gz", "application/gzip", "Gzip archive");
  if (ascii(b, 0, "Rar!\x1a\x07")) return k("rar", "application/vnd.rar", "RAR archive");
  if (at(b, 0, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) return k("7z", "application/x-7z-compressed", "7-Zip archive");
  if (ascii(b, 257, "ustar")) return k("tar", "application/x-tar", "TAR archive");
  if (at(b, 0, [0x42, 0x5a, 0x68])) return k("bz2", "application/x-bzip2", "Bzip2 archive");
  if (at(b, 0, [0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00])) return k("xz", "application/x-xz", "XZ archive");
  if (at(b, 0, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return k("doc", "application/msword", "Old Office document (.doc/.xls/.ppt)");
  if (ascii(b, 0, "{\\rtf")) return k("rtf", "application/rtf", "Rich Text document");
  if (ascii(b, 0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return k("mp3", "audio/mpeg", "MP3 audio");
  if (ascii(b, 0, "OggS")) return k("ogg", "audio/ogg", "Ogg media");
  if (ascii(b, 0, "fLaC")) return k("flac", "audio/flac", "FLAC audio");
  if (at(b, 0, [0x1a, 0x45, 0xdf, 0xa3])) return k("webm", "video/webm", "WebM / Matroska video");
  if (ascii(b, 0, "BM") && b.length > 14) return k("bmp", "image/bmp", "BMP image");
  if (at(b, 0, [0x00, 0x00, 0x01, 0x00])) return k("ico", "image/x-icon", "Windows icon");
  if (at(b, 0, [0x49, 0x49, 0x2a, 0x00]) || at(b, 0, [0x4d, 0x4d, 0x00, 0x2a])) return k("tif", "image/tiff", "TIFF image");
  if (ascii(b, 0, "8BPS")) return k("psd", "image/vnd.adobe.photoshop", "Photoshop document");
  if (ascii(b, 0, "wOFF")) return k("woff", "font/woff", "WOFF font");
  if (ascii(b, 0, "wOF2")) return k("woff2", "font/woff2", "WOFF2 font");
  if (at(b, 0, [0x00, 0x01, 0x00, 0x00, 0x00])) return k("ttf", "font/ttf", "TrueType font");
  if (ascii(b, 0, "OTTO")) return k("otf", "font/otf", "OpenType font");
  if (ascii(b, 0, "MZ")) return k("exe", "application/vnd.microsoft.portable-executable", "Windows program (.exe/.dll)");
  if (at(b, 0, [0x7f, 0x45, 0x4c, 0x46])) return k("elf", "application/x-elf", "Linux program (ELF)");
  if (at(b, 0, [0xcf, 0xfa, 0xed, 0xfe]) || at(b, 0, [0xca, 0xfe, 0xba, 0xbe])) return k("macho", "application/x-mach-binary", "macOS program");
  if (ascii(b, 0, "SQLite format 3")) return k("sqlite", "application/vnd.sqlite3", "SQLite database");
  if (at(b, 0, [0x00, 0x61, 0x73, 0x6d])) return k("wasm", "application/wasm", "WebAssembly module");
  if (ascii(b, 0, "DUENC1")) return k("duenc", "application/octet-stream", "DailyUse encrypted file");
  const head = b.subarray(0, 1024);
  const text = new TextDecoder("utf-8").decode(head).replace(/^﻿/, "").trimStart();
  const binary = head.some((x) => x === 0 || (x < 0x09) || (x > 0x0d && x < 0x20 && x !== 0x1b));
  if (binary || !b.length) return undefined;
  if (/^<svg[\s>]|^<\?xml[^>]*>\s*(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(text)) return k("svg", "image/svg+xml", "SVG image");
  if (/^<!doctype html|^<html[\s>]/i.test(text)) return k("html", "text/html", "HTML page");
  if (/^<\?xml/.test(text)) return k("xml", "application/xml", "XML document");
  if (/^[{[]/.test(text)) return k("json", "application/json", "JSON data (probably)");
  return k("txt", "text/plain", "Plain text");
}

// ---------- batch rename ----------

export interface RenameOptions { pattern: string; start?: number; pad?: number; find?: string; replace?: string; caseMode?: string; spaces?: string; date?: Date }

/** Splits a name at its last dot; dotfiles such as ".env" have no extension. */
export function splitName(name: string): { base: string; ext: string } {
  const i = name.lastIndexOf(".");
  return i > 0 ? { base: name.slice(0, i), ext: name.slice(i + 1) } : { base: name, ext: "" };
}

/**
 * New name for file number `index` (0-based) from a pattern with {name} {ext} {n} {date} {time}. Characters Windows
 * forbids are replaced, and the old extension is kept unless the pattern places {ext} itself.
 */
export function renameOne(name: string, index: number, o: RenameOptions): string {
  const { base, ext } = splitName(name);
  const b = o.find ? base.split(o.find).join(o.replace ?? "") : base;
  const d = o.date ?? new Date();
  const p2 = (x: number) => String(x).padStart(2, "0");
  const n = String((o.start ?? 1) + index).padStart(o.pad ?? 1, "0");
  const pattern = o.pattern || "{name}";
  let out = pattern
    .replace(/\{name\}/g, b)
    .replace(/\{n\}/g, n)
    .replace(/\{ext\}/g, ext)
    .replace(/\{date\}/g, `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`)
    .replace(/\{time\}/g, `${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`);
  if (o.caseMode === "lower") out = out.toLowerCase();
  else if (o.caseMode === "upper") out = out.toUpperCase();
  else if (o.caseMode === "title") out = out.toLowerCase().replace(/(^|[\s_-])(\p{L})/gu, (_, s: string, c: string) => s + c.toUpperCase());
  if (o.spaces === "dash") out = out.replace(/\s+/g, "-");
  else if (o.spaces === "underscore") out = out.replace(/\s+/g, "_");
  out = out.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").replace(/[. ]+$/, "") || "file";
  return pattern.includes("{ext}") || !ext ? out : `${out}.${ext}`;
}

/** Renames a whole list, adding " (2)", " (3)"… when results would collide. */
export function renameAll(names: string[], o: RenameOptions): string[] {
  const seen = new Map<string, number>();
  return names.map((nm, i) => {
    const out = renameOne(nm, i, o);
    const count = seen.get(out.toLowerCase()) ?? 0;
    seen.set(out.toLowerCase(), count + 1);
    if (!count) return out;
    const { base, ext } = splitName(out);
    return `${base} (${count + 1})${ext ? `.${ext}` : ""}`;
  });
}

// ---------- encryption ----------

const MAGIC = new TextEncoder().encode("DUENC1");
const ITERATIONS = 310_000;

async function deriveKey(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password) as BufferSource, "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/**
 * Encrypts bytes with a password: PBKDF2-SHA-256 → AES-256-GCM. Layout:
 * "DUENC1" | iterations (uint32 BE) | salt (16) | iv (12) | ciphertext + tag.
 */
export async function encryptBytes(data: Uint8Array, password: string, iterations = ITERATIONS): Promise<Uint8Array> {
  if (!password) throw new Error("Enter a password");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, iterations);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, data as BufferSource));
  const out = new Uint8Array(MAGIC.length + 32 + ct.length);
  out.set(MAGIC, 0);
  new DataView(out.buffer).setUint32(MAGIC.length, iterations);
  out.set(salt, MAGIC.length + 4);
  out.set(iv, MAGIC.length + 20);
  out.set(ct, MAGIC.length + 32);
  return out;
}

export async function decryptBytes(data: Uint8Array, password: string): Promise<Uint8Array> {
  if (data.length < MAGIC.length + 48 || !MAGIC.every((x, i) => data[i] === x)) throw new Error("This file wasn't encrypted with DailyUse");
  const iterations = new DataView(data.buffer, data.byteOffset).getUint32(MAGIC.length);
  if (iterations < 1000 || iterations > 10_000_000) throw new Error("This file wasn't encrypted with DailyUse");
  const key = await deriveKey(password, data.slice(MAGIC.length + 4, MAGIC.length + 20), iterations);
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.slice(MAGIC.length + 20, MAGIC.length + 32) as BufferSource }, key, data.slice(MAGIC.length + 32) as BufferSource));
  } catch {
    throw new Error("Wrong password, or the file was changed");
  }
}

export function bytesToBase64(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Base64 or Base64URL (with or without a data: prefix, whitespace or padding) → bytes. */
export function base64ToBytes(s: string): Uint8Array {
  const clean = s.replace(/^data:[^,]*,/, "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  if (!/^[A-Za-z0-9+/]*$/.test(clean) || clean.length % 4 === 1) throw new Error("That isn't valid Base64");
  const bin = atob(clean.padEnd(Math.ceil(clean.length / 4) * 4, "="));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

// ---------- HMAC and TOTP ----------

export type HmacAlgo = "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512";

export async function hmac(algorithm: HmacAlgo, key: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey("raw", key as BufferSource, { name: "HMAC", hash: algorithm }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, message as BufferSource));
}

/** RFC 4648 Base32 (the format authenticator apps use), ignoring spaces, dashes, case and padding. */
export function base32Decode(s: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = s.toUpperCase().replace(/[\s=-]/g, "");
  if (!clean || /[^A-Z2-7]/.test(clean)) throw new Error("The secret must be Base32: letters A–Z and digits 2–7");
  const out: number[] = [];
  let bits = 0, value = 0;
  for (const ch of clean) {
    value = ((value << 5) | alphabet.indexOf(ch)) & 0xffff;
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  return Uint8Array.from(out);
}

/** RFC 6238 time-based one-time password. */
export async function totp(secret: Uint8Array, timeMs: number, o: { step?: number; digits?: number; algorithm?: HmacAlgo } = {}): Promise<string> {
  const step = o.step ?? 30, digits = o.digits ?? 6;
  const counter = Math.floor(timeMs / 1000 / step);
  const msg = new Uint8Array(8);
  const dv = new DataView(msg.buffer);
  dv.setUint32(0, Math.floor(counter / 2 ** 32));
  dv.setUint32(4, counter >>> 0);
  const mac = await hmac(o.algorithm ?? "SHA-1", secret, msg);
  const off = mac[mac.length - 1] & 0x0f;
  const code = (((mac[off] & 0x7f) << 24) | (mac[off + 1] << 16) | (mac[off + 2] << 8) | mac[off + 3]) % 10 ** digits;
  return String(code).padStart(digits, "0");
}

/** Random string drawn from an alphabet with rejection sampling, so every character is equally likely. */
export function randomString(length: number, alphabet: string): string {
  const chars = [...new Set(alphabet)];
  if (!chars.length || length < 1) return "";
  if (chars.length > 256) throw new Error("Use at most 256 different characters");
  const limit = Math.floor(256 / chars.length) * chars.length;
  const out: string[] = [];
  while (out.length < length) {
    for (const b of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (b < limit) out.push(chars[b % chars.length]);
      if (out.length >= length) break;
    }
  }
  return out.join("");
}

// ---------- tar ----------

/** Reads a (ustar / GNU) tar archive: regular files only, with long names from prefix or GNU "././@LongLink". */
export function untar(data: Uint8Array): { name: string; data: Uint8Array }[] {
  const out: { name: string; data: Uint8Array }[] = [];
  const str = (off: number, len: number) => new TextDecoder().decode(data.subarray(off, off + len)).replace(/\0[\s\S]*$/, "");
  let off = 0;
  let longName = "";
  while (off + 512 <= data.length) {
    if (data.subarray(off, off + 512).every((x) => x === 0)) break;
    const size = parseInt(str(off + 124, 12).trim() || "0", 8);
    if (!Number.isFinite(size) || size < 0) throw new Error("This isn't a valid TAR archive");
    const type = String.fromCharCode(data[off + 156] || 0x30);
    const prefix = str(off + 257, 6).startsWith("ustar") ? str(off + 345, 155) : "";
    let name = longName || (prefix ? `${prefix}/${str(off, 100)}` : str(off, 100));
    longName = "";
    const body = data.subarray(off + 512, off + 512 + size);
    if (type === "L") longName = new TextDecoder().decode(body).replace(/\0[\s\S]*$/, "");
    else if ((type === "0" || type === "\0" || type === "7") && name) {
      name = name.replace(/^\.\//, "");
      out.push({ name, data: body.slice() });
    }
    off += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}
