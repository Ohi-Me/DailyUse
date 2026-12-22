/**
 * Table and data helpers for CSV tools (dedupe, select, filter, sort, transpose, profile, CSV to SQL, Markdown tables)
 * plus JSON diff, a JSONPath subset, .env checking and sitemap.xml building. Pure functions, no network.
 */
import { parseCsv } from "./convert";

export type Rows = string[][];

// ---------- CSV in and out ----------
export function detectDelimiter(text: string): string {
  const head = text.split(/\r?\n/).slice(0, 5).filter(Boolean);
  let best = ",", bestScore = -1;
  for (const d of [",", "\t", ";", "|"]) {
    const s = head.map((l) => l.split(d).length - 1);
    if (!s.length) continue;
    const min = Math.min(...s);
    const value = min * (s.every((n) => n === s[0]) ? 2 : 1);
    if (value > bestScore) { best = d; bestScore = value; }
  }
  return best;
}

export function readCsv(text: string, delimiter = "auto"): Rows {
  const d = delimiter === "auto" ? detectDelimiter(text) : delimiter === "tab" ? "\t" : delimiter;
  return parseCsv(text.replace(/^﻿/, ""), d).filter((r) => !(r.length === 1 && r[0] === ""));
}

const quote = (v: string, d: string) => (/["\r\n]/.test(v) || v.includes(d) || /^\s|\s$/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
export const writeCsv = (rows: Rows, delimiter = ",") => rows.map((r) => r.map((v) => quote(v ?? "", delimiter)).join(delimiter)).join("\n");

/** Resolves "2", "B" (spreadsheet letter) or a header name to a 0-based column index; -1 if unknown. */
export function columnIndex(spec: string, header: string[] | null): number {
  const s = spec.trim();
  if (!s) return -1;
  if (header) {
    const exact = header.findIndex((h) => h.trim() === s);
    if (exact >= 0) return exact;
    const loose = header.findIndex((h) => h.trim().toLowerCase() === s.toLowerCase());
    if (loose >= 0) return loose;
  }
  if (/^\d+$/.test(s)) return Number(s) - 1;
  if (/^[A-Za-z]{1,2}$/.test(s)) return [...s.toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  return -1;
}

/** "1,3", "A-C", "name, email" → indices, in the order given. */
export function columnList(spec: string, header: string[] | null, width: number): number[] {
  const out: number[] = [];
  for (const part of spec.split(",").map((p) => p.trim()).filter(Boolean)) {
    const range = part.match(/^(\w+)\s*-\s*(\w+)$/);
    if (range && columnIndex(part, header) < 0) {
      const a = columnIndex(range[1], header), b = columnIndex(range[2], header);
      if (a >= 0 && b >= 0) { for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.push(i); continue; }
    }
    const i = columnIndex(part, header);
    if (i < 0 || i >= width) throw new Error(`Column “${part}” not found.`);
    out.push(i);
  }
  return out;
}

// ---------- Row operations ----------
export function dedupeRows(rows: Rows, o: { header: boolean; cols?: number[]; ignoreCase?: boolean; trim?: boolean; keep?: "first" | "last" }) {
  const head = o.header ? rows.slice(0, 1) : [];
  const body = o.header ? rows.slice(1) : rows;
  const key = (r: string[]) => (o.cols?.length ? o.cols.map((i) => r[i] ?? "") : r).map((v) => {
    let x = v ?? "";
    if (o.trim) x = x.trim();
    if (o.ignoreCase) x = x.toLowerCase();
    return x;
  }).join("\u0000");
  const seen = new Map<string, number>();
  body.forEach((r, i) => { const k = key(r); if (o.keep === "last" || !seen.has(k)) seen.set(k, i); });
  const keepIdx = new Set(seen.values());
  const kept = body.filter((_, i) => keepIdx.has(i));
  return { rows: [...head, ...kept], removed: body.length - kept.length };
}

export const selectColumns = (rows: Rows, cols: number[]) => rows.map((r) => cols.map((i) => r[i] ?? ""));

export type FilterOp = "contains" | "not-contains" | "equals" | "not-equals" | "starts" | "ends" | "gt" | "gte" | "lt" | "lte" | "empty" | "not-empty" | "regex";
export const toNum = (v: string) => {
  const n = Number(String(v ?? "").replace(/[,\s₹$€£%]/g, ""));
  return Number.isFinite(n) && String(v ?? "").trim() !== "" ? n : NaN;
};
export function filterRows(rows: Rows, o: { header: boolean; col: number; op: FilterOp; value: string; ignoreCase?: boolean }) {
  const head = o.header ? rows.slice(0, 1) : [];
  const body = o.header ? rows.slice(1) : rows;
  const norm = (s: string) => (o.ignoreCase ? s.toLowerCase() : s);
  const want = norm(o.value);
  const re = o.op === "regex" ? new RegExp(o.value, o.ignoreCase ? "i" : "") : null;
  const test = (cell: string) => {
    const c = norm(cell ?? "");
    switch (o.op) {
      case "contains": return c.includes(want);
      case "not-contains": return !c.includes(want);
      case "equals": return c.trim() === want.trim();
      case "not-equals": return c.trim() !== want.trim();
      case "starts": return c.startsWith(want);
      case "ends": return c.endsWith(want);
      case "empty": return !c.trim();
      case "not-empty": return !!c.trim();
      case "regex": return re!.test(cell ?? "");
      default: {
        const a = toNum(cell), b = toNum(o.value);
        if (Number.isNaN(a) || Number.isNaN(b)) return false;
        return o.op === "gt" ? a > b : o.op === "gte" ? a >= b : o.op === "lt" ? a < b : a <= b;
      }
    }
  };
  const kept = body.filter((r) => test(r[o.col]));
  return { rows: [...head, ...kept], matched: kept.length, total: body.length };
}

export function sortRows(rows: Rows, o: { header: boolean; col: number; mode: "auto" | "text" | "number"; desc?: boolean }) {
  const head = o.header ? rows.slice(0, 1) : [];
  const body = (o.header ? rows.slice(1) : rows).slice();
  const numeric = o.mode === "number" || (o.mode === "auto" && body.every((r) => !(r[o.col] ?? "").trim() || !Number.isNaN(toNum(r[o.col]))));
  const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
  body.sort((x, y) => {
    const a = x[o.col] ?? "", b = y[o.col] ?? "";
    if (!a.trim() || !b.trim()) return !a.trim() && !b.trim() ? 0 : !a.trim() ? 1 : -1; // blanks last
    const r = numeric ? toNum(a) - toNum(b) : coll.compare(a, b);
    return o.desc ? -r : r;
  });
  return [...head, ...body];
}

export function transpose(rows: Rows): Rows {
  const w = Math.max(0, ...rows.map((r) => r.length));
  return Array.from({ length: w }, (_, c) => rows.map((r) => r[c] ?? ""));
}

// ---------- Profiling ----------
const DATE_RE = /^(\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})$/;
export type ColType = "empty" | "integer" | "decimal" | "boolean" | "date" | "text";
export function inferType(values: string[]): ColType {
  const v = values.map((x) => (x ?? "").trim()).filter(Boolean);
  if (!v.length) return "empty";
  if (v.every((x) => /^-?\d{1,3}(,\d{2,3})*$|^-?\d+$/.test(x) && !/^-?0\d/.test(x))) return "integer";
  if (v.every((x) => !Number.isNaN(toNum(x)) && /\d/.test(x) && !/^0\d/.test(x))) return "decimal";
  if (v.every((x) => /^(true|false|yes|no)$/i.test(x))) return "boolean";
  if (v.every((x) => DATE_RE.test(x))) return "date";
  return "text";
}

export interface ColumnProfile {
  name: string; type: ColType; filled: number; empty: number; unique: number;
  min?: string; max?: string; mean?: number; sum?: number; top: [string, number][]; maxLength: number;
}
export function profile(rows: Rows, header: boolean): ColumnProfile[] {
  const w = Math.max(0, ...rows.map((r) => r.length));
  const names = header ? rows[0] : Array.from({ length: w }, (_, i) => `Column ${i + 1}`);
  const body = header ? rows.slice(1) : rows;
  return Array.from({ length: w }, (_, c) => {
    const vals = body.map((r) => r[c] ?? "");
    const filled = vals.filter((v) => v.trim());
    const type = inferType(vals);
    const counts = new Map<string, number>();
    filled.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
    const p: ColumnProfile = {
      name: names[c] || `Column ${c + 1}`, type, filled: filled.length, empty: vals.length - filled.length, unique: counts.size,
      top: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3), maxLength: Math.max(0, ...vals.map((v) => [...v].length)),
    };
    if (type === "integer" || type === "decimal") {
      const nums = filled.map(toNum);
      p.sum = nums.reduce((s, n) => s + n, 0);
      p.mean = p.sum / nums.length;
      p.min = String(Math.min(...nums));
      p.max = String(Math.max(...nums));
    } else if (filled.length) {
      const sorted = [...filled].sort(new Intl.Collator(undefined, { numeric: true }).compare);
      p.min = sorted[0];
      p.max = sorted[sorted.length - 1];
    }
    return p;
  });
}

// ---------- CSV to SQL ----------
export type Dialect = "generic" | "mysql" | "postgres" | "sqlite" | "sqlserver";
const ident = (name: string, d: Dialect) => {
  const clean = name.trim() || "col";
  if (d === "mysql") return `\`${clean.replace(/`/g, "``")}\``;
  if (d === "sqlserver") return `[${clean.replace(/]/g, "]]")}]`;
  return `"${clean.replace(/"/g, '""')}"`;
};
const SQL_TYPES: Record<Dialect, Record<ColType, string>> = {
  generic: { empty: "VARCHAR(255)", integer: "INTEGER", decimal: "DECIMAL(18,4)", boolean: "BOOLEAN", date: "DATE", text: "VARCHAR" },
  mysql: { empty: "VARCHAR(255)", integer: "BIGINT", decimal: "DECIMAL(18,4)", boolean: "TINYINT(1)", date: "DATE", text: "VARCHAR" },
  postgres: { empty: "TEXT", integer: "BIGINT", decimal: "NUMERIC", boolean: "BOOLEAN", date: "DATE", text: "TEXT" },
  sqlite: { empty: "TEXT", integer: "INTEGER", decimal: "REAL", boolean: "INTEGER", date: "TEXT", text: "TEXT" },
  sqlserver: { empty: "NVARCHAR(255)", integer: "BIGINT", decimal: "DECIMAL(18,4)", boolean: "BIT", date: "DATE", text: "NVARCHAR" },
};
export function csvToSql(rows: Rows, o: { table: string; dialect: Dialect; header: boolean; create: boolean; batch: number }): string {
  if (!rows.length) return "";
  const w = Math.max(...rows.map((r) => r.length));
  const names = o.header ? Array.from({ length: w }, (_, i) => rows[0][i] || `col${i + 1}`) : Array.from({ length: w }, (_, i) => `col${i + 1}`);
  const body = o.header ? rows.slice(1) : rows;
  const types = names.map((_, c) => inferType(body.map((r) => r[c] ?? "")));
  const t = ident(o.table || "my_table", o.dialect);
  const out: string[] = [];
  if (o.create) {
    const cols = names.map((n, c) => {
      let ty = SQL_TYPES[o.dialect][types[c]];
      if (types[c] === "text" && /VARCHAR$/.test(ty)) {
        const len = Math.max(1, ...body.map((r) => [...(r[c] ?? "")].length));
        ty = len > 4000 ? (o.dialect === "sqlserver" ? `${ty}(MAX)` : "TEXT") : `${ty}(${Math.max(10, Math.ceil((len * 1.5) / 10) * 10)})`;
      }
      return `  ${ident(n, o.dialect)} ${ty}`;
    });
    out.push(`CREATE TABLE ${t} (\n${cols.join(",\n")}\n);`);
  }
  const lit = (v: string, c: number) => {
    const s = (v ?? "").trim();
    if (!s) return "NULL";
    if (types[c] === "integer" || types[c] === "decimal") return String(toNum(s));
    if (types[c] === "boolean") {
      const b = /^(true|yes)$/i.test(s);
      return o.dialect === "postgres" || o.dialect === "generic" ? (b ? "TRUE" : "FALSE") : b ? "1" : "0";
    }
    return `${o.dialect === "sqlserver" ? "N" : ""}'${v.replace(/'/g, "''")}'`;
  };
  const colList = names.map((n) => ident(n, o.dialect)).join(", ");
  const size = Math.max(1, Math.min(o.batch || 1, o.dialect === "sqlserver" ? 1000 : 100000));
  for (let i = 0; i < body.length; i += size) {
    const values = body.slice(i, i + size).map((r) => `(${names.map((_, c) => lit(r[c] ?? "", c)).join(", ")})`);
    out.push(`INSERT INTO ${t} (${colList}) VALUES\n  ${values.join(",\n  ")};`);
  }
  return out.join("\n\n");
}

