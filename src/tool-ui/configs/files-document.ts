/**
 * Document and spreadsheet tools on the shared file template. PDFs are made through the browser's print dialog
 * ("Save as PDF"), which keeps real, selectable text in every script and language. Parsing libraries load on demand.
 */
import { BombError, cleanHtml, safeUnzip, safeUrl } from "@/engines/security/sanitize";
import { ToolError } from "@/engines/types";
import { baseName } from "@/lib/files";
import { num, type FieldDef, type Values } from "../parts/fields";
import type { FileOut, FileToolConfig, FileToolResult } from "../templates/file-types";
import { fNum, fSelect, fSeg, fText, fToggle } from "./files-pdf";

const office = () => import("@/engines/document/office");
const base = (f: File | undefined, fallback: string) => (f ? baseName(f.name) : fallback);

const fArea = (id: string, label: string, def: string, placeholder: string, rows = 12, mono = true): FieldDef => ({ id, label, kind: "textarea", default: def, placeholder, rows, mono });

/** Text from the first file if one was added, otherwise from the typed field. */
async function sourceText(files: File[], v: Values, field: string, what: string): Promise<string> {
  const text = files[0] ? await files[0].text() : (v[field] ?? "");
  if (!text.trim()) throw new ToolError(`Add a file or paste some ${what} first`);
  return text;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const FONTS: Record<string, string> = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", "Noto Serif", serif',
  mono: 'ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace',
};
const pageFields = (): FieldDef[] => [
  fSeg("page", "Page size", [["A4", "A4"], ["Letter", "Letter"], ["A5", "A5"], ["Legal", "Legal"]]),
  fSeg("orient", "Orientation", [["portrait", "Portrait"], ["landscape", "Landscape"]]),
  fSeg("font", "Font", [["sans", "Sans"], ["serif", "Serif"], ["mono", "Mono"]]),
  fNum("size", "Text size", "11", { suffix: "pt", min: 6, max: 24 }),
  fNum("margin", "Margins", "18", { suffix: "mm", min: 0, max: 50 }),
];

