/**
 * Pure readers for the XML inside office and eBook files (ODT, PPTX, XLSX, EPUB) and for RTF. They take the XML or
 * RTF as a string (the caller unzips), so they run and are tested without a browser. Regex-based on purpose: these
 * formats are machine-written and flat enough that a small scanner is faster and lighter than a DOM.
 */

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeXml(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

const tidy = (lines: string[]) => lines.join("\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

/** OpenDocument text (content.xml of .odt): one line per paragraph or heading, keeping tabs, spaces and breaks. */
export function odtText(xml: string): string {
  const body = xml.replace(/^[\s\S]*?<office:text[^>]*>/, "").replace(/<\/office:text>[\s\S]*$/, "");
  const lines: string[] = [];
  for (const m of body.matchAll(/<text:(p|h)\b[^>]*?(?:\/>|>([\s\S]*?)<\/text:\1>)/g)) {
    const inner = (m[2] ?? "")
      .replace(/<text:tab\s*\/>/g, "\t")
      .replace(/<text:line-break\s*\/>/g, "\n")
      .replace(/<text:s(?:\s+text:c="(\d+)")?\s*\/>/g, (_, n) => " ".repeat(Number(n) || 1))
      .replace(/<text:note\b[\s\S]*?<\/text:note>/g, "")
      .replace(/<[^>]+>/g, "");
    lines.push(decodeXml(inner));
  }
  return tidy(lines);
}

/** Text of one PowerPoint slide (ppt/slides/slideN.xml): one line per paragraph. */
export function pptxSlideText(xml: string): string {
  const lines: string[] = [];
  for (const p of xml.matchAll(/<a:p>([\s\S]*?)<\/a:p>|<a:p\s[^>]*>([\s\S]*?)<\/a:p>/g)) {
    const inner = p[1] ?? p[2] ?? "";
    const text = [...inner.matchAll(/<a:t>([\s\S]*?)<\/a:t>|<a:br\s*\/>/g)].map((t) => (t[0].startsWith("<a:br") ? "\n" : decodeXml(t[1]))).join("");
    if (text.trim()) lines.push(text);
  }
  return lines.join("\n");
}

/** Slide files in presentation order: sorted by their number, so slide10 follows slide9. */
export function slideOrder(paths: string[]): string[] {
  return paths
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
    .sort((a, b) => Number(a.match(/(\d+)\.xml$/)![1]) - Number(b.match(/(\d+)\.xml$/)![1]));
}

/** xl/sharedStrings.xml → the string table that cells of type "s" index into. Rich-text runs are joined. */
export function sharedStrings(xml: string): string[] {
  return [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((si) =>
    [...si[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((t) => decodeXml(t[1])).join(""),
  );
}

/** "AB12" → zero-based column 27. */
export function columnIndex(ref: string): number {
  const letters = ref.match(/^[A-Z]+/i)?.[0].toUpperCase() ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/**
 * A worksheet (xl/worksheets/sheetN.xml) as rows of display strings. Empty cells and skipped rows are kept as
 * blanks, so columns line up. Numbers in date-formatted cells (dateStyles) become ISO dates.
 */
export function sheetRows(xml: string, shared: string[], dateStyles: Set<number> = new Set()): string[][] {
  const rows: string[][] = [];
  for (const r of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const rowNum = Number(r[1].match(/\br="(\d+)"/)?.[1]) || rows.length + 1;
    while (rows.length < rowNum - 1) rows.push([]);
    const row: string[] = [];
    for (const c of (r[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1];
      const ref = attrs.match(/\br="([A-Z]+)\d*"/i)?.[1];
      const col = ref ? columnIndex(ref) : row.length;
      const type = attrs.match(/\bt="(\w+)"/)?.[1];
      const style = Number(attrs.match(/\bs="(\d+)"/)?.[1] ?? -1);
      const inner = c[2] ?? "";
      const v = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      let out = "";
      if (type === "s") out = shared[Number(v)] ?? "";
      else if (type === "inlineStr") out = [...inner.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((t) => decodeXml(t[1])).join("");
      else if (type === "b") out = v === "1" ? "TRUE" : "FALSE";
      else if (v !== undefined) out = decodeXml(v);
      if (out && !type && dateStyles.has(style) && /^\d+(\.\d+)?$/.test(out)) out = excelDate(Number(out));
      while (row.length < col) row.push("");
      row[col] = out;
    }
    rows.push(row);
  }
  while (rows.length && rows[rows.length - 1].every((x) => !x)) rows.pop();
  return rows;
}

/** Excel serial date (1900 system) → "YYYY-MM-DD" or "YYYY-MM-DD HH:MM". */
export function excelDate(serial: number): string {
  const iso = new Date(Math.round((serial - 25569) * 86400 * 1000)).toISOString();
  return serial % 1 ? `${iso.slice(0, 10)} ${iso.slice(11, 16)}` : iso.slice(0, 10);
}

const DATE_FMT_IDS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);
/** xl/styles.xml → the cellXfs indexes whose number format is a date or time. */
export function dateStyleIndexes(stylesXml: string): Set<number> {
  const custom = new Set<number>();
  for (const f of stylesXml.matchAll(/<numFmt\b[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)) {
    const code = decodeXml(f[2]).replace(/"[^"]*"|\[[^\]]*\]|\\./g, "");
    if (/[dy]|m{3,}|h.*m|m.*s/i.test(code)) custom.add(Number(f[1]));
  }
  const xfs = stylesXml.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)?.[1] ?? "";
  const out = new Set<number>();
  [...xfs.matchAll(/<xf\b[^>]*?numFmtId="(\d+)"/g)].forEach((m, i) => {
    const id = Number(m[1]);
    if (DATE_FMT_IDS.has(id) || custom.has(id)) out.add(i);
  });
  return out;
}

/** xl/workbook.xml + xl/_rels/workbook.xml.rels → [{name, path}] in tab order. */
export function workbookSheets(workbookXml: string, relsXml: string): { name: string; path: string }[] {
  const rels = new Map<string, string>();
  for (const r of relsXml.matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    const id = r[1].match(/\bId="([^"]+)"/)?.[1];
    const target = r[1].match(/\bTarget="([^"]+)"/)?.[1];
    if (id && target) rels.set(id, target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`);
  }
  return [...workbookXml.matchAll(/<sheet\b([^>]*)\/?>/g)].flatMap((s) => {
    const name = s[1].match(/\bname="([^"]*)"/)?.[1];
    const rid = s[1].match(/\br:id="([^"]+)"/)?.[1];
    const path = rid ? rels.get(rid) : undefined;
    return name && path ? [{ name: decodeXml(name), path }] : [];
  });
}

/** Rows → CSV text, quoting only where needed (RFC 4180). */
export function toCsv(rows: string[][], delimiter = ","): string {
  const q = (s: string) => (s.includes(delimiter) || /["\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return rows.map((r) => r.map(q).join(delimiter)).join("\r\n");
}

/** HTML or XHTML → readable plain text: block tags become line breaks, scripts and styles are dropped. */
export function htmlToText(html: string): string {
  const body = html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html;
  const text = body
    .replace(/<(script|style|head|svg)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<\/(p|div|h[1-6]|tr|blockquote|section|article|pre|table|ul|ol|header|footer)>/gi, "\n\n")
    .replace(/<\/t[dh]>/gi, "\t")
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t ]*\n[ \t ]*/g, "\n")
    .replace(/[ \t]{2,}/g, " ");
  return decodeXml(text).replace(/\n{3,}/g, "\n\n").trim();
}

/** META-INF/container.xml → path of the package (.opf) file. */
export function epubPackagePath(containerXml: string): string | undefined {
  return containerXml.match(/<rootfile\b[^>]*full-path="([^"]+)"/)?.[1];
}

export function resolvePath(dir: string, href: string): string {
  const out: string[] = [];
  for (const p of (dir + href.split("#")[0]).split("/")) {
    if (p === "..") out.pop();
    else if (p !== "." && p !== "") out.push(p);
  }
  return out.join("/");
}

/** The .opf package → title, author and the reading-order file paths (resolved against the package folder). */
export function epubSpine(opfXml: string, opfPath: string): { title: string; author: string; files: string[] } {
  const dir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";
  const manifest = new Map<string, string>();
  for (const m of opfXml.matchAll(/<(?:\w+:)?item\b([^>]*)\/?>/g)) {
    const id = m[1].match(/\bid="([^"]+)"/)?.[1];
    const href = m[1].match(/\bhref="([^"]+)"/)?.[1];
    if (id && href) manifest.set(id, resolvePath(dir, decodeURIComponent(decodeXml(href))));
  }
  const files = [...opfXml.matchAll(/<(?:\w+:)?itemref\b[^>]*idref="([^"]+)"/g)].flatMap((m) => manifest.get(m[1]) ?? []);
  const meta = (tag: string) => decodeXml(opfXml.match(new RegExp(`<dc:${tag}\\b[^>]*>([\\s\\S]*?)</dc:${tag}>`))?.[1].trim() ?? "");
  return { title: meta("title"), author: meta("creator"), files };
}

const RTF_SKIP = new Set(["fonttbl", "colortbl", "stylesheet", "info", "pict", "object", "header", "footer", "headerl", "headerr", "footerl", "footerr", "listtable", "listoverridetable", "themedata", "colorschememapping", "datastore", "latentstyles", "rsidtbl", "generator", "xmlnstbl", "mmathPr", "fldinst"]);
const RTF_CHARS: Record<string, string> = { emdash: "—", endash: "–", bullet: "•", lquote: "‘", rquote: "’", ldblquote: "“", rdblquote: "”", par: "\n", line: "\n", sect: "\n", page: "\n", row: "\n", tab: "\t", cell: "\t" };

/**
 * RTF → plain text. Handles groups, escaped characters, \'hh code-page bytes (read as Windows-1252), \uN Unicode with
 * its fallback skip, paragraph and tab control words, and skips destinations such as font tables, pictures and \*.
 */
export function rtfToText(rtf: string): string {
  if (!rtf.startsWith("{\\rtf")) throw new Error("This isn't an RTF file");
  const cp1252 = new TextDecoder("windows-1252");
  const stack: { skip: boolean; uc: number }[] = [];
  let out = "", skip = false, uc = 1, pending = 0, i = 0;
  while (i < rtf.length) {
    const ch = rtf[i];
    if (ch === "{") { stack.push({ skip, uc }); i++; continue; }
    if (ch === "}") { const s = stack.pop(); if (s) ({ skip, uc } = s); i++; continue; }
    if (ch === "\r" || ch === "\n") { i++; continue; }
    if (ch !== "\\") {
      if (pending > 0) pending--;
      else if (!skip) out += ch;
      i++;
      continue;
    }
    const next = rtf[i + 1];
    if (next === "\\" || next === "{" || next === "}") { if (!skip) out += next; i += 2; continue; }
    if (next === "'") {
      const byte = parseInt(rtf.slice(i + 2, i + 4), 16);
      if (pending > 0) pending--;
      else if (!skip && Number.isFinite(byte)) out += cp1252.decode(Uint8Array.of(byte));
      i += 4;
      continue;
    }
    if (next === "*") { skip = true; i += 2; continue; }
    if (next === "~") { if (!skip) out += " "; i += 2; continue; }
    if (next === "\n" || next === "\r") { if (!skip) out += "\n"; i += 2; continue; }
    const m = /^([a-zA-Z]+)(-?\d+)? ?/.exec(rtf.slice(i + 1, i + 40));
    if (!m) { if (!skip && next === "_") out += "-"; i += 2; continue; }
    i += 1 + m[0].length;
    const word = m[1];
    const arg = m[2] !== undefined ? Number(m[2]) : undefined;
    if (RTF_SKIP.has(word)) { skip = true; continue; }
    if (skip) continue;
    if (word === "uc" && arg !== undefined) uc = arg;
    else if (word === "u" && arg !== undefined) { out += String.fromCharCode(arg < 0 ? arg + 65536 : arg); pending = uc; }
    else if (RTF_CHARS[word]) out += RTF_CHARS[word];
  }
  return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

const escXml = (s: string) => s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");

/** Zero-based column 27 → "AB". */
export function columnName(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

const NUMERIC = /^-?(?:0|[1-9]\d{0,14})(?:\.\d+)?$/;

/**
 * Builds the XML parts of a minimal .xlsx workbook (one file per sheet). Cells that look like plain numbers are stored
 * as numbers, everything else as inline strings; the first row can be bold and frozen as a header. With `dates`,
 * YYYY-MM-DD cells become real dates that Excel can sort and filter by month.
 */
export function xlsxParts(sheets: { name: string; rows: string[][] }[], o: { header?: boolean; dates?: boolean } = {}): Record<string, string> {
  if (!sheets.length) throw new Error("Nothing to write");
  const used = new Set<string>();
  const names = sheets.map((s, i) => {
    let n = (s.name || `Sheet${i + 1}`).replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31) || `Sheet${i + 1}`;
    for (let k = 2; used.has(n.toLowerCase()); k++) n = `${n.slice(0, 28)} ${k}`;
    used.add(n.toLowerCase());
    return n;
  });
  const parts: Record<string, string> = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${escXml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`,
  };
  sheets.forEach((s, si) => {
    const widths: number[] = [];
    const rowsXml = s.rows
      .map((row, r) => {
        const head = o.header && r === 0;
        const cells = row
          .map((v, c) => {
            widths[c] = Math.max(widths[c] ?? 6, Math.min(60, [...v].length + 2));
            if (v === "") return "";
            const ref = `${columnName(c)}${r + 1}`;
            const st = head ? ' s="1"' : "";
            if (o.dates && !head && /^(19|20)\d{2}-\d{2}-\d{2}$/.test(v)) return `<c r="${ref}" s="2"><v>${Date.parse(v) / 86_400_000 + 25569}</v></c>`;
            return !head && NUMERIC.test(v.trim()) ? `<c r="${ref}"${st}><v>${v.trim()}</v></c>` : `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${escXml(v)}</t></is></c>`;
          })
          .join("");
        return `<row r="${r + 1}">${cells}</row>`;
      })
      .join("");
    const pane = o.header && s.rows.length > 1 ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : "";
    const cols = widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : "";
    parts[`xl/worksheets/sheet${si + 1}.xml`] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${pane}${cols}<sheetData>${rowsXml}</sheetData></worksheet>`;
  });
  return parts;
}
