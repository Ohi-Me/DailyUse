/**
 * File, archive and encryption tools on the shared file template. fflate does ZIP and Gzip; checksums, type
 * detection, renaming, TAR and AES-GCM live in src/engines/files/files.ts.
 */
import { BombError, safeGunzip, safeUnzip } from "@/engines/security/sanitize";
import { ToolError } from "@/engines/types";
import { formatBytes } from "@/lib/files";
import { num, type FieldDef } from "../parts/fields";
import type { FileToolConfig } from "../templates/file-types";
import { fNum, fSelect, fSeg, fText, fToggle, showIf } from "./files-pdf";

const eng = () => import("@/engines/files/files");
const ANY = ["*"];
const bytesOf = async (f: File) => new Uint8Array(await f.arrayBuffer());
const fArea = (id: string, label: string, def: string, placeholder: string, rows = 8): FieldDef => ({ id, label, kind: "textarea", default: def, placeholder, rows, mono: true });
const fPass = (id: string, label: string): FieldDef => ({ id, label, kind: "text", default: "", placeholder: "Password" });

/** Keeps archive paths but drops "..", "." and absolute parts (zip-slip), so names are safe to download. */
const safePath = (p: string) => p.replace(/\\/g, "/").split("/").filter((s) => s && s !== "." && s !== "..").join("/");
const flat = (p: string) => safePath(p).replace(/\//g, "__");

export const FILE_CONFIGS_FILES: Record<string, FileToolConfig> = {
  "files.zip-files": {
    accept: ANY, multiple: true, minFiles: 1, maxSizeMB: 1024, action: "Create ZIP", inputLabel: "Choose files to put in a ZIP",
    fields: [fText("name", "ZIP name", "archive"), fSeg("level", "Compression", [["6", "Normal"], ["9", "Smallest"], ["0", "None (fastest)"]])],
    run: async (files, v, ctx) => {
      const { zip } = await import("fflate");
      const entries: Record<string, [Uint8Array, { level: 0 | 6 | 9 }]> = {};
      const used = new Set<string>();
      for (const [i, f] of files.entries()) {
        ctx.progress(`Adding ${i + 1} of ${files.length}`);
        let name = f.name;
        for (let k = 2; used.has(name.toLowerCase()); k++) name = f.name.replace(/(\.[^.]*)?$/, (e) => ` (${k})${e}`);
        used.add(name.toLowerCase());
        entries[name] = [await bytesOf(f), { level: Number(v.level) as 0 | 6 | 9 }];
      }
      const out = await new Promise<Uint8Array>((res, rej) => zip(entries, (err, data) => (err ? rej(err) : res(data))));
      const total = files.reduce((s, f) => s + f.size, 0);
      return { files: [{ name: `${(v.name || "archive").replace(/\.zip$/i, "")}.zip`, blob: new Blob([out as BlobPart], { type: "application/zip" }) }], stats: [{ label: "Files", value: String(files.length) }, { label: "Original", value: formatBytes(total) }, { label: "ZIP", value: `${formatBytes(out.length)} (${total ? Math.max(0, Math.round((1 - out.length / total) * 100)) : 0}% smaller)` }] };
    },
  },
  "files.unzip": {
    accept: ["zip", "cbz", "jar", "apk", "docx", "xlsx", "pptx", "epub", "odt"], maxSizeMB: 1024, action: "Extract", inputLabel: "Choose a ZIP file",
    hint: "Folders inside the ZIP are kept in the file names (folder__file). Password-protected ZIPs aren't supported.",
    run: async ([f]) => {
      let entries: Record<string, Uint8Array>;
      try { entries = await safeUnzip(await bytesOf(f)); } catch (e) { if (e instanceof BombError) throw new ToolError(`“${f.name}” is not safe to open`, e.message); throw new ToolError(`“${f.name}” couldn't be extracted`, /encrypt/i.test(String(e)) ? "Password-protected ZIPs aren't supported." : "It may be damaged or use an unsupported compression method."); }
      const kept = Object.entries(entries).filter(([p]) => !p.endsWith("/") && safePath(p));
      if (!kept.length) throw new ToolError("The ZIP is empty");
      return {
        files: kept.map(([p, d]) => ({ name: flat(p), blob: new Blob([d as BlobPart]) })),
        text: kept.map(([p, d]) => `${formatBytes(d.length).padStart(10)}  ${safePath(p)}`).join("\n"), textName: "contents.txt",
        stats: [{ label: "Files", value: String(kept.length) }, { label: "Unpacked size", value: formatBytes(kept.reduce((s, [, d]) => s + d.length, 0)) }],
      };
    },
  },
  "files.extract-tar": {
    accept: ["tar", "tgz", "gz"], maxSizeMB: 1024, action: "Extract", inputLabel: "Choose a .tar, .tar.gz or .tgz file",
    run: async ([f]) => {
      const { untar } = await eng();
      let data: Uint8Array = await bytesOf(f);
      if (data[0] === 0x1f && data[1] === 0x8b) {
        try { data = await safeGunzip(data); } catch (e) { if (e instanceof BombError) throw new ToolError(`“${f.name}” is not safe to open`, e.message); throw new ToolError(`“${f.name}” isn't a valid gzip file`); }
      }
      let entries: { name: string; data: Uint8Array }[];
      try { entries = untar(data); } catch { throw new ToolError(`“${f.name}” isn't a TAR archive`, "For a single gzipped file use Gzip Decompress."); }
      if (!entries.length) throw new ToolError("No files found in the archive", "For a single gzipped file use Gzip Decompress.");
      return { files: entries.map((e) => ({ name: flat(e.name), blob: new Blob([e.data as BlobPart]) })), text: entries.map((e) => `${formatBytes(e.data.length).padStart(10)}  ${safePath(e.name)}`).join("\n"), textName: "contents.txt", stats: [{ label: "Files", value: String(entries.length) }] };
    },
  },
  "files.gzip-compress": {
    accept: ANY, multiple: true, perFile: true, maxSizeMB: 1024, action: "Compress", inputLabel: "Choose files to gzip",
    fields: [fSeg("level", "Compression", [["6", "Normal"], ["9", "Smallest"], ["1", "Fastest"]])],
    run: async ([f], v) => {
      const { gzipSync } = await import("fflate");
      const out = gzipSync(await bytesOf(f), { level: Number(v.level) as 1 | 6 | 9, filename: f.name, mtime: f.lastModified });
      return { files: [{ name: `${f.name}.gz`, blob: new Blob([out as BlobPart], { type: "application/gzip" }) }], stats: [{ label: "Size", value: `${formatBytes(f.size)} → ${formatBytes(out.length)}` }] };
    },
  },
  "files.gzip-decompress": {
    accept: ["gz", "gzip", "tgz"], multiple: true, perFile: true, maxSizeMB: 1024, action: "Decompress", inputLabel: "Choose .gz files",
    run: async ([f]) => {
      const data = await bytesOf(f);
      let out: Uint8Array;
      try { out = await safeGunzip(data); } catch (e) { if (e instanceof BombError) throw new ToolError(`“${f.name}” is not safe to open`, e.message); throw new ToolError(`“${f.name}” isn't a valid gzip file`); }
      let name = f.name.replace(/\.(tgz|gz|gzip)$/i, (m) => (m.toLowerCase() === ".tgz" ? ".tar" : ""));
      if (data[3] & 0x08) {
        const end = data.indexOf(0, 10);
        const stored = end > 10 ? new TextDecoder("latin1").decode(data.subarray(10, end)) : "";
        if (safePath(stored)) name = flat(stored);
      }
      return { files: [{ name: name || "file", blob: new Blob([out as BlobPart]) }], stats: [{ label: "Size", value: `${formatBytes(f.size)} → ${formatBytes(out.length)}` }] };
    },
  },
  "files.file-checksum": {
    accept: ANY, multiple: true, maxSizeMB: 1024, action: "Calculate checksums", inputLabel: "Choose files",
    fields: [fSelect("algo", "Algorithms", [["all", "MD5, SHA-1, SHA-256, SHA-512, CRC-32"], ["SHA-256", "SHA-256 only"], ["MD5", "MD5 only"], ["SHA-1", "SHA-1 only"], ["SHA-512", "SHA-512 only"]]), fText("expect", "Expected checksum to compare (optional)", "", "Paste the checksum from the download page")],
    run: async (files, v, ctx) => {
      const { md5, crc32, toHex } = await eng();
      const want = (v.expect ?? "").trim().toLowerCase().replace(/^(sha\d+|md5)[:=\s]*/, "");
      const lines: string[] = [];
      let matched = "";
      for (const [i, f] of files.entries()) {
        ctx.progress(`Hashing ${i + 1} of ${files.length}: ${f.name}`);
        const data = await bytesOf(f);
        const sums: [string, string][] = [];
        const add = (label: string, value: string) => { sums.push([label, value]); if (want && value === want) matched = `${f.name} (${label})`; };
        if (v.algo === "all" || v.algo === "MD5") add("MD5", md5(data));
        for (const a of ["SHA-1", "SHA-256", "SHA-512"] as const) if (v.algo === "all" || v.algo === a) add(a, toHex(new Uint8Array(await crypto.subtle.digest(a, data as BufferSource))));
        if (v.algo === "all") add("CRC-32", crc32(data).toString(16).padStart(8, "0"));
        lines.push(`${f.name}  (${formatBytes(f.size)})`, ...sums.map(([l, s]) => `  ${l.padEnd(8)} ${s}`), "");
      }
      return {
        text: lines.join("\n").trim(), textName: "checksums.txt",
        stats: want ? [{ label: "Comparison", value: matched ? `✓ Match: ${matched}` : "✗ No match. The file may be damaged or different." }] : [{ label: "Files", value: String(files.length) }],
      };
    },
  },
  "files.compare-files": {
    accept: ANY, multiple: true, minFiles: 2, maxSizeMB: 1024, action: "Compare", inputLabel: "Choose two files",
    run: async (files) => {
      if (files.length !== 2) throw new ToolError("Choose exactly two files");
      const { toHex, hexDump } = await eng();
      const [a, b] = await Promise.all(files.map(bytesOf));
      const [ha, hb] = await Promise.all([a, b].map(async (d) => toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", d as BufferSource)))));
      let first = -1, diffs = 0;
      for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { if (first < 0) first = i; diffs++; }
      const same = ha === hb;
      const from = Math.max(0, first - (first % 16) - 16);
      return {
        stats: [{ label: "Result", value: same ? "✓ Identical" : "✗ Different" }, { label: "Sizes", value: `${formatBytes(a.length)} / ${formatBytes(b.length)}` }, ...(same ? [] : [{ label: "First difference", value: `byte ${first.toLocaleString()} (0x${first.toString(16)})` }, { label: "Bytes that differ", value: diffs.toLocaleString() }])],
        text: same ? `SHA-256 of both: ${ha}` : `${files[0].name}\n${hexDump(a.subarray(from, from + 48), from)}\n\n${files[1].name}\n${hexDump(b.subarray(from, from + 48), from)}\n\nSHA-256\n${ha}  ${files[0].name}\n${hb}  ${files[1].name}`,
        textName: "comparison.txt",
      };
    },
  },
  "files.hex-viewer": {
    accept: ANY, maxSizeMB: 4096, action: "Show hex", inputLabel: "Choose any file",
    fields: [fText("offset", "Start at byte (decimal or 0x hex)", "0"), fNum("length", "Bytes to show", "4096", { min: 16, max: 262144, step: 16 })],
    run: async ([f], v) => {
      const { hexDump, detectType } = await eng();
      const raw = (v.offset ?? "0").trim();
      const start = Math.max(0, /^0x/i.test(raw) ? parseInt(raw, 16) || 0 : Number(raw) || 0);
      if (start >= f.size) throw new ToolError(`The file is only ${f.size.toLocaleString()} bytes long`);
      const len = Math.min(262144, Math.max(16, Math.floor(num(v.length) || 4096)));
      const bytes = new Uint8Array(await f.slice(start, start + len).arrayBuffer());
      const kind = detectType(new Uint8Array(await f.slice(0, 4096).arrayBuffer()));
      return { text: hexDump(bytes, start), textName: `${f.name}.hex.txt`, stats: [{ label: "File size", value: `${f.size.toLocaleString()} bytes` }, { label: "Showing", value: `0x${start.toString(16)}–0x${(start + bytes.length - 1).toString(16)}` }, { label: "Detected type", value: kind?.name ?? "Unknown binary" }] };
    },
  },
  "files.file-type-checker": {
    accept: ANY, multiple: true, maxSizeMB: 8192, action: "Check files", inputLabel: "Choose files to identify",
    hint: "Only the first few kilobytes are read, so huge files are fine.",
    run: async (files) => {
      const { detectType, splitName } = await eng();
      const alias: [string, string][] = [["jpg", "jpeg"], ["jpg", "jfif"], ["tif", "tiff"], ["html", "htm"], ["zip", "cbz"], ["mp4", "m4v"], ["doc", "xls"], ["doc", "ppt"], ["doc", "msg"], ["exe", "dll"], ["gz", "tgz"], ["mp3", "mpga"], ["ogg", "oga"], ["ogg", "opus"], ["webm", "mkv"], ["xml", "plist"], ["xml", "svg"]];
      let mismatches = 0;
      const lines = await Promise.all(files.map(async (f) => {
        const k = detectType(new Uint8Array(await f.slice(0, 4096).arrayBuffer()));
        const ext = splitName(f.name).ext.toLowerCase();
        const same = !k || !ext || k.ext === ext || (k.ext === "txt" && !["png", "jpg", "jpeg", "gif", "pdf", "zip", "docx", "xlsx", "mp3", "mp4", "exe"].includes(ext)) || (k.ext === "json" && ext !== "png") || alias.some((p) => p.includes(k.ext) && p.includes(ext));
        if (!same) mismatches++;
        return `${same ? "✓" : "⚠"} ${f.name}\n    Contents: ${k ? `${k.name} (.${k.ext}, ${k.mime})` : "unknown binary data"}${same ? "" : `\n    The .${ext} extension doesn't match the contents. Rename it to .${k!.ext} to open it.`}`;
      }));
      return { text: lines.join("\n\n"), textName: "file-types.txt", stats: [{ label: "Files", value: String(files.length) }, { label: "Wrong extension", value: String(mismatches) }] };
    },
  },
  "files.batch-rename": {
    accept: ANY, multiple: true, reorder: true, maxSizeMB: 1024, action: "Rename files", inputLabel: "Choose files to rename",
    fields: [
      fText("pattern", "New name pattern", "{name}", "{name} {n} {date} {time} {ext}", "Tags: {name} original name · {n} number · {date} today · {time} now · {ext} extension"),
      fNum("start", "Numbers start at", "1", { min: 0, step: 1 }),
      fNum("pad", "Number digits", "2", { min: 1, max: 6, step: 1 }),
      fText("find", "Find in names (optional)", ""), fText("replace", "Replace with", ""),
      fSeg("case", "Letter case", [["keep", "Keep"], ["lower", "lower"], ["upper", "UPPER"], ["title", "Title"]]),
      fSeg("spaces", "Spaces", [["keep", "Keep"], ["dash", "→ -"], ["underscore", "→ _"]]),
    ],
    hint: "Files are numbered in the order listed; drag to reorder. Then download them all as a ZIP.",
    run: async (files, v) => {
      const { renameAll } = await eng();
      const names = renameAll(files.map((f) => f.name), { pattern: v.pattern, start: num(v.start) || 0, pad: num(v.pad) || 1, find: v.find, replace: v.replace, caseMode: v.case, spaces: v.spaces });
      return { files: files.map((f, i) => ({ name: names[i], blob: f })), text: files.map((f, i) => `${f.name}  →  ${names[i]}`).join("\n"), textName: "renamed.txt" };
    },
  },
  "files.split-file": {
    accept: ANY, maxSizeMB: 4096, action: "Split file", inputLabel: "Choose a large file",
    fields: [fSeg("by", "Split by", [["size", "Part size"], ["count", "Number of parts"]]), showIf(fNum("mb", "Part size", "25", { suffix: "MB", min: 0.1 }), (v) => v.by !== "count"), showIf(fNum("parts", "Parts", "4", { min: 2, max: 500, step: 1 }), (v) => v.by === "count")],
    hint: "Parts are named file.ext.001, .002 … Join them again with Join Files, 7-Zip, or `copy /b` on Windows.",
    run: async ([f], v) => {
      const size = v.by === "count" ? Math.ceil(f.size / Math.min(500, Math.max(2, Math.floor(num(v.parts) || 4)))) : Math.floor(Math.max(0.1, num(v.mb) || 25) * 1024 * 1024);
      const count = Math.ceil(f.size / size);
      if (count < 2) throw new ToolError("The file is smaller than one part", "Choose a smaller part size.");
      if (count > 1000) throw new ToolError("That would make more than 1,000 parts", "Choose a bigger part size.");
      return { files: Array.from({ length: count }, (_, i) => ({ name: `${f.name}.${String(i + 1).padStart(3, "0")}`, blob: f.slice(i * size, (i + 1) * size) })), stats: [{ label: "Parts", value: String(count) }, { label: "Part size", value: formatBytes(size) }] };
    },
  },
  "files.join-files": {
    accept: ANY, multiple: true, reorder: true, minFiles: 2, maxSizeMB: 4096, action: "Join files", inputLabel: "Choose the parts (.001, .002 …)",
    fields: [fText("name", "Output name (optional)", "")],
    hint: "Numbered parts are joined in number order; otherwise in the order listed (drag to change it).",
    run: async (files, v) => {
      const sorted = files.every((f) => /\.\d{3}$/.test(f.name)) ? [...files].sort((a, b) => a.name.localeCompare(b.name)) : files;
      const name = (v.name ?? "").trim() || sorted[0].name.replace(/\.\d{3}$/, "") || "joined";
      const blob = new Blob(sorted);
      return { files: [{ name, blob }], stats: [{ label: "Parts", value: String(files.length) }, { label: "Size", value: formatBytes(blob.size) }] };
    },
  },
  "files.file-to-base64": {
    accept: ANY, maxSizeMB: 20, action: "Encode", inputLabel: "Choose a file",
    fields: [fSeg("as", "Output", [["raw", "Base64"], ["uri", "Data URI"], ["url", "Base64URL"]])],
    run: async ([f], v) => {
      const { bytesToBase64, detectType } = await eng();
      const data = await bytesOf(f);
      const b64 = bytesToBase64(data);
      const mime = f.type || detectType(data.subarray(0, 4096))?.mime || "application/octet-stream";
      const text = v.as === "uri" ? `data:${mime};base64,${b64}` : v.as === "url" ? b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : b64;
      return { text, textName: `${f.name}.b64.txt`, stats: [{ label: "File", value: formatBytes(f.size) }, { label: "Base64", value: formatBytes(text.length) }] };
    },
  },
  "files.base64-to-file": {
    accept: [], action: "Decode to file", inputLabel: "",
    fields: [fArea("b64", "Base64 or data URI", "", "data:image/png;base64,iVBORw0… or just the Base64 text", 10), fText("name", "File name (optional)", "", "Detected automatically")],
    run: async (_f, v) => {
      const { base64ToBytes, detectType } = await eng();
      const src = (v.b64 ?? "").trim();
      if (!src) throw new ToolError("Paste some Base64 first");
      let data: Uint8Array;
      try { data = base64ToBytes(src); } catch { throw new ToolError("That isn't valid Base64", "Check for missing characters at the start or end."); }
      const kind = detectType(data.subarray(0, 4096));
      const mime = src.match(/^data:([^;,]+)/)?.[1] ?? kind?.mime ?? "application/octet-stream";
      const name = (v.name ?? "").trim() || `decoded.${kind?.ext ?? "bin"}`;
      return { files: [{ name, blob: new Blob([data as BlobPart], { type: mime }) }], stats: [{ label: "Detected", value: kind?.name ?? "Binary data" }, { label: "Size", value: formatBytes(data.length) }] };
    },
  },
  "files.text-encoding-converter": {
    accept: ["txt", "csv", "tsv", "srt", "vtt", "md", "html", "htm", "xml", "json", "log", "ini", "cfg", "sub", "nfo", "sql", "js", "css", "py", "java", "c", "cpp", "h", "cs", "php", "rb"], multiple: true, perFile: true, action: "Convert", inputLabel: "Choose text files",
    fields: [
      fSelect("from", "Current encoding", [["auto", "Detect (UTF-8 or Windows-1252)"], ["utf-8", "UTF-8"], ["utf-16le", "UTF-16 LE"], ["utf-16be", "UTF-16 BE"], ["windows-1252", "Windows-1252 (Western)"], ["iso-8859-1", "ISO-8859-1 (Latin-1)"], ["iso-8859-2", "ISO-8859-2 (Central Europe)"], ["windows-1250", "Windows-1250"], ["windows-1251", "Windows-1251 (Cyrillic)"], ["koi8-r", "KOI8-R"], ["windows-1256", "Windows-1256 (Arabic)"], ["iso-8859-7", "ISO-8859-7 (Greek)"], ["windows-1254", "Windows-1254 (Turkish)"], ["shift_jis", "Shift_JIS (Japanese)"], ["euc-jp", "EUC-JP"], ["gbk", "GBK (Chinese)"], ["gb18030", "GB18030"], ["big5", "Big5 (Traditional Chinese)"], ["euc-kr", "EUC-KR (Korean)"], ["windows-874", "Windows-874 (Thai)"], ["windows-1258", "Windows-1258 (Vietnamese)"]]),
      fSeg("eol", "Line endings", [["keep", "Keep"], ["lf", "LF (Mac/Linux)"], ["crlf", "CRLF (Windows)"]]),
      fToggle("bom", "Add UTF-8 BOM (helps Excel open CSV)"),
    ],
    hint: "Fixes garbled characters such as Ã© or â€™, and subtitles showing the wrong letters. Output is UTF-8.",
    run: async ([f], v) => {
      const data = await bytesOf(f);
      let enc = v.from || "auto";
      if (enc === "auto") {
        if (data[0] === 0xff && data[1] === 0xfe) enc = "utf-16le";
        else if (data[0] === 0xfe && data[1] === 0xff) enc = "utf-16be";
        else { try { new TextDecoder("utf-8", { fatal: true }).decode(data); enc = "utf-8"; } catch { enc = "windows-1252"; } }
      }
      let text: string;
      try { text = new TextDecoder(enc).decode(data).replace(/^﻿/, ""); } catch { throw new ToolError(`This browser can't decode ${enc}`); }
      if (v.eol === "lf") text = text.replace(/\r\n?/g, "\n");
      else if (v.eol === "crlf") text = text.replace(/\r?\n/g, "\r\n");
      const out = (v.bom === "true" ? "﻿" : "") + text;
      return { files: [{ name: f.name, blob: new Blob([out], { type: "text/plain;charset=utf-8" }) }], text: text.length < 200_000 ? text : undefined, textName: f.name, stats: [{ label: "Read as", value: enc.toUpperCase() }, { label: "Saved as", value: `UTF-8${v.bom === "true" ? " with BOM" : ""}` }] };
    },
  },
  "security.encrypt-file": {
    accept: ANY, multiple: true, perFile: true, maxSizeMB: 1024, action: "Encrypt", inputLabel: "Choose files to encrypt",
    fields: [fPass("password", "Password"), fPass("confirm", "Repeat password")],
    hint: "AES-256-GCM with a PBKDF2 key (310,000 rounds). A forgotten password can't be recovered.",
    run: async ([f], v) => {
      if (!v.password) throw new ToolError("Enter a password");
      if (v.password !== v.confirm) throw new ToolError("The passwords don't match");
      if (v.password.length < 8) throw new ToolError("Use a password of at least 8 characters");
      const { encryptBytes } = await eng();
      const out = await encryptBytes(await bytesOf(f), v.password);
      return { files: [{ name: `${f.name}.duenc`, blob: new Blob([out as BlobPart], { type: "application/octet-stream" }) }], note: "Keep the password safe: the file opens only with Decrypt File and the same password." };
    },
  },
  "security.decrypt-file": {
    accept: ["duenc"], multiple: true, perFile: true, maxSizeMB: 1024, action: "Decrypt", inputLabel: "Choose .duenc files",
    fields: [fPass("password", "Password")],
    run: async ([f], v) => {
      const { decryptBytes } = await eng();
      try {
        const out = await decryptBytes(await bytesOf(f), v.password ?? "");
        return { files: [{ name: f.name.replace(/\.duenc$/i, "") || "decrypted", blob: new Blob([out as BlobPart]) }] };
      } catch (e) { throw new ToolError((e as Error).message); }
    },
  },
  "security.totp-generator": {
    accept: [], action: "Show codes", inputLabel: "",
    fields: [fText("secret", "Secret key (Base32)", "", "JBSWY3DPEHPK3PXP", "The setup key shown under the QR code. It stays on this device."), fSeg("digits", "Digits", [["6", "6"], ["8", "8"]]), fSeg("step", "Period", [["30", "30 s"], ["60", "60 s"]]), fSeg("algo", "Algorithm", [["SHA-1", "SHA-1"], ["SHA-256", "SHA-256"], ["SHA-512", "SHA-512"]])],
    hint: "For testing 2FA setups or getting a code from a saved setup key. Press again for fresh codes.",
    run: async (_f, v) => {
      const { base32Decode, totp } = await eng();
      let key: Uint8Array;
      try { key = base32Decode(v.secret ?? ""); } catch (e) { throw new ToolError((e as Error).message); }
      const step = Number(v.step) || 30, digits = Number(v.digits) || 6;
      const now = Date.now();
      const o = { step, digits, algorithm: v.algo as "SHA-1" | "SHA-256" | "SHA-512" };
      const [prev, cur, next] = await Promise.all([-1, 0, 1].map((k) => totp(key, now + k * step * 1000, o)));
      return { stats: [{ label: "Current code", value: cur }, { label: "Valid for", value: `${step - (Math.floor(now / 1000) % step)} more seconds` }, { label: "Next code", value: next }, { label: "Previous code", value: prev }] };
    },
  },
  "security.hmac-generator": {
    accept: [], action: "Generate HMAC", inputLabel: "",
    fields: [fArea("msg", "Message", "", "The payload or string to sign", 6), fText("key", "Secret key", "", "Signing secret"), fSeg("keyFmt", "Key format", [["text", "Text"], ["hex", "Hex"], ["base64", "Base64"]]), fSeg("algo", "Algorithm", [["SHA-256", "SHA-256"], ["SHA-512", "SHA-512"], ["SHA-384", "SHA-384"], ["SHA-1", "SHA-1"]]), fText("compare", "Signature to verify (optional)", "", "Paste a received signature")],
    hint: "Useful for checking webhook signatures from payment and code-hosting services.",
    run: async (_f, v) => {
      const { hmac, toHex, base64ToBytes, bytesToBase64 } = await eng();
      if (!v.key) throw new ToolError("Enter the secret key");
      let key: Uint8Array;
      try {
        if (v.keyFmt === "hex") {
          const h = v.key.replace(/\s+/g, "");
          if (!/^([0-9a-f]{2})+$/i.test(h)) throw new Error();
          key = Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));
        } else key = v.keyFmt === "base64" ? base64ToBytes(v.key) : new TextEncoder().encode(v.key);
      } catch { throw new ToolError("The key isn't valid in that format"); }
      const mac = await hmac(v.algo as "SHA-256", key, new TextEncoder().encode(v.msg ?? ""));
      const hex = toHex(mac), b64 = bytesToBase64(mac);
      const cmp = (v.compare ?? "").trim().replace(/^sha\d+=/, "");
      return { text: `Hex:     ${hex}\nBase64:  ${b64}`, textName: "hmac.txt", stats: cmp ? [{ label: "Verification", value: cmp.toLowerCase() === hex || cmp === b64 ? "✓ Signature matches" : "✗ Signature does not match" }] : [{ label: "Length", value: `${mac.length * 8} bits` }] };
    },
  },
  "security.random-string-generator": {
    accept: [], action: "Generate", inputLabel: "",
    fields: [fNum("length", "Length", "32", { min: 1, max: 1024, step: 1 }), fNum("count", "How many", "5", { min: 1, max: 500, step: 1 }), fSelect("set", "Characters", [["alnum", "Letters + digits (A–Z a–z 0–9)"], ["hex", "Hex (0–9 a–f)"], ["base62url", "URL-safe (A–Z a–z 0–9 - _)"], ["lower", "Lowercase + digits"], ["upper", "Uppercase + digits"], ["digits", "Digits only"], ["readable", "Readable (no 0 O 1 l I)"], ["all", "Letters, digits and symbols"], ["custom", "Custom"]]), showIf(fText("custom", "Custom characters", "ABCDEF0123456789"), (v) => v.set === "custom"), fText("prefix", "Prefix (optional)", "", "key_")],
    hint: "Uses the browser's cryptographic random generator: suitable for API keys, tokens and secrets.",
    run: async (_f, v) => {
      const { randomString } = await eng();
      const sets: Record<string, string> = { alnum: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", hex: "0123456789abcdef", base62url: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", lower: "abcdefghijklmnopqrstuvwxyz0123456789", upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", digits: "0123456789", readable: "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", all: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+[]{};:,.?/" };
      const alphabet = v.set === "custom" ? v.custom ?? "" : sets[v.set] ?? sets.alnum;
      const uniq = new Set(alphabet).size;
      if (uniq < 2) throw new ToolError("Use at least two different characters");
      const len = Math.min(1024, Math.max(1, Math.floor(num(v.length) || 32)));
      const count = Math.min(500, Math.max(1, Math.floor(num(v.count) || 1)));
      return { text: Array.from({ length: count }, () => (v.prefix ?? "") + randomString(len, alphabet)).join("\n"), textName: "random-strings.txt", stats: [{ label: "Strength", value: `${Math.round(len * Math.log2(uniq))} bits each` }] };
    },
  },
};