/** A print-ready HTML document with readable defaults for headings, tables, code and quotes. */
export function printDoc(body: string, v: Values, title = "Document", extraCss = ""): string {
  const size = Math.min(24, Math.max(6, num(v.size) || 11));
  const margin = Math.min(50, Math.max(0, Number.isFinite(num(v.margin)) ? num(v.margin) : 18));
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page { size: ${v.page || "A4"} ${v.orient === "landscape" ? "landscape" : "portrait"}; margin: ${margin}mm; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: ${FONTS[v.font] ?? FONTS.sans}; font-size: ${size}pt; line-height: 1.55; color: #111; margin: 0; padding: 0; overflow-wrap: anywhere; }
@media screen { body { padding: 24px 32px; max-width: 900px; margin: auto; } }
h1, h2, h3, h4 { line-height: 1.25; margin: 1.2em 0 .5em; break-after: avoid; }
h1 { font-size: 1.9em; } h2 { font-size: 1.45em; border-bottom: 1px solid #ddd; padding-bottom: .2em; } h3 { font-size: 1.2em; }
p, ul, ol, pre, table, blockquote { margin: 0 0 .9em; }
img { max-width: 100%; height: auto; }
a { color: #1d4ed8; }
code { font-family: ${FONTS.mono}; font-size: .9em; background: #f3f4f6; padding: .1em .3em; border-radius: 3px; }
pre { background: #f6f8fa; border: 1px solid #e5e7eb; border-radius: 6px; padding: .8em 1em; white-space: pre-wrap; break-inside: avoid; }
pre code { background: none; padding: 0; }
blockquote { border-left: 4px solid #d1d5db; padding: .1em 1em; color: #4b5563; }
table { border-collapse: collapse; width: 100%; font-size: .95em; }
th, td { border: 1px solid #d1d5db; padding: .35em .6em; text-align: left; vertical-align: top; }
th { background: #f3f4f6; } tr { break-inside: avoid; }
hr { border: 0; border-top: 1px solid #d1d5db; margin: 1.5em 0; }
math[display="block"] { margin: .8em 0; font-size: 1.15em; }
${extraCss}
</style></head><body>${body}</body></html>`;
}

/** Markdown → HTML with GitHub-style tables and optional $inline$ and $$display$$ maths (rendered as MathML). */
async function markdownHtml(md: string, math: boolean): Promise<string> {
  const { Marked } = await import("marked");
  const marked = new Marked({ gfm: true });
  if (math) {
    const katex = (await import("katex")).default;
    const tex = (s: string, displayMode: boolean) => katex.renderToString(s, { displayMode, output: "mathml", throwOnError: false });
    marked.use({
      extensions: [
        {
          name: "mathBlock", level: "block",
          start: (src: string) => src.indexOf("$$"),
          tokenizer(src: string) {
            const m = /^\$\$([\s\S]+?)\$\$[^\S\n]*(?:\n|$)/.exec(src);
            if (m) return { type: "mathBlock", raw: m[0], text: m[1].trim() };
          },
          renderer: (t) => tex(String(t.text), true),
        },
        {
          name: "mathInline", level: "inline",
          start: (src: string) => src.indexOf("$"),
          tokenizer(src: string) {
            const m = /^\$(?!\s)((?:\\.|[^$\\\n])+?)(?<!\s)\$(?!\d)/.exec(src);
            if (m) return { type: "mathInline", raw: m[0], text: m[1] };
          },
          renderer: (t) => tex(String(t.text), false),
        },
      ],
    });
  }
  // Markdown may contain raw HTML; scripts and code links in it are dropped.
  return cleanHtml(marked.parse(md, { async: false }) as string);
}

/** HTML → Markdown for the common elements (headings, emphasis, links, images, lists, code, quotes, tables). */
export function htmlToMarkdown(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, style, noscript, template, head").forEach((n) => n.remove());
  const inline = (n: Node): string => [...n.childNodes].map(walk).join("");
  const mdUrl = (s: string) => s.replace(/[()\s<>]/g, (c) => encodeURIComponent(c).replace("(", "%28").replace(")", "%29"));
  const escMd = (s: string) => s.replace(/([\\`*_[\]<])/g, "\\$1");
  const list = (el: Element, depth: number): string =>
    [...el.children].filter((c) => c.tagName === "LI").map((li, i) => {
      const marker = el.tagName === "OL" ? `${(Number(el.getAttribute("start")) || 1) + i}.` : "-";
      const nested = [...li.children].filter((c) => c.tagName === "UL" || c.tagName === "OL");
      nested.forEach((c) => c.remove());
      const text = inline(li).trim().replace(/\n+/g, " ");
      return `${"  ".repeat(depth)}${marker} ${text}\n${nested.map((c) => list(c, depth + 1)).join("")}`;
    }).join("");
  function walk(n: Node): string {
    if (n.nodeType === Node.TEXT_NODE) return escMd((n.textContent ?? "").replace(/\s+/g, " "));
    if (n.nodeType !== Node.ELEMENT_NODE) return "";
    const el = n as Element;
    const t = el.tagName;
    const h = /^H([1-6])$/.exec(t);
    if (h) return `\n\n${"#".repeat(Number(h[1]))} ${inline(el).trim()}\n\n`;
    switch (t) {
      case "P": case "SECTION": case "ARTICLE": case "HEADER": case "FOOTER": case "MAIN": case "DIV": return `\n\n${inline(el).trim()}\n\n`;
      case "BR": return "  \n";
      case "HR": return "\n\n---\n\n";
      case "STRONG": case "B": { const s = inline(el).trim(); return s ? `**${s}**` : ""; }
      case "EM": case "I": { const s = inline(el).trim(); return s ? `*${s}*` : ""; }
      case "DEL": case "S": return `~~${inline(el)}~~`;
      case "CODE": return el.parentElement?.tagName === "PRE" ? el.textContent ?? "" : `\`${el.textContent ?? ""}\``;
      case "PRE": { const lang = (el.querySelector("code")?.className.match(/language-(\S+)/) ?? [])[1] ?? ""; return `\n\n\`\`\`${lang}\n${(el.textContent ?? "").replace(/\n$/, "")}\n\`\`\`\n\n`; }
      case "A": { const href = safeUrl(el.getAttribute("href")); const s = inline(el).trim(); return href ? `[${s || href}](${mdUrl(href)})` : s; }
      case "IMG": return `![${escMd(el.getAttribute("alt") ?? "")}](${mdUrl(safeUrl(el.getAttribute("src"), true))})`;
      case "UL": case "OL": return `\n\n${list(el, 0)}\n`;
      case "BLOCKQUOTE": return `\n\n${inline(el).trim().split("\n").map((l) => `> ${l}`).join("\n")}\n\n`;
      case "TABLE": {
        const rows = [...el.querySelectorAll("tr")].map((tr) => [...tr.querySelectorAll("th, td")].map((c) => inline(c).trim().replace(/\|/g, "\\|").replace(/\n+/g, " ")));
        if (!rows.length) return "";
        const w = Math.max(...rows.map((r) => r.length));
        const line = (r: string[]) => `| ${Array.from({ length: w }, (_, i) => r[i] ?? "").join(" | ")} |`;
        return `\n\n${line(rows[0])}\n| ${Array(w).fill("---").join(" | ")} |\n${rows.slice(1).map(line).join("\n")}\n\n`;
      }
      default: return inline(el);
    }
  }
  return walk(doc.body).replace(/[ \t]+\n/g, (m) => (m.endsWith("  \n") ? m : "\n")).replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/** An office file never needs more than this once unpacked. */
const OFFICE_LIMIT = 400 * 1024 * 1024;
/** Mammoth unzips by itself, so a Word file is checked first and nothing is unpacked here. */
async function checkZip(f: File) {
  await safeUnzip(new Uint8Array(await f.arrayBuffer()), OFFICE_LIMIT, () => false);
}

async function docxHtml(f: File): Promise<{ html: string; warnings: number }> {
  if (!/\.docx$/i.test(f.name)) throw new ToolError(`“${f.name}” isn't a .docx file`, "Old .doc files must be saved as .docx in Word or LibreOffice first.");
  const mammoth = (await import("mammoth")).default;
  try {
    await checkZip(f);
    const r = await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() });
    return { html: cleanHtml(r.value), warnings: r.messages.filter((m) => m.type === "warning").length };
  } catch (e) {
    if (e instanceof BombError) throw new ToolError(`“${f.name}” is not safe to open`, e.message);
    throw new ToolError(`“${f.name}” couldn't be read as a Word document`);
  }
}
async function docxText(f: File): Promise<string> {
  if (!/\.docx$/i.test(f.name)) throw new ToolError(`“${f.name}” isn't a .docx file`, "Old .doc files must be saved as .docx first.");
  const mammoth = (await import("mammoth")).default;
  try {
    await checkZip(f);
    return (await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value.replace(/\n{3,}/g, "\n\n").trim();
  } catch (e) {
    if (e instanceof BombError) throw new ToolError(`“${f.name}” is not safe to open`, e.message);
    throw new ToolError(`“${f.name}” couldn't be read as a Word document`);
  }
}

/** Unzips an office or eBook file; names are kept as stored. */
async function unzipFile(f: File, kind: string): Promise<Record<string, Uint8Array>> {
  try {
    return await safeUnzip(new Uint8Array(await f.arrayBuffer()), OFFICE_LIMIT);
  } catch (e) {
    if (e instanceof BombError) throw new ToolError(`“${f.name}” is not safe to open`, e.message);
    throw new ToolError(`“${f.name}” isn't a valid ${kind} file`, "It may be damaged, password-protected or an older binary format.");
  }
}
const utf8 = (b: Uint8Array | undefined) => (b ? new TextDecoder().decode(b) : "");

async function wordStats(text: string): Promise<FileToolResult["stats"]> {
  const { textStats } = await import("@/engines/pdf/text");
  const s = textStats(text);
  return [{ label: "Words", value: s.words.toLocaleString() }, { label: "Characters", value: s.characters.toLocaleString() }];
}

/** Markdown tokens → a Word document built with docx (headings, emphasis, links, lists, code, quotes, tables). */
async function markdownDocx(md: string, title: string, fontSize: number): Promise<Blob> {
  const { Marked } = await import("marked");
  const d = await import("docx");
  type Tok = { type: string; raw: string; text?: string; tokens?: Tok[]; depth?: number; ordered?: boolean; items?: Tok[]; href?: string; lang?: string; header?: { tokens: Tok[] }[]; rows?: { tokens: Tok[] }[][] };
  const tokens = new Marked({ gfm: true }).lexer(md) as unknown as Tok[];
  type Run = InstanceType<typeof d.TextRun> | InstanceType<typeof d.ExternalHyperlink>;
  const runs = (toks: Tok[] | undefined, st: { bold?: boolean; italics?: boolean; strike?: boolean } = {}): Run[] =>
    (toks ?? []).flatMap((t): Run[] => {
      switch (t.type) {
        case "strong": return runs(t.tokens, { ...st, bold: true });
        case "em": return runs(t.tokens, { ...st, italics: true });
        case "del": return runs(t.tokens, { ...st, strike: true });
        case "codespan": return [new d.TextRun({ text: decode(t.text ?? ""), font: "Consolas", ...st })];
        case "br": return [new d.TextRun({ text: "", break: 1 })];
        case "link": return [new d.ExternalHyperlink({ link: t.href ?? "", children: [new d.TextRun({ text: plain(t.tokens) || t.href || "", style: "Hyperlink", ...st })] })];
        case "image": return [new d.TextRun({ text: `[image: ${t.text || t.href}]`, italics: true })];
        case "text": return t.tokens ? runs(t.tokens, st) : [new d.TextRun({ text: decode(t.text ?? ""), ...st })];
        default: return [new d.TextRun({ text: decode(t.text ?? t.raw), ...st })];
      }
    });
  const plain = (toks: Tok[] | undefined): string => (toks ?? []).map((t) => (t.tokens ? plain(t.tokens) : decode(t.text ?? ""))).join("");
  const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e as string]!);
  const H = [d.HeadingLevel.HEADING_1, d.HeadingLevel.HEADING_2, d.HeadingLevel.HEADING_3, d.HeadingLevel.HEADING_4, d.HeadingLevel.HEADING_5, d.HeadingLevel.HEADING_6];
  let listId = 0;
  const blocks = (toks: Tok[], quote = false): (InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>)[] =>
    toks.flatMap((t) => {
      switch (t.type) {
        case "heading": return [new d.Paragraph({ heading: H[(t.depth ?? 1) - 1], children: runs(t.tokens) })];
        case "paragraph": return [new d.Paragraph({ children: runs(t.tokens, quote ? { italics: true } : {}), indent: quote ? { left: 720 } : undefined })];
        case "code": return [new d.Paragraph({ shading: { type: d.ShadingType.CLEAR, fill: "F3F4F6", color: "auto" }, children: (t.text ?? "").split("\n").map((l, i) => new d.TextRun({ text: l, font: "Consolas", size: Math.round(fontSize * 1.8), break: i ? 1 : 0 })) })];
        case "blockquote": return blocks(t.tokens ?? [], true);
        case "hr": return [new d.Paragraph({ border: { bottom: { style: d.BorderStyle.SINGLE, size: 6, color: "BBBBBB", space: 1 } }, children: [] })];
        case "list": {
          const ref = t.ordered ? `ol${listId++}` : "";
          const items = (lst: Tok, level: number): InstanceType<typeof d.Paragraph>[] =>
            (lst.items ?? []).flatMap((it) => {
              const inl = (it.tokens ?? []).filter((x) => x.type !== "list");
              const kids = (it.tokens ?? []).filter((x) => x.type === "list");
              const children = inl.flatMap((x) => runs(x.tokens ?? [x]));
              const p = new d.Paragraph(lst.ordered ? { numbering: { reference: ref || "ol0", level }, children } : { bullet: { level }, children });
              return [p, ...kids.flatMap((k) => items(k, Math.min(level + 1, 8)))];
            });
          return items(t, 0);
        }
        case "table": {
          const cell = (c: { tokens: Tok[] }, head: boolean) => new d.TableCell({ children: [new d.Paragraph({ children: runs(c.tokens, head ? { bold: true } : {}) })], shading: head ? { type: d.ShadingType.CLEAR, fill: "F3F4F6", color: "auto" } : undefined });
          return [new d.Table({ width: { size: 100, type: d.WidthType.PERCENTAGE }, rows: [new d.TableRow({ tableHeader: true, children: (t.header ?? []).map((c) => cell(c, true)) }), ...(t.rows ?? []).map((r) => new d.TableRow({ children: r.map((c) => cell(c, false)) }))] })];
        }
        case "space": return [];
        default: return t.text ? [new d.Paragraph({ children: [new d.TextRun(decode(t.text))] })] : [];
      }
    });
  const children = blocks(tokens);
  const doc = new d.Document({
    title,
    creator: "DailyUse",
    styles: { default: { document: { run: { size: Math.round(fontSize * 2), font: "Calibri" } } } },
    numbering: { config: Array.from({ length: Math.max(1, listId) }, (_, i) => ({ reference: `ol${i}`, levels: Array.from({ length: 9 }, (_, level) => ({ level, format: d.LevelFormat.DECIMAL, text: `%${level + 1}.`, alignment: d.AlignmentType.START, style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } } })) })) },
    sections: [{ children: children.length ? children : [new d.Paragraph("")] }],
  });
  return d.Packer.toBlob(doc);
}

const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function xlsxBlob(sheets: { name: string; rows: string[][] }[], header: boolean): Promise<Blob> {
  const { xlsxParts } = await office();
  const { zipSync, strToU8 } = await import("fflate");
  const parts = xlsxParts(sheets, { header });
  return new Blob([zipSync(Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, strToU8(v)]))) as BlobPart], { type: XLSX_TYPE });
}