// ---------- Markdown tables ----------
const cellMd = (s: string) => (s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>").trim();
export function toMarkdownTable(rows: Rows, o: { header: boolean; align: "left" | "center" | "right" | "auto"; pretty: boolean }): string {
  if (!rows.length) return "";
  const w = Math.max(...rows.map((r) => r.length));
  const full = rows.map((r) => Array.from({ length: w }, (_, i) => cellMd(r[i] ?? "")));
  const head = o.header ? full[0] : Array.from({ length: w }, (_, i) => `Column ${i + 1}`);
  const body = o.header ? full.slice(1) : full;
  const aligns = head.map((_, c) => {
    if (o.align !== "auto") return o.align;
    const t = inferType(body.map((r) => r[c]));
    return t === "integer" || t === "decimal" ? "right" : "left";
  });
  const len = (s: string) => [...s].length;
  const widths = head.map((h, c) => (o.pretty ? Math.max(3, len(h), ...body.map((r) => len(r[c]))) : 3));
  const pad = (s: string, c: number) => {
    if (!o.pretty) return s;
    const gap = widths[c] - len(s);
    if (aligns[c] === "right") return " ".repeat(gap) + s;
    if (aligns[c] === "center") return " ".repeat(Math.floor(gap / 2)) + s + " ".repeat(Math.ceil(gap / 2));
    return s + " ".repeat(gap);
  };
  const line = (r: string[]) => `| ${r.map(pad).join(" | ")} |`;
  const sep = `| ${aligns.map((a, c) => {
    const n = widths[c];
    if (a === "center") return `:${"-".repeat(Math.max(1, n - 2))}:`;
    if (a === "right") return `${"-".repeat(Math.max(1, n - 1))}:`;
    return o.align === "left" ? `:${"-".repeat(Math.max(1, n - 1))}` : "-".repeat(n);
  }).join(" | ")} |`;
  return [line(head), sep, ...body.map(line)].join("\n");
}

/** Reads a Markdown (pipe) table back into rows; null if the text isn't one. */
export function parseMarkdownTable(text: string): Rows | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2 || !lines.every((l) => l.includes("|"))) return null;
  if (!/^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/.test(lines[1])) return null;
  const split = (l: string) => l.replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
  return [split(lines[0]), ...lines.slice(2).map(split)];
}

