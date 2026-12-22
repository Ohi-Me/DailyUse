/** Developer data conversions. Pure functions; no DOM. */

/** RFC 4180 CSV parser: quoted fields, escaped quotes, newlines inside quotes. */
export function parseCsv(text: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === delimiter) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

const csvCell = (v: unknown, delimiter: string) => {
  const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[",\r\n]/.test(s) || s.includes(delimiter) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Flattens nested objects to dotted keys, so {a:{b:1}} becomes the column "a.b". */
function flatten(obj: Record<string, unknown>, prefix = "", out: Record<string, unknown> = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v as Record<string, unknown>, key, out);
    else out[key] = v;
  }
  return out;
}

export function jsonToCsv(json: string, delimiter = ","): string {
  const data: unknown = JSON.parse(json);
  const list = Array.isArray(data) ? data : [data];
  const rows: Record<string, unknown>[] = list.map((x: unknown) => (x && typeof x === "object" && !Array.isArray(x) ? flatten(x as Record<string, unknown>) : { value: x }));
  const head = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return [head, ...rows.map((r) => head.map((h) => r[h]))].map((r) => r.map((c) => csvCell(c, delimiter)).join(delimiter)).join("\n");
}

export function csvToJson(csv: string, o: { delimiter?: string; header?: boolean; numbers?: boolean } = {}): string {
  const rows = parseCsv(csv, o.delimiter ?? ",");
  if (!rows.length) return "[]";
  const cast = (s: string): unknown => {
    if (!o.numbers) return s;
    if (/^-?\d+(\.\d+)?$/.test(s) && !/^-?0\d/.test(s)) return Number(s);
    if (s === "true" || s === "false") return s === "true";
    return s;
  };
  if (o.header === false) return JSON.stringify(rows.map((r) => r.map(cast)), null, 2);
  const [head, ...body] = rows;
  return JSON.stringify(body.map((r) => Object.fromEntries(head.map((h, i) => [h || `column${i + 1}`, cast(r[i] ?? "")]))), null, 2);
}

/** TypeScript interfaces from a JSON sample. */
export function jsonToTs(json: string, rootName = "Root"): string {
  const data: unknown = JSON.parse(json);
  const out: string[] = [];
  const names = new Set<string>();
  const pascal = (s: string) => s.replace(/(^|[^A-Za-z0-9]+)([A-Za-z0-9])/g, (_, __, c: string) => c.toUpperCase()).replace(/^\d/, "_$&") || "Item";
  const unique = (s: string) => {
    let n = s;
    for (let i = 2; names.has(n); i++) n = `${s}${i}`;
    names.add(n);
    return n;
  };
  const typeOf = (v: unknown, name: string): string => {
    if (v === null) return "null";
    if (Array.isArray(v)) {
      if (!v.length) return "unknown[]";
      const objects = v.filter((x) => x && typeof x === "object" && !Array.isArray(x)) as Record<string, unknown>[];
      if (objects.length === v.length) return `${iface(mergeObjects(objects), singular(name))}[]`;
      const types = [...new Set(v.map((x) => typeOf(x, name)))];
      return types.length === 1 ? `${types[0]}[]` : `(${types.join(" | ")})[]`;
    }
    if (typeof v === "object") return iface(v as Record<string, unknown>, name);
    return typeof v;
  };
  const optional = new WeakMap<object, Set<string>>();
  const mergeObjects = (objs: Record<string, unknown>[]) => {
    const merged: Record<string, unknown> = {};
    const counts: Record<string, number> = {};
    for (const o of objs) for (const [k, v] of Object.entries(o)) {
      counts[k] = (counts[k] ?? 0) + 1;
      if (!(k in merged) || merged[k] === null) merged[k] = v;
    }
    optional.set(merged, new Set(Object.keys(counts).filter((k) => counts[k] < objs.length)));
    return merged;
  };
  const singular = (s: string) => s.replace(/ies$/, "y").replace(/s$/, "");
  const iface = (obj: Record<string, unknown>, name: string): string => {
    const n = unique(pascal(name));
    const opt = optional.get(obj);
    const lines = Object.entries(obj).map(([k, v]) => {
      const key = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
      return `  ${key}${opt?.has(k) ? "?" : ""}: ${typeOf(v, k)};`;
    });
    out.push(`export interface ${n} {\n${lines.join("\n")}\n}`);
    return n;
  };
  const root = typeOf(data, rootName);
  if (!(data && typeof data === "object" && !Array.isArray(data))) out.push(`export type ${pascal(rootName)} = ${root};`);
  return out.reverse().join("\n\n");
}

const NAMED: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const DECODE: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", euro: "€", pound: "£", rupee: "₹", deg: "°" };

export function encodeEntities(s: string, nonAscii = false): string {
  let t = s.replace(/[&<>"']/g, (c) => NAMED[c]);
  if (nonAscii) t = t.replace(/[^\x00-\x7F]/gu, (c) => `&#${c.codePointAt(0)};`);
  return t;
}

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const cp = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    }
    return DECODE[e.toLowerCase()] ?? m;
  });
}

function base64UrlDecode(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=");
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function decodeJwt(token: string) {
  const parts = token.trim().split(".");
  if (parts.length < 2) throw new Error("A JWT has three parts separated by dots");
  const parse = (p: string, what: string) => {
    try {
      return JSON.parse(base64UrlDecode(p)) as Record<string, unknown>;
    } catch {
      throw new Error(`The ${what} is not valid Base64URL-encoded JSON`);
    }
  };
  return { header: parse(parts[0], "header"), payload: parse(parts[1], "payload"), signed: !!parts[2] };
}

/** XML pretty-printer (no validation beyond tag balance). */
export function formatXml(xml: string, indent = "  "): string {
  const tokens = xml.replace(/>\s+</g, "><").trim().match(/<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->|<[^>]+>|[^<]+/g) ?? [];
  let depth = 0;
  const lines: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (/^<\//.test(t)) {
      depth = Math.max(0, depth - 1);
      lines.push(indent.repeat(depth) + t);
    } else if (/^<[^!?][^>]*[^/]>$|^<[a-zA-Z]>$/.test(t)) {
      const text = tokens[i + 1];
      const close = tokens[i + 2];
      if (text && !text.startsWith("<") && close?.startsWith("</")) {
        lines.push(indent.repeat(depth) + t + text.trim() + close);
        i += 2;
      } else {
        lines.push(indent.repeat(depth) + t);
        depth++;
      }
    } else lines.push(indent.repeat(depth) + t.trim());
  }
  if (depth !== 0) throw new Error("Unbalanced tags: check that every element is closed");
  return lines.join("\n");
}

export function minifyXml(xml: string): string {
  return xml.replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><").trim();
}

export function uuidV4(): string {
  return crypto.randomUUID();
}

/** UUID v7: 48-bit Unix ms timestamp + random, sortable by time (RFC 9562). */
export function uuidV7(now = Date.now()): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  let ts = now;
  for (let i = 5; i >= 0; i--) {
    b[i] = ts % 256;
    ts = Math.floor(ts / 256);
  }
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function regexMatches(pattern: string, flags: string, text: string, limit = 500) {
  const f = flags.includes("g") ? flags : `${flags}g`;
  let re: RegExp;
  try {
    re = new RegExp(pattern, f);
  } catch (e) {
    throw new Error((e as Error).message);
  }
  const out: { index: number; match: string; groups: string[] }[] = [];
  for (const m of text.matchAll(re)) {
    out.push({ index: m.index ?? 0, match: m[0], groups: m.slice(1).map((g) => g ?? "") });
    if (out.length >= limit) break;
  }
  return out;
}