async function readWorkbook(f: File) {
  if (!/\.xlsx$|\.xlsm$/i.test(f.name)) throw new ToolError(`“${f.name}” isn't an .xlsx file`, "Old .xls files must be saved as .xlsx first.");
  const o = await office();
  const zip = await unzipFile(f, "Excel");
  const sheets = o.workbookSheets(utf8(zip["xl/workbook.xml"]), utf8(zip["xl/_rels/workbook.xml.rels"]));
  if (!sheets.length) throw new ToolError(`No worksheets found in “${f.name}”`);
  const shared = o.sharedStrings(utf8(zip["xl/sharedStrings.xml"]));
  const dates = o.dateStyleIndexes(utf8(zip["xl/styles.xml"]));
  return sheets.map((s) => ({ name: s.name, rows: o.sheetRows(utf8(zip[s.path]), shared, dates) }));
}

const SAMPLE_MD = `# Weekly report

Everything ran **on time** this week. See the [project page](https://example.com).

## Highlights

- Shipped the new *search*
- Fixed 12 bugs
  - 3 were critical

| Area | Status |
| --- | --- |
| Web | Done |
| App | In review |

> Keep it simple.

Energy: $E = mc^2$

$$\\int_0^1 x^2\\,dx = \\frac{1}{3}$$
`;