// ---------- JSON diff ----------
export interface JsonChange { path: string; kind: "added" | "removed" | "changed" | "type"; from?: unknown; to?: unknown }
const typeOf = (v: unknown) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);
export const keyPath = (base: string, k: string | number) =>
  typeof k === "number" ? `${base}[${k}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? `${base}.${k}` : `${base}[${JSON.stringify(k)}]`;
const stable = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(stable).join(",")}]` : v && typeof v === "object"
    ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(",")}}` : JSON.stringify(v);
export function jsonDiff(a: unknown, b: unknown, o: { ignoreOrder?: boolean } = {}, path = "$", out: JsonChange[] = []): JsonChange[] {
  const ta = typeOf(a), tb = typeOf(b);
  if (ta !== tb) { out.push({ path, kind: "type", from: a, to: b }); return out; }
  if (ta === "array") {
    let x = a as unknown[], y = b as unknown[];
    if (o.ignoreOrder) {
      x = [...x].sort((p, q) => stable(p).localeCompare(stable(q)));
      y = [...y].sort((p, q) => stable(p).localeCompare(stable(q)));
    }
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      if (i >= x.length) out.push({ path: keyPath(path, i), kind: "added", to: y[i] });
      else if (i >= y.length) out.push({ path: keyPath(path, i), kind: "removed", from: x[i] });
      else jsonDiff(x[i], y[i], o, keyPath(path, i), out);
    }
    return out;
  }
  if (ta === "object") {
    const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
    for (const k of Object.keys(x)) {
      if (!Object.prototype.hasOwnProperty.call(y, k)) out.push({ path: keyPath(path, k), kind: "removed", from: x[k] });
      else jsonDiff(x[k], y[k], o, keyPath(path, k), out);
    }
    for (const k of Object.keys(y)) if (!Object.prototype.hasOwnProperty.call(x, k)) out.push({ path: keyPath(path, k), kind: "added", to: y[k] });
    return out;
  }
  if (a !== b) out.push({ path, kind: "changed", from: a, to: b });
  return out;
}

// ---------- JSONPath (common subset) ----------
type Seg =
  | { t: "key"; k: string } | { t: "idx"; i: number } | { t: "wild" } | { t: "desc"; k: string | null }
  | { t: "slice"; s?: number; e?: number; step?: number } | { t: "union"; ks: (string | number)[] } | { t: "filter"; expr: string };

function tokenize(path: string): Seg[] {
  const p = path.trim();
  if (!p.startsWith("$")) throw new Error("A JSONPath starts with $ (the root).");
  const segs: Seg[] = [];
  let i = 1;
  const name = () => { const m = p.slice(i).match(/^[A-Za-z_$À-￿][\w$À-￿-]*/); if (!m) return null; i += m[0].length; return m[0]; };
  while (i < p.length) {
    if (p.startsWith("..", i)) {
      i += 2;
      if (p[i] === "*") { i++; segs.push({ t: "desc", k: null }); continue; }
      if (p[i] === "[") { segs.push({ t: "desc", k: null }); continue; }
      const n = name();
      if (!n) throw new Error(`Expected a name after .. at position ${i}.`);
      segs.push({ t: "desc", k: n });
    } else if (p[i] === ".") {
      i++;
      if (p[i] === "*") { i++; segs.push({ t: "wild" }); continue; }
      const n = name();
      if (!n) throw new Error(`Expected a name after . at position ${i}.`);
      segs.push({ t: "key", k: n });
    } else if (p[i] === "[") {
      let depth = 0, j = i, q: string | null = null;
      for (; j < p.length; j++) {
        const c = p[j];
        if (q) { if (c === "\\") j++; else if (c === q) q = null; continue; }
        if (c === "'" || c === '"') q = c;
        else if (c === "[") depth++;
        else if (c === "]" && --depth === 0) break;
      }
      if (j >= p.length) throw new Error("Missing ] in the path.");
      const inner = p.slice(i + 1, j).trim();
      i = j + 1;
      if (inner === "*") segs.push({ t: "wild" });
      else if (inner.startsWith("?")) segs.push({ t: "filter", expr: inner.slice(1).trim().replace(/^\(([\s\S]*)\)$/, "$1") });
      else if (/^-?\d*:-?\d*(:-?\d+)?$/.test(inner)) {
        const [s, e, st] = inner.split(":");
        segs.push({ t: "slice", s: s ? Number(s) : undefined, e: e ? Number(e) : undefined, step: st ? Number(st) : undefined });
      } else {
        const parts = inner.match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|-?\d+/g);
        if (!parts) throw new Error(`Can't read [${inner}].`);
        const ks = parts.map((x) => (/^-?\d+$/.test(x) ? Number(x) : x.slice(1, -1).replace(/\\(.)/g, "$1")));
        segs.push(ks.length === 1 ? (typeof ks[0] === "number" ? { t: "idx", i: ks[0] } : { t: "key", k: ks[0] }) : { t: "union", ks });
      }
    } else throw new Error(`Unexpected “${p[i]}” at position ${i}.`);
  }
  return segs;
}