export const FILE_CONFIGS_DOCUMENT: Record<string, FileToolConfig> = {
  "document.markdown-to-pdf": {
    accept: ["md", "markdown", "txt"], minFiles: 0, action: "Make PDF", inputLabel: "Choose a Markdown file (or type below)",
    fields: [fArea("md", "Markdown", SAMPLE_MD, "# Title"), fToggle("math", "Render $maths$ (LaTeX)", "true"), ...pageFields()],
    run: async (files, v) => {
      const md = await sourceText(files, v, "md", "Markdown");
      const html = await markdownHtml(md, v.math === "true");
      const title = md.match(/^#\s+(.+)$/m)?.[1] ?? base(files[0], "Document");
      return { printHtml: printDoc(html, v, title), stats: await wordStats(md) };
    },
  },
  "document.markdown-to-html": {
    accept: ["md", "markdown", "txt"], minFiles: 0, action: "Convert", inputLabel: "Choose a Markdown file (or type below)",
    fields: [fArea("md", "Markdown", SAMPLE_MD, "# Title"), fSeg("wrap", "Output", [["fragment", "HTML only"], ["page", "Full styled page"]]), fToggle("math", "Render $maths$ as MathML", "true")],
    run: async (files, v) => {
      const md = await sourceText(files, v, "md", "Markdown");
      const html = await markdownHtml(md, v.math === "true");
      const out = v.wrap === "page" ? printDoc(html, {}, md.match(/^#\s+(.+)$/m)?.[1] ?? "Document") : html;
      return { text: out, textName: `${base(files[0], "document")}.html`, printHtml: printDoc(html, {}) };
    },
  },
  "document.markdown-to-word": {
    accept: ["md", "markdown", "txt"], minFiles: 0, action: "Make Word file", inputLabel: "Choose a Markdown file (or type below)",
    fields: [fArea("md", "Markdown", SAMPLE_MD.replace(/\nEnergy[\s\S]*$/, "\n"), "# Title"), fNum("size", "Body text size", "11", { suffix: "pt", min: 8, max: 20 })],
    hint: "Headings become Word heading styles, so the document gets a navigation pane and can take a table of contents.",
    run: async (files, v) => {
      const md = await sourceText(files, v, "md", "Markdown");
      const title = md.match(/^#\s+(.+)$/m)?.[1] ?? base(files[0], "Document");
      const blob = await markdownDocx(md, title, Math.min(20, Math.max(8, num(v.size) || 11)));
      return { files: [{ name: `${base(files[0], "document")}.docx`, blob: new Blob([blob], { type: DOCX_TYPE }) }], stats: await wordStats(md) };
    },
  },
  "document.text-to-word": {
    accept: ["txt", "text", "log"], minFiles: 0, action: "Make Word file", inputLabel: "Choose a text file (or type below)",
    fields: [fArea("text", "Text", "Dear team,\n\nPlease find the notes from today's meeting below.\n\nThanks,\nAsha", "Type or paste text", 10, false), fNum("size", "Text size", "12", { suffix: "pt", min: 8, max: 24 }), fSeg("font", "Font", [["Calibri", "Calibri"], ["Times New Roman", "Times"], ["Arial", "Arial"], ["Consolas", "Consolas"]])],
    run: async (files, v) => {
      const text = await sourceText(files, v, "text", "text");
      const d = await import("docx");
      const doc = new d.Document({
        styles: { default: { document: { run: { size: Math.round((Math.min(24, Math.max(8, num(v.size) || 12))) * 2), font: v.font || "Calibri" } } } },
        sections: [{ children: text.replace(/\r\n?/g, "\n").split("\n").map((line) => new d.Paragraph({ children: [new d.TextRun(line)] })) }],
      });
      return { files: [{ name: `${base(files[0], "document")}.docx`, blob: new Blob([await d.Packer.toBlob(doc)], { type: DOCX_TYPE }) }], stats: await wordStats(text) };
    },
  },
  "document.text-to-pdf": {
    accept: ["txt", "text", "log", "csv", "json", "md", "js", "ts", "py", "java", "c", "cpp", "cs", "go", "rs", "html", "css", "xml", "yaml", "yml", "sql", "sh"], minFiles: 0, action: "Make PDF", inputLabel: "Choose a text or code file (or type below)",
    fields: [fArea("text", "Text", "", "Type or paste text", 10, false), fToggle("lines", "Line numbers"), ...pageFields()],
    hint: "Any language and script works: the text is printed with your system fonts and stays selectable in the PDF.",
    run: async (files, v) => {
      const text = (await sourceText(files, v, "text", "text")).replace(/\r\n?/g, "\n");
      const isCode = files[0] && !/\.(txt|text|md|log)$/i.test(files[0].name);
      const vv = { ...v, font: isCode && v.font === "sans" ? "mono" : v.font };
      const body = v.lines === "true"
        ? `<table class="ln">${text.split("\n").map((l, i) => `<tr><td class="n">${i + 1}</td><td>${esc(l) || "&nbsp;"}</td></tr>`).join("")}</table>`
        : `<div class="pre">${esc(text)}</div>`;
      const css = `.pre, table.ln td { white-space: pre-wrap; unicode-bidi: plaintext; text-align: start; } table.ln, table.ln td { border: 0; padding: 0 .6em 0 0; white-space: pre-wrap; font-size: 1em; } td.n { color: #9ca3af; text-align: right; width: 1%; user-select: none; }`;
      return { printHtml: printDoc(body, vv, base(files[0], "Text"), css), stats: [{ label: "Lines", value: text.split("\n").length.toLocaleString() }] };
    },
  },
  "document.html-to-pdf": {
    accept: ["html", "htm", "xhtml"], minFiles: 0, action: "Make PDF", inputLabel: "Choose an HTML file (or paste below)",
    fields: [fArea("html", "HTML", "<h1>Invoice #1042</h1>\n<p>Thank you for your order.</p>\n<table>\n  <tr><th>Item</th><th>Price</th></tr>\n  <tr><td>Design work</td><td>$400</td></tr>\n</table>", "<h1>Hello</h1>"), fToggle("style", "Add clean default styles", "true"), ...pageFields()],
    hint: "Scripts never run. Pictures, fonts and styles linked from other places aren't loaded, so embed them in the file.",
    run: async (files, v) => {
      const html = await sourceText(files, v, "html", "HTML");
      const body = html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html;
      const headStyles = [...html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/gi)].map((m) => m[0]).join("");
      const doc = v.style === "true" ? printDoc(headStyles + body, v, html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? base(files[0], "Document")) : /<html[\s>]/i.test(html) ? html : `<!doctype html><meta charset="utf-8">${html}`;
      return { printHtml: doc };
    },
  },
  "document.html-to-markdown": {
    accept: ["html", "htm", "xhtml"], minFiles: 0, action: "Convert", inputLabel: "Choose an HTML file (or paste below)",
    fields: [fArea("html", "HTML", '<h2>Release notes</h2>\n<p>This version is <strong>faster</strong> and <a href="https://example.com">easier</a> to use.</p>\n<ul><li>New export</li><li>Dark mode</li></ul>', "<p>Hello</p>")],
    run: async (files, v) => {
      const md = htmlToMarkdown(await sourceText(files, v, "html", "HTML"));
      return { text: md, textName: `${base(files[0], "document")}.md`, stats: await wordStats(md) };
    },
  },
  "document.word-to-pdf": {
    accept: ["docx"], action: "Make PDF", inputLabel: "Choose a Word document (.docx)",
    fields: pageFields().map((f) => (f.id === "font" ? { ...f, default: "serif" } : f)),
    hint: "Keeps headings, lists, tables, links and pictures. Exact Word layout (columns, text boxes, headers) isn't reproduced.",
    run: async ([f], v) => {
      const { html, warnings } = await docxHtml(f);
      return { printHtml: printDoc(html, v, base(f, "Document")), stats: await wordStats(html.replace(/<[^>]+>/g, " ")), note: warnings ? `${warnings} Word feature(s) had no direct equivalent and were simplified.` : undefined };
    },
  },
  "document.word-to-html": {
    accept: ["docx"], multiple: true, perFile: true, action: "Convert", inputLabel: "Choose Word documents (.docx)",
    fields: [fSeg("wrap", "Output", [["fragment", "Clean HTML only"], ["page", "Full styled page"]])],
    run: async ([f], v) => {
      const { html } = await docxHtml(f);
      const out = v.wrap === "page" ? printDoc(html, {}, base(f, "Document")) : html;
      return { files: [{ name: `${base(f, "document")}.html`, blob: new Blob([out], { type: "text/html;charset=utf-8" }) }], text: out.length < 400_000 ? out : undefined, textName: `${base(f, "document")}.html` };
    },
  },
  "document.word-to-markdown": {
    accept: ["docx"], action: "Convert", inputLabel: "Choose a Word document (.docx)",
    run: async ([f]) => {
      const { html } = await docxHtml(f);
      const md = htmlToMarkdown(html.replace(/<img\b[^>]*src="data:[^"]*"[^>]*>/gi, "<em>[image]</em>"));
      return { text: md, textName: `${base(f, "document")}.md`, stats: await wordStats(md), note: "Embedded pictures are marked [image]; use Word to HTML to keep them." };
    },
  },
  "document.word-to-text": {
    accept: ["docx"], multiple: true, perFile: true, action: "Extract text", inputLabel: "Choose Word documents (.docx)",
    run: async ([f]) => {
      const text = await docxText(f);
      return { text, textName: `${base(f, "document")}.txt`, files: [{ name: `${base(f, "document")}.txt`, blob: new Blob([text], { type: "text/plain;charset=utf-8" }) }], stats: await wordStats(text) };
    },
  },
  "document.word-count-docx": {
    accept: ["docx", "odt", "txt", "md", "rtf"], multiple: true, action: "Count words", inputLabel: "Choose Word, ODT, RTF or text files",
    run: async (files, _v, ctx) => {
      const o = await office();
      const { textStats } = await import("@/engines/pdf/text");
      const rows: { name: string; words: number; chars: number; noSpaces: number; paras: number }[] = [];
      for (const f of files) {
        ctx.progress(`Reading ${f.name}`);
        const ext = f.name.split(".").pop()?.toLowerCase();
        const text = ext === "docx" ? await docxText(f) : ext === "odt" ? o.odtText(utf8((await unzipFile(f, "OpenDocument"))["content.xml"])) : ext === "rtf" ? o.rtfToText(new TextDecoder("windows-1252").decode(await f.arrayBuffer())) : await f.text();
        const st = textStats(text);
        rows.push({ name: f.name, words: st.words, chars: st.characters, noSpaces: st.charactersNoSpaces, paras: text.split(/\n/).filter((l) => l.trim()).length });
      }
      const total = rows.reduce((t, r) => ({ ...t, words: t.words + r.words, chars: t.chars + r.chars, noSpaces: t.noSpaces + r.noSpaces, paras: t.paras + r.paras }), { name: "Total", words: 0, chars: 0, noSpaces: 0, paras: 0 });
      const n = (x: number) => x.toLocaleString();
      const table = [...rows, ...(rows.length > 1 ? [total] : [])].map((r) => `${r.name}\t${n(r.words)} words\t${n(r.chars)} characters\t${n(r.noSpaces)} without spaces\t${n(r.paras)} paragraphs`).join("\n");
      return {
        stats: [{ label: rows.length > 1 ? "Total words" : "Words", value: n(total.words) }, { label: "Characters", value: n(total.chars) }, { label: "Characters (no spaces)", value: n(total.noSpaces) }, { label: "Paragraphs", value: n(total.paras) }, { label: "Reading time", value: `about ${Math.max(1, Math.round(total.words / 230))} min` }],
        text: table, textName: "word-count.txt",
      };
    },
  },
  "document.odt-to-text": {
    accept: ["odt", "ott"], multiple: true, perFile: true, action: "Extract text", inputLabel: "Choose OpenDocument text files (.odt)",
    run: async ([f]) => {
      const { odtText } = await office();
      const zip = await unzipFile(f, "OpenDocument");
      if (!zip["content.xml"]) throw new ToolError(`“${f.name}” has no document content`);
      const text = odtText(utf8(zip["content.xml"]));
      return { text, textName: `${base(f, "document")}.txt`, stats: await wordStats(text) };
    },
  },
  "document.pptx-to-text": {
    accept: ["pptx"], multiple: true, perFile: true, action: "Extract text", inputLabel: "Choose PowerPoint files (.pptx)",
    fields: [fToggle("notes", "Include speaker notes", "true")],
    run: async ([f], v) => {
      const { pptxSlideText, slideOrder } = await office();
      const zip = await unzipFile(f, "PowerPoint");
      const slides = slideOrder(Object.keys(zip));
      if (!slides.length) throw new ToolError(`No slides found in “${f.name}”`, "Old .ppt files must be saved as .pptx first.");
      const parts = slides.map((p, i) => {
        const n = p.match(/(\d+)\.xml$/)![1];
        const notes = v.notes === "true" ? pptxSlideText(utf8(zip[`ppt/notesSlides/notesSlide${n}.xml`])).split("\n").filter((l) => !/^\d+$/.test(l.trim())).join("\n") : "";
        return `--- Slide ${i + 1} ---\n${pptxSlideText(utf8(zip[p]))}${notes ? `\n\nNotes:\n${notes}` : ""}`;
      });
      const text = parts.join("\n\n");
      return { text, textName: `${base(f, "slides")}.txt`, stats: [{ label: "Slides", value: String(slides.length) }, ...((await wordStats(text)) ?? [])] };
    },
  },
  "document.epub-to-text": {
    accept: ["epub"], action: "Extract text", inputLabel: "Choose an eBook (.epub)",
    hint: "Works with DRM-free EPUB files only.",
    run: async ([f]) => {
      const o = await office();
      const zip = await unzipFile(f, "EPUB");
      if (zip["META-INF/encryption.xml"] && /EncryptedData/.test(utf8(zip["META-INF/encryption.xml"])) && !/obfuscation/i.test(utf8(zip["META-INF/encryption.xml"]))) throw new ToolError("This eBook is DRM-protected", "Only DRM-free EPUB files can be read.");
      const opfPath = o.epubPackagePath(utf8(zip["META-INF/container.xml"]));
      if (!opfPath || !zip[opfPath]) throw new ToolError(`“${f.name}” isn't a valid EPUB`);
      const { title, author, files } = o.epubSpine(utf8(zip[opfPath]), opfPath);
      const chapters = files.map((p) => o.htmlToText(utf8(zip[p]))).filter(Boolean);
      const text = [title, author && `by ${author}`, ...chapters].filter(Boolean).join("\n\n");
      return { text, textName: `${base(f, "book")}.txt`, stats: [{ label: "Title", value: title || "—" }, { label: "Sections", value: String(chapters.length) }, ...((await wordStats(text)) ?? [])] };
    },
  },
  "document.rtf-to-text": {
    accept: ["rtf"], multiple: true, perFile: true, action: "Extract text", inputLabel: "Choose RTF files",
    run: async ([f]) => {
      const { rtfToText } = await office();
      let text: string;
      try {
        text = rtfToText(new TextDecoder("windows-1252").decode(await f.arrayBuffer()));
      } catch {
        throw new ToolError(`“${f.name}” isn't an RTF file`);
      }
      return { text, textName: `${base(f, "document")}.txt`, stats: await wordStats(text) };
    },
  },
  "document.latex-math": {
    accept: [], action: "Render", inputLabel: "",
    fields: [fArea("tex", "LaTeX equations (one per line, or separate blocks with a blank line)", "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}\n\ne^{i\\pi} + 1 = 0\n\n\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}\n\n\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}", "\\frac{a}{b}"), fSeg("split", "Split equations by", [["blank", "Blank lines"], ["line", "Each line"]]), fSeg("out", "Copy as", [["mathml", "MathML (Word, web)"], ["html", "HTML page"]]), fNum("size", "Size", "16", { suffix: "pt", min: 8, max: 48 })],
    hint: "Paste MathML into Word (Insert → Equation → paste) or any web page. Save as PDF for print-quality equations.",
    run: async (_f, v) => {
      const katex = (await import("katex")).default;
      const src = (v.tex ?? "").trim();
      if (!src) throw new ToolError("Type a LaTeX equation first");
      const eqs = (v.split === "line" ? src.split(/\n/) : src.split(/\n\s*\n/)).map((s) => s.trim().replace(/^\$\$?|\$\$?$/g, "").trim()).filter(Boolean);
      const errors: string[] = [];
      const ml = eqs.map((e, i) => {
        try { return katex.renderToString(e, { displayMode: true, output: "mathml", throwOnError: true }); } catch (err) { errors.push(`Equation ${i + 1}: ${(err as Error).message.replace(/^KaTeX parse error: /, "")}`); return katex.renderToString(e, { displayMode: true, output: "mathml", throwOnError: false }); }
      });
      const size = Math.min(48, Math.max(8, num(v.size) || 16));
      const page = printDoc(ml.map((m) => `<div class="eq">${m}</div>`).join(""), { size: String(size) }, "Equations", `.eq { margin: 1.2em 0; } math { font-size: ${size}pt; }`);
      return { printHtml: page, text: v.out === "html" ? page : ml.map((m) => m.replace(/^<span class="katex-display"><span class="katex">|<\/span><\/span>$/g, "").replace(/^<span class="katex">|<\/span>$/g, "")).join("\n\n"), textName: v.out === "html" ? "equations.html" : "equations.mml", stats: [{ label: "Equations", value: String(eqs.length) }], note: errors.length ? errors.join(" · ") : undefined };
    },
  },
  "data.excel-to-csv": {
    accept: ["xlsx", "xlsm"], multiple: true, perFile: true, action: "Convert", inputLabel: "Choose Excel files (.xlsx)",
    fields: [fSeg("delim", "Separator", [[",", "Comma"], [";", "Semicolon"], ["\t", "Tab"]])],
    hint: "Every sheet becomes its own CSV with values as last saved by Excel. Date cells are written as YYYY-MM-DD.",
    run: async ([f], v) => {
      const { toCsv } = await office();
      const sheets = await readWorkbook(f);
      const ext = v.delim === "\t" ? "tsv" : "csv";
      const files: FileOut[] = sheets.map((s) => ({ name: `${base(f, "book")}${sheets.length > 1 ? `-${s.name.replace(/[\\/:*?"<>|]+/g, "_")}` : ""}.${ext}`, blob: new Blob(["﻿" + toCsv(s.rows, v.delim || ",")], { type: "text/csv;charset=utf-8" }) }));
      return { files, stats: sheets.map((s) => ({ label: s.name, value: `${s.rows.length} rows × ${Math.max(0, ...s.rows.map((r) => r.length))} cols` })) };
    },
  },
  "data.excel-to-json": {
    accept: ["xlsx", "xlsm"], action: "Convert", inputLabel: "Choose an Excel file (.xlsx)",
    fields: [fToggle("header", "First row holds column names", "true"), fToggle("numbers", "Turn numeric text into numbers", "true")],
    run: async ([f], v) => {
      const sheets = await readWorkbook(f);
      const val = (s: string) => (v.numbers === "true" && /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s) && s.length < 16 ? Number(s) : s);
      const conv = (rows: string[][]) => {
        if (v.header !== "true" || !rows.length) return rows.map((r) => r.map(val));
        const keys = rows[0].map((k, i) => k.trim() || `column${i + 1}`);
        return rows.slice(1).filter((r) => r.some(Boolean)).map((r) => Object.fromEntries(keys.map((k, i) => [k, val(r[i] ?? "")])));
      };
      const out = sheets.length === 1 ? conv(sheets[0].rows) : Object.fromEntries(sheets.map((s) => [s.name, conv(s.rows)]));
      return { text: JSON.stringify(out, null, 2), textName: `${base(f, "book")}.json`, stats: sheets.map((s) => ({ label: s.name, value: `${s.rows.length} rows` })) };
    },
  },
  "data.csv-to-excel": {
    accept: ["csv", "tsv", "txt"], multiple: true, reorder: true, minFiles: 0, action: "Make Excel file", inputLabel: "Choose CSV files (each becomes a sheet), or paste below",
    fields: [fArea("csv", "CSV", "Name,City,Amount\nAsha,Pune,1200\nLiam,Dublin,950", "a,b,c"), fSelect("delim", "Separator", [["auto", "Detect"], [",", "Comma"], [";", "Semicolon"], ["\t", "Tab"]]), fToggle("header", "Bold, frozen header row", "true")],
    run: async (files, v) => {
      const { parseCsv } = await import("@/engines/dev/convert");
      const detect = (t: string) => { const l = t.split("\n", 1)[0]; return [",", ";", "\t", "|"].sort((a, b) => l.split(b).length - l.split(a).length)[0]; };
      const inputs = files.length ? await Promise.all(files.map(async (f) => ({ name: baseName(f.name), text: await f.text() }))) : [{ name: "Sheet1", text: v.csv ?? "" }];
      if (!inputs.some((i) => i.text.trim())) throw new ToolError("Add a CSV file or paste some CSV first");
      const sheets = inputs.map((i) => ({ name: i.name, rows: parseCsv(i.text.replace(/^﻿/, ""), v.delim === "auto" || !v.delim ? detect(i.text) : v.delim) }));
      return { files: [{ name: `${files.length === 1 ? baseName(files[0].name) : "workbook"}.xlsx`, blob: await xlsxBlob(sheets, v.header === "true") }], stats: sheets.map((s) => ({ label: s.name, value: `${s.rows.length} rows` })) };
    },
  },
  "data.json-to-excel": {
    accept: ["json"], minFiles: 0, action: "Make Excel file", inputLabel: "Choose a JSON file (or paste below)",
    fields: [fArea("json", "JSON (an array of objects, or an object of arrays for several sheets)", '[\n  {"name": "Asha", "city": "Pune", "amount": 1200},\n  {"name": "Liam", "city": "Dublin", "amount": 950}\n]', "[ {...} ]")],
    run: async (files, v) => {
      let data: unknown;
      try { data = JSON.parse(await sourceText(files, v, "json", "JSON")); } catch (e) { if (e instanceof ToolError) throw e; throw new ToolError("That isn't valid JSON", (e as Error).message); }
      const cell = (x: unknown) => (x === null || x === undefined ? "" : typeof x === "object" ? JSON.stringify(x) : String(x));
      const toRows = (arr: unknown[]): string[][] => {
        if (arr.every((r) => Array.isArray(r))) return (arr as unknown[][]).map((r) => r.map(cell));
        const keys: string[] = [];
        for (const r of arr) if (r && typeof r === "object") for (const k of Object.keys(r)) if (!keys.includes(k)) keys.push(k);
        return keys.length ? [keys, ...arr.map((r) => keys.map((k) => cell((r as Record<string, unknown>)?.[k])))] : arr.map((r) => [cell(r)]);
      };
      const sheets = Array.isArray(data) ? [{ name: "Sheet1", rows: toRows(data) }] : data && typeof data === "object" && Object.values(data).every(Array.isArray) ? Object.entries(data as Record<string, unknown[]>).map(([name, arr]) => ({ name, rows: toRows(arr) })) : data && typeof data === "object" ? [{ name: "Sheet1", rows: toRows([data]) }] : null;
      if (!sheets) throw new ToolError("The JSON must be an array or an object");
      return { files: [{ name: `${base(files[0], "data")}.xlsx`, blob: await xlsxBlob(sheets, true) }], stats: sheets.map((s) => ({ label: s.name, value: `${Math.max(0, s.rows.length - 1)} rows` })) };
    },
  },
  "data.csv-to-pdf": {
    accept: ["csv", "tsv", "txt"], minFiles: 0, action: "Make PDF", inputLabel: "Choose a CSV file (or paste below)",
    fields: [fArea("csv", "CSV", "Date,Item,Amount\n2026-12-01,Groceries,54.20\n2026-12-03,Fuel,40.00\n2026-12-07,Internet,29.99", "a,b,c"), fSelect("delim", "Separator", [["auto", "Detect"], [",", "Comma"], [";", "Semicolon"], ["\t", "Tab"]]), fToggle("header", "First row is a header", "true"), fText("title", "Title (optional)", ""), fToggle("zebra", "Striped rows", "true"), ...pageFields().map((f) => (f.id === "size" ? { ...f, default: "9" } : f.id === "margin" ? { ...f, default: "12" } : f))],
    run: async (files, v) => {
      const { parseCsv } = await import("@/engines/dev/convert");
      const text = (await sourceText(files, v, "csv", "CSV")).replace(/^﻿/, "");
      const l = text.split("\n", 1)[0];
      const delim = v.delim === "auto" || !v.delim ? [",", ";", "\t", "|"].sort((a, b) => l.split(b).length - l.split(a).length)[0] : v.delim;
      const rows = parseCsv(text, delim).filter((r) => r.some((c) => c.trim()));
      const head = v.header === "true" ? rows.shift() : undefined;
      const num = (s: string) => /^-?[\d,]+(\.\d+)?%?$/.test(s.trim());
      const td = (c: string, tag: string) => `<${tag}${tag === "td" && num(c) ? ' class="r"' : ""}>${esc(c)}</${tag}>`;
      const table = `<table>${head ? `<thead><tr>${head.map((c) => td(c, "th")).join("")}</tr></thead>` : ""}<tbody>${rows.map((r) => `<tr>${r.map((c) => td(c, "td")).join("")}</tr>`).join("")}</tbody></table>`;
      const css = `thead { display: table-header-group; } td.r { text-align: right; font-variant-numeric: tabular-nums; } ${v.zebra === "true" ? "tbody tr:nth-child(even) td { background: #f9fafb; }" : ""}`;
      return { printHtml: printDoc(`${v.title ? `<h2>${esc(v.title)}</h2>` : ""}${table}`, v, v.title || base(files[0], "Table"), css), stats: [{ label: "Rows", value: rows.length.toLocaleString() }, { label: "Columns", value: String(Math.max(0, ...rows.map((r) => r.length), head?.length ?? 0)) }] };
    },
  },
};