function getRel(v: unknown, rel: string): unknown {
  let cur: unknown = v;
  for (const part of rel.replace(/^@\.?/, "").split(".").filter(Boolean)) {
    if (part === "length" && (Array.isArray(cur) || typeof cur === "string")) { cur = (cur as unknown[]).length; continue; }
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}
function literal(s: string): unknown {
  const t = s.trim();
  if (/^(['"]).*\1$/.test(t)) return t.slice(1, -1);
  if (t === "true" || t === "false") return t === "true";
  if (t === "null") return null;
  if (t !== "" && !Number.isNaN(Number(t))) return Number(t);
  return undefined;
}
/** Filters: @.a op value (==, !=, <, <=, >, >=, =~ /re/i), @.a (exists), !@.a, joined by && or ||. */
function testFilter(v: unknown, expr: string): boolean {
  return expr.split("||").some((or) => or.split("&&").every((cond) => {
    const c = cond.trim().replace(/^\((.*)\)$/, "$1").trim();
    const neg = c.startsWith("!") && !c.startsWith("!=");
    const body = neg ? c.slice(1).trim() : c;
    const m = body.match(/^(@[\w.$-]*)\s*(==|!=|<=|>=|<|>|=~)\s*(.+)$/);
    let r: boolean;
    if (!m) r = getRel(v, body) !== undefined;
    else {
      const left = getRel(v, m[1]);
      if (m[2] === "=~") {
        const rm = m[3].trim().match(/^\/(.*)\/([a-z]*)$/);
        r = !!rm && typeof left === "string" && new RegExp(rm[1], rm[2]).test(left);
      } else {
        const right = literal(m[3]);
        const [x, y] = [left as number, right as number];
        r = m[2] === "==" ? left === right : m[2] === "!=" ? left !== right
          : left === undefined || right === undefined ? false
            : m[2] === "<" ? x < y : m[2] === "<=" ? x <= y : m[2] === ">" ? x > y : x >= y;
      }
    }
    return neg ? !r : r;
  }));
}

type Node = { path: string; value: unknown };
export function jsonPath(root: unknown, path: string): Node[] {
  let cur: Node[] = [{ path: "$", value: root }];
  const kids = (n: Node): Node[] => {
    const v = n.value;
    if (Array.isArray(v)) return v.map((x, i) => ({ path: keyPath(n.path, i), value: x }));
    if (v && typeof v === "object") return Object.entries(v).map(([k, x]) => ({ path: keyPath(n.path, k), value: x }));
    return [];
  };
  const all = (n: Node): Node[] => [n, ...kids(n).flatMap(all)];
  const pick = (n: Node, k: string | number): Node[] => {
    const v = n.value;
    if (typeof k === "number" && Array.isArray(v)) {
      const i = k < 0 ? v.length + k : k;
      return i >= 0 && i < v.length ? [{ path: keyPath(n.path, i), value: v[i] }] : [];
    }
    if (v && typeof v === "object" && !Array.isArray(v) && Object.prototype.hasOwnProperty.call(v, String(k))) {
      return [{ path: keyPath(n.path, String(k)), value: (v as Record<string, unknown>)[String(k)] }];
    }
    return [];
  };
  for (const s of tokenize(path)) {
    if (s.t === "key") cur = cur.flatMap((n) => pick(n, s.k));
    else if (s.t === "idx") cur = cur.flatMap((n) => pick(n, s.i));
    else if (s.t === "union") cur = cur.flatMap((n) => s.ks.flatMap((k) => pick(n, k)));
    else if (s.t === "wild") cur = cur.flatMap(kids);
    else if (s.t === "desc") cur = cur.flatMap(all).flatMap((n) => (s.k === null ? [n] : pick(n, s.k)));
    else if (s.t === "slice") {
      cur = cur.flatMap((n) => {
        if (!Array.isArray(n.value)) return [];
        const arr = n.value, len = arr.length, step = s.step || 1;
        const norm = (x: number | undefined, d: number) => (x === undefined ? d : x < 0 ? Math.max(0, len + x) : Math.min(len, x));
        const out: Node[] = [];
        if (step > 0) for (let i = norm(s.s, 0); i < norm(s.e, len); i += step) out.push({ path: keyPath(n.path, i), value: arr[i] });
        else for (let i = s.s === undefined ? len - 1 : Math.min(len - 1, norm(s.s, len - 1)); i > (s.e === undefined ? -1 : norm(s.e, -1)); i += step) out.push({ path: keyPath(n.path, i), value: arr[i] });
        return out;
      });
    } else cur = cur.flatMap(kids).filter((n) => testFilter(n.value, s.expr));
  }
  const seen = new Set<string>();
  return cur.filter((n) => (seen.has(n.path) ? false : (seen.add(n.path), true)));
}

// ---------- .env files ----------
export interface EnvEntry { key: string; value: string; line: number }
export function parseEnv(text: string) {
  const entries: EnvEntry[] = [];
  const problems: string[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const m = line.replace(/^export\s+/, "").match(/^([^=\s]+)\s*=\s*(.*)$/);
    if (!m) { problems.push(`Line ${i + 1}: not KEY=value.`); return; }
    const [, key, rawVal] = m;
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) problems.push(`Line ${i + 1}: “${key}” is not a usual variable name (letters, digits and _, not starting with a digit).`);
    let value = rawVal;
    const q = value[0];
    if (q === '"' || q === "'") {
      const end = value.indexOf(q, 1);
      if (end < 0) problems.push(`Line ${i + 1}: the quote is never closed.`);
      value = end < 0 ? value.slice(1) : value.slice(1, end);
    } else {
      value = value.replace(/\s+#.*$/, "").trim();
      if (/\s/.test(value)) problems.push(`Line ${i + 1}: the value of ${key} has spaces but no quotes.`);
    }
    if (entries.some((e) => e.key === key)) problems.push(`Line ${i + 1}: ${key} is set twice; the later one usually wins.`);
    entries.push({ key, value, line: i + 1 });
  });
  return { entries, problems };
}

// ---------- Sitemap ----------
const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
export function buildSitemap(urls: string[], o: { base?: string; lastmod?: string; changefreq?: string; priority?: string }) {
  const out: string[] = [];
  const bad: string[] = [];
  const seen = new Set<string>();
  for (const raw of urls.map((u) => u.trim()).filter((u) => u && !u.startsWith("#"))) {
    let u: URL;
    try { u = new URL(raw, o.base || undefined); } catch { bad.push(raw); continue; }
    if (!/^https?:$/.test(u.protocol)) { bad.push(raw); continue; }
    u.hash = "";
    if (seen.has(u.href)) continue;
    seen.add(u.href);
    out.push(u.href);
  }
  const body = out.map((href) => [
    "  <url>",
    `    <loc>${xmlEsc(href)}</loc>`,
    ...(o.lastmod ? [`    <lastmod>${o.lastmod}</lastmod>`] : []),
    ...(o.changefreq && o.changefreq !== "none" ? [`    <changefreq>${o.changefreq}</changefreq>`] : []),
    ...(o.priority && o.priority !== "none" ? [`    <priority>${o.priority}</priority>`] : []),
    "  </url>",
  ].join("\n"));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body.join("\n")}\n</urlset>\n`;
  return { xml, count: out.length, bad };
}
