/**
 * PDF organise / edit / convert tools built on pdf-lib (src/engines/pdf/pages.ts), served by the shared file template.
 * Engines load on first run, so a tool page only downloads pdf-lib when it's used.
 */
import { ToolError } from "@/engines/types";
import { baseName } from "@/lib/files";
import { num, type FieldDef, type Values } from "../parts/fields";
import type { FileOut, FileToolConfig } from "../templates/file-types";

const engine = () => import("@/engines/pdf/pages");
export const pdfOut = (bytes: Uint8Array, name: string): FileOut => ({ name, blob: new Blob([bytes as BlobPart], { type: "application/pdf" }) });
const pdf = pdfOut;
export const bytesOf = async (f: File) => new Uint8Array(await f.arrayBuffer());
const base = (f: File) => baseName(f.name);

type Opt = [value: string, label: string];
export const fText = (id: string, label: string, def: string, placeholder?: string, hint?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder, hint });
export const fNum = (id: string, label: string, def: string, extra: { min?: number; max?: number; step?: number; suffix?: string; hint?: string } = {}): FieldDef => ({ id, label, kind: "number", default: def, step: "any", ...extra });
export const fSelect = (id: string, label: string, options: Opt[], def?: string): FieldDef => ({ id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })) });
export const fSeg = (id: string, label: string, options: Opt[], def?: string): FieldDef => ({ id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })) });
export const fToggle = (id: string, label: string, def = "false"): FieldDef => ({ id, label, kind: "toggle", default: def });
export const fColor = (id: string, label: string, def: string): FieldDef => ({ id, label, kind: "color", default: def });
export const showIf = (f: FieldDef, when: (v: Values) => boolean): FieldDef => ({ ...f, show: when });

const POSITIONS: Opt[] = [["bc", "Bottom centre"], ["br", "Bottom right"], ["bl", "Bottom left"], ["tc", "Top centre"], ["tr", "Top right"], ["tl", "Top left"]];
const PAPERS: Opt[] = [["a4", "A4"], ["letter", "US Letter"], ["legal", "US Legal"], ["a3", "A3"], ["a5", "A5"], ["tabloid", "Tabloid"]];
const pagesField = (): FieldDef[] => [fSeg("which", "Pages", [["all", "All pages"], ["some", "Selected pages"]]), showIf(fText("pages", "Page numbers", "1-3, 5", "e.g. 1-3, 5, 8-"), (v) => v.which === "some")];
async function pageSet(v: Values, count: number): Promise<Set<number> | undefined> {
  if (v.which !== "some") return undefined;
  const { parseRanges } = await engine();
  return new Set(parseRanges(v.pages ?? "", count).flat());
}

async function one(files: File[]) {
  const { openPdf } = await engine();
  const f = files[0];
  return { file: f, doc: await openPdf(await bytesOf(f), `“${f.name}”`) };
}
const pad = (n: number, d: number) => String(n).padStart(d, "0");

export const FILE_CONFIGS_PDF: Record<string, FileToolConfig> = {
  "pdf.split": {
    accept: ["pdf"], action: "Split PDF", inputLabel: "Choose a PDF",
    fields: [
      fSeg("mode", "Split", [["ranges", "By page ranges"], ["every", "Every N pages"], ["each", "Into single pages"]]),
      showIf(fText("ranges", "Ranges (one file each)", "1-2, 3-", "e.g. 1-3, 4-6, 7-"), (v) => v.mode === "ranges"),
      showIf(fNum("n", "Pages per file", "2", { min: 1, step: 1 }), (v) => v.mode === "every"),
    ],
    run: async (files, v, ctx) => {
      const { parseRanges, everyN, copyPages } = await engine();
      const { file, doc } = await one(files);
      const count = doc.getPageCount();
      const n = Math.max(1, Math.floor(num(v.n) || 1));
      const groups = v.mode === "each" ? everyN(count, 1) : v.mode === "every" ? everyN(count, n) : parseRanges(v.ranges ?? "", count);
      const out: FileOut[] = [];
      for (const [i, g] of groups.entries()) {
        ctx.progress(`Writing file ${i + 1} of ${groups.length}`);
        const label = g.length === 1 ? `page-${g[0] + 1}` : `pages-${g[0] + 1}-${g[g.length - 1] + 1}`;
        out.push(pdf(await copyPages(doc, g), `${base(file)}-${label}.pdf`));
      }
      return { files: out, stats: [{ label: "Pages in the original", value: String(count) }, { label: "Files created", value: String(out.length) }] };
    },
  },
  "pdf.extract-pages": {
    accept: ["pdf"], action: "Extract pages", inputLabel: "Choose a PDF",
    fields: [fText("pages", "Pages to keep (in this order)", "1, 3-5", "e.g. 1, 3-5, 9")],
    run: async (files, v) => {
      const { parseRanges, copyPages } = await engine();
      const { file, doc } = await one(files);
      const idx = parseRanges(v.pages ?? "", doc.getPageCount()).flat();
      return { files: [pdf(await copyPages(doc, idx), `${base(file)}-extract.pdf`)], stats: [{ label: "Pages extracted", value: String(idx.length) }] };
    },
  },
  "pdf.delete-pages": {
    accept: ["pdf"], action: "Delete pages", inputLabel: "Choose a PDF",
    fields: [fText("pages", "Pages to delete", "2, 5-6", "e.g. 2, 5-6")],
    run: async (files, v) => {
      const { parseRanges, copyPages } = await engine();
      const { file, doc } = await one(files);
      const drop = new Set(parseRanges(v.pages ?? "", doc.getPageCount()).flat());
      const keep = doc.getPageIndices().filter((i) => !drop.has(i));
      if (!keep.length) throw new ToolError("That would delete every page");
      return { files: [pdf(await copyPages(doc, keep), `${base(file)}-edited.pdf`)], stats: [{ label: "Pages removed", value: String(drop.size) }, { label: "Pages left", value: String(keep.length) }] };
    },
  },
  "pdf.reorder-pages": {
    accept: ["pdf"], action: "Reorder pages", inputLabel: "Choose a PDF",
    fields: [fText("order", "New page order", "3, 1, 2, 4-", "e.g. 3, 1, 2, 4-", "List the pages in the new order. Pages you leave out are dropped; repeat a number to duplicate a page.")],
    run: async (files, v) => {
      const { parseRanges, copyPages } = await engine();
      const { file, doc } = await one(files);
      const idx = parseRanges(v.order ?? "", doc.getPageCount()).flat();
      return { files: [pdf(await copyPages(doc, idx), `${base(file)}-reordered.pdf`)], stats: [{ label: "Pages in the new file", value: String(idx.length) }] };
    },
  },
  "pdf.reverse": {
    accept: ["pdf"], action: "Reverse pages", inputLabel: "Choose PDFs", perFile: true, multiple: true,
    run: async (files) => {
      const { copyPages } = await engine();
      const { file, doc } = await one(files);
      return { files: [pdf(await copyPages(doc, doc.getPageIndices().reverse()), `${base(file)}-reversed.pdf`)], stats: [{ label: "Pages", value: String(doc.getPageCount()) }] };
    },
  },
  "pdf.rotate": {
    accept: ["pdf"], action: "Rotate PDF", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [fSeg("angle", "Rotate", [["90", "90° right"], ["270", "90° left"], ["180", "180°"]]), ...pagesField()],
    run: async (files, v) => {
      const { rotatePages } = await engine();
      const { file, doc } = await one(files);
      const set = (await pageSet(v, doc.getPageCount())) ?? new Set(doc.getPageIndices());
      return { files: [pdf(await rotatePages(doc, set, Number(v.angle)), `${base(file)}-rotated.pdf`)], stats: [{ label: "Pages rotated", value: String(set.size) }] };
    },
  },
  "pdf.insert-blank-pages": {
    accept: ["pdf"], action: "Insert pages", inputLabel: "Choose a PDF",
    fields: [
      fSeg("where", "Insert", [["each", "After every page"], ["after", "After specific pages"], ["start", "At the start"], ["end", "At the end"]]),
      showIf(fText("pages", "After pages", "1, 4"), (v) => v.where === "after"),
      fNum("count", "Blank pages each time", "1", { min: 1, max: 20, step: 1 }),
    ],
    run: async (files, v) => {
      const { parseRanges, insertBlank } = await engine();
      const { file, doc } = await one(files);
      const n = doc.getPageCount();
      const after = v.where === "each" ? doc.getPageIndices() : v.where === "start" ? [-1] : v.where === "end" ? [n - 1] : parseRanges(v.pages ?? "", n).flat();
      const count = Math.min(20, Math.max(1, Math.floor(num(v.count) || 1)));
      return { files: [pdf(await insertBlank(doc, after, count), `${base(file)}-with-blanks.pdf`)], stats: [{ label: "Blank pages added", value: String(new Set(after).size * count) }] };
    },
  },
  "pdf.alternate-mix": {
    accept: ["pdf"], action: "Combine", inputLabel: "Choose the fronts PDF, then the backs PDF", multiple: true, minFiles: 2, reorder: true,
    fields: [fToggle("reverse", "Backs were scanned in reverse order", "true")],
    hint: "For double-sided paper scanned on a single-sided scanner: scan all fronts, flip the stack, scan all backs. The first file is the fronts.",
    run: async (files, v) => {
      const { openPdf, interleave } = await engine();
      if (files.length !== 2) throw new ToolError("Add exactly two PDFs: fronts first, then backs");
      const [a, b] = await Promise.all(files.map(async (f) => openPdf(await bytesOf(f), `“${f.name}”`)));
      return { files: [pdf(await interleave(a, b, v.reverse === "true"), `${base(files[0])}-combined.pdf`)], stats: [{ label: "Pages", value: String(a.getPageCount() + b.getPageCount()) }] };
    },
  },
  "pdf.n-up": {
    accept: ["pdf"], action: "Create sheets", inputLabel: "Choose a PDF",
    fields: [
      fSelect("layout", "Pages per sheet", [["2", "2 (side by side)"], ["4", "4 (2 × 2)"], ["6", "6 (2 × 3)"], ["9", "9 (3 × 3)"], ["16", "16 (4 × 4)"]]),
      fSelect("paper", "Sheet size", PAPERS),
      fNum("gap", "Gap", "5", { suffix: "mm", min: 0 }),
    ],
    run: async (files, v) => {
      const { nUp, PAPER, MM } = await engine();
      const { file, doc } = await one(files);
      const n = Number(v.layout);
      const [cols, rows] = ({ 2: [2, 1], 4: [2, 2], 6: [2, 3], 9: [3, 3], 16: [4, 4] } as Record<number, [number, number]>)[n] ?? [2, 1];
      let sheet = PAPER[v.paper] ?? PAPER.a4;
      if (n === 2) sheet = [sheet[1], sheet[0]];
      return { files: [pdf(await nUp(doc, cols, rows, sheet, (num(v.gap) || 0) * MM), `${base(file)}-${n}-up.pdf`)], stats: [{ label: "Sheets", value: String(Math.ceil(doc.getPageCount() / n)) }] };
    },
  },
  "pdf.booklet": {
    accept: ["pdf"], action: "Make booklet", inputLabel: "Choose a PDF",
    fields: [fSelect("paper", "Sheet size", PAPERS)],
    hint: "Print the result double-sided, flipping on the short edge, then fold the stack in half and staple the spine.",
    run: async (files, v) => {
      const { nUp, bookletOrder, PAPER } = await engine();
      const { file, doc } = await one(files);
      const [w, h] = PAPER[v.paper] ?? PAPER.a4;
      const order = bookletOrder(doc.getPageCount());
      return { files: [pdf(await nUp(doc, 2, 1, [h, w], 0, order), `${base(file)}-booklet.pdf`)], stats: [{ label: "Printed sides", value: String(order.length / 2) }, { label: "Sheets of paper", value: String(order.length / 4) }] };
    },
  },
  "pdf.crop": {
    accept: ["pdf"], action: "Crop PDF", inputLabel: "Choose a PDF",
    fields: [fNum("l", "Left", "10", { suffix: "mm", min: 0 }), fNum("r", "Right", "10", { suffix: "mm", min: 0 }), fNum("t", "Top", "10", { suffix: "mm", min: 0 }), fNum("b", "Bottom", "10", { suffix: "mm", min: 0 }), ...pagesField()],
    run: async (files, v) => {
      const { cropMargins, MM } = await engine();
      const { file, doc } = await one(files);
      const m = [v.l, v.r, v.t, v.b].map((x) => Math.max(0, num(x) || 0) * MM) as [number, number, number, number];
      return { files: [pdf(await cropMargins(doc, m, await pageSet(v, doc.getPageCount())), `${base(file)}-cropped.pdf`)] };
    },
  },
  "pdf.resize-pages": {
    accept: ["pdf"], action: "Resize pages", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [fSelect("paper", "New page size", PAPERS), fNum("margin", "Margin", "0", { suffix: "mm", min: 0 }), fToggle("keep", "Keep each page's orientation", "true")],
    run: async (files, v) => {
      const { resizePages, PAPER, MM } = await engine();
      const { file, doc } = await one(files);
      return { files: [pdf(await resizePages(doc, PAPER[v.paper] ?? PAPER.a4, (num(v.margin) || 0) * MM, v.keep === "true"), `${base(file)}-${v.paper}.pdf`)] };
    },
  },
  "pdf.add-margins": {
    accept: ["pdf"], action: "Add margins", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [fNum("margin", "Margin on every side", "15", { suffix: "mm", min: 1 })],
    run: async (files, v) => {
      const { resizePages, MM } = await engine();
      const { file, doc } = await one(files);
      return { files: [pdf(await resizePages(doc, null, Math.max(1, num(v.margin) || 15) * MM), `${base(file)}-margins.pdf`)] };
    },
  },
  "pdf.split-in-half": {
    accept: ["pdf"], action: "Split pages", inputLabel: "Choose a scanned PDF",
    fields: [fSeg("dir", "Each page shows", [["lr", "Two pages side by side"], ["tb", "Two pages stacked"]]), fToggle("rtl", "Right page first (right-to-left books)")],
    run: async (files, v) => {
      const { newDoc } = await engine();
      const { file, doc } = await one(files);
      const out = await newDoc();
      for (const i of doc.getPageIndices()) {
        const [p1, p2] = await out.copyPages(doc, [i, i]);
        const box = p1.getCropBox();
        const halves: [number, number, number, number][] = v.dir === "tb"
          ? [[box.x, box.y + box.height / 2, box.width, box.height / 2], [box.x, box.y, box.width, box.height / 2]]
          : [[box.x, box.y, box.width / 2, box.height], [box.x + box.width / 2, box.y, box.width / 2, box.height]];
        if (v.rtl === "true") halves.reverse();
        [p1, p2].forEach((p, k) => { p.setCropBox(...halves[k]); p.setMediaBox(...halves[k]); out.addPage(p); });
      }
      return { files: [pdf(await out.save(), `${base(file)}-split.pdf`)], stats: [{ label: "Pages", value: `${doc.getPageCount()} → ${doc.getPageCount() * 2}` }] };
    },
  },
  "pdf.page-numbers": {
    accept: ["pdf"], action: "Add page numbers", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [
      fSelect("pos", "Position", POSITIONS),
      fSelect("fmt", "Format", [["{n}", "1"], ["Page {n}", "Page 1"], ["Page {n} of {total}", "Page 1 of 9"], ["{n} / {total}", "1 / 9"], ["- {n} -", "- 1 -"]]),
      fNum("start", "First number", "1", { step: 1 }),
      fNum("size", "Font size", "11", { min: 6, max: 48 }),
      fNum("margin", "Distance from edge", "12", { suffix: "mm", min: 2 }),
      fColor("color", "Colour", "#333333"),
      fToggle("skip", "Skip the first page (cover)"),
    ],
    run: async (files, v) => {
      const { stampText, MM } = await engine();
      const { file, doc } = await one(files);
      const bytes = await stampText(doc, { template: v.fmt || "{n}", pos: v.pos as never, size: num(v.size) || 11, marginPt: (num(v.margin) || 12) * MM, color: v.color || "#333333", start: Math.floor(num(v.start) || 1), skipFirst: v.skip === "true" });
      return { files: [pdf(bytes, `${base(file)}-numbered.pdf`)] };
    },
  },
  "pdf.watermark": {
    accept: ["pdf"], action: "Add watermark", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [
      fText("text", "Watermark text", "CONFIDENTIAL"),
      fNum("size", "Font size", "60", { min: 8, max: 200 }),
      fNum("opacity", "Opacity", "20", { suffix: "%", min: 5, max: 100 }),
      fSeg("angle", "Angle", [["45", "Diagonal"], ["0", "Horizontal"], ["-45", "Diagonal (down)"]]),
      fColor("color", "Colour", "#cc0000"),
      ...pagesField(),
    ],
    run: async (files, v) => {
      const { watermark } = await engine();
      const { file, doc } = await one(files);
      if (!(v.text ?? "").trim()) throw new ToolError("Type the watermark text");
      const bytes = await watermark(doc, { text: v.text, size: num(v.size) || 60, opacity: (num(v.opacity) || 20) / 100, angle: Number(v.angle), color: v.color || "#cc0000", indices: await pageSet(v, doc.getPageCount()) });
      return { files: [pdf(bytes, `${base(file)}-watermarked.pdf`)] };
    },
  },
  "pdf.header-footer": {
    accept: ["pdf"], action: "Add header & footer", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [
      fText("header", "Header text", "Company name · Report 2026"),
      fSelect("hpos", "Header position", POSITIONS.filter(([p]) => p.startsWith("t")), "tc"),
      fText("footer", "Footer text", "Page {n} of {total}", "{n} = page, {total} = page count"),
      fSelect("fpos", "Footer position", POSITIONS.filter(([p]) => p.startsWith("b")), "bc"),
      fNum("size", "Font size", "10", { min: 6, max: 36 }),
      fNum("margin", "Distance from edge", "10", { suffix: "mm", min: 2 }),
      fColor("color", "Colour", "#444444"),
    ],
    run: async (files, v) => {
      const { stampText, openPdf, MM } = await engine();
      const { file, doc } = await one(files);
      const common = { size: num(v.size) || 10, marginPt: (num(v.margin) || 10) * MM, color: v.color || "#444444" };
      let bytes = await doc.save();
      if ((v.header ?? "").trim()) bytes = await stampText(await openPdf(bytes), { ...common, template: v.header, pos: v.hpos as never });
      if ((v.footer ?? "").trim()) bytes = await stampText(await openPdf(bytes), { ...common, template: v.footer, pos: v.fpos as never });
      return { files: [pdf(bytes, `${base(file)}-header-footer.pdf`)] };
    },
  },
  "pdf.bates-numbering": {
    accept: ["pdf"], action: "Add Bates numbers", inputLabel: "Choose PDFs (numbering continues across files)", multiple: true, reorder: true,
    fields: [fText("prefix", "Prefix", "ABC"), fNum("start", "Start at", "1", { min: 0, step: 1 }), fNum("digits", "Digits", "6", { min: 1, max: 12, step: 1 }), fSelect("pos", "Position", POSITIONS, "br"), fNum("size", "Font size", "9", { min: 6, max: 24 })],
    run: async (files, v, ctx) => {
      const { stampText, openPdf, MM } = await engine();
      const first = Math.floor(num(v.start) || 1), digits = Math.floor(num(v.digits) || 6), prefix = v.prefix ?? "";
      let next = first;
      const out: FileOut[] = [];
      for (const f of files) {
        ctx.progress(`Numbering ${f.name}`);
        const doc = await openPdf(await bytesOf(f), `“${f.name}”`);
        const count = doc.getPageCount();
        out.push(pdf(await stampText(doc, { template: "{bates}", batesPrefix: prefix, batesDigits: digits, start: next, pos: v.pos as never, size: num(v.size) || 9, marginPt: 8 * MM, color: "#000000" }), `${base(f)}-bates.pdf`));
        next += count;
      }
      return { files: out, stats: [{ label: "Range", value: `${prefix}${pad(first, digits)} – ${prefix}${pad(next - 1, digits)}` }, { label: "Pages numbered", value: String(next - first) }] };
    },
  },
  "pdf.add-image": {
    accept: ["pdf", "png", "jpg", "jpeg"], action: "Add image", inputLabel: "Choose a PDF and an image (PNG or JPG)", multiple: true, minFiles: 2,
    fields: [fSelect("pos", "Position", [["c", "Centre"], ...POSITIONS]), fNum("width", "Image width", "40", { suffix: "mm", min: 5 }), fNum("margin", "Distance from edge", "10", { suffix: "mm", min: 0 }), fNum("opacity", "Opacity", "100", { suffix: "%", min: 5, max: 100 }), ...pagesField()],
    hint: "Good for logos, stamps and scanned signatures. A PNG with a transparent background looks best.",
    run: async (files, v) => {
      const { stampImage, openPdf, MM } = await engine();
      const pdfFile = files.find((f) => /\.pdf$/i.test(f.name));
      const img = files.find((f) => /\.(png|jpe?g)$/i.test(f.name));
      if (!pdfFile || !img) throw new ToolError("Add one PDF and one PNG or JPG image");
      const doc = await openPdf(await bytesOf(pdfFile), `“${pdfFile.name}”`);
      const bytes = await stampImage(doc, await bytesOf(img), /\.png$/i.test(img.name), { pos: v.pos as never, widthPt: (num(v.width) || 40) * MM, marginPt: (num(v.margin) || 0) * MM, opacity: (num(v.opacity) || 100) / 100, indices: await pageSet(v, doc.getPageCount()) });
      return { files: [pdf(bytes, `${base(pdfFile)}-stamped.pdf`)] };
    },
  },
  "pdf.flatten": {
    accept: ["pdf"], action: "Flatten PDF", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    run: async (files) => {
      const { flattenForm } = await engine();
      const { file, doc } = await one(files);
      const r = await flattenForm(doc);
      return { files: [pdf(r.bytes, `${base(file)}-flat.pdf`)], note: r.count ? `${r.count} form field(s) were turned into fixed page content.` : "This PDF had no form fields; it was saved unchanged." };
    },
  },
  "pdf.edit-metadata": {
    accept: ["pdf"], action: "Save metadata", inputLabel: "Choose a PDF",
    fields: [fText("title", "Title", "", "leave blank to keep"), fText("author", "Author", "", "leave blank to keep"), fText("subject", "Subject", "", "leave blank to keep"), fText("keywords", "Keywords", "", "comma, separated"), fToggle("clear", "Clear the fields I leave blank")],
    run: async (files, v) => {
      const { readMeta, writeMeta } = await engine();
      const { file, doc } = await one(files);
      const old = readMeta(doc);
      const pick = (k: "title" | "author" | "subject" | "keywords") => (v[k] ?? "").trim() || (v.clear === "true" ? "" : (old[k] ?? ""));
      const next = { title: pick("title"), author: pick("author"), subject: pick("subject"), keywords: pick("keywords"), creator: old.creator, producer: old.producer };
      return {
        files: [pdf(await writeMeta(doc, next), `${base(file)}.pdf`)],
        stats: (["title", "author", "subject", "keywords"] as const).map((k) => ({ label: k[0].toUpperCase() + k.slice(1), value: `${old[k] || "—"} → ${next[k] || "—"}` })),
      };
    },
  },
  "pdf.remove-hidden-data": {
    accept: ["pdf"], action: "Clean PDF", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [fToggle("meta", "Metadata (author, software, dates)", "true"), fToggle("js", "JavaScript and auto-run actions", "true"), fToggle("att", "Embedded attachments", "true"), fToggle("ann", "Comments, annotations and links")],
    run: async (files, v) => {
      const { stripHidden } = await engine();
      const { file, doc } = await one(files);
      const r = await stripHidden(doc, { metadata: v.meta === "true", javascript: v.js === "true", attachments: v.att === "true", annotations: v.ann === "true" });
      return { files: [pdf(r.bytes, `${base(file)}-clean.pdf`)], note: r.removed.length ? `Removed: ${r.removed.join("; ")}.` : "Nothing of the selected kinds was found." };
    },
  },
  "pdf.images-to-pdf": {
    accept: ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif"], action: "Create PDF", inputLabel: "Choose images", multiple: true, reorder: true, maxSizeMB: 50,
    fields: [fSelect("size", "Page size", [["a4", "A4"], ["letter", "US Letter"], ["fit", "Same as each image"], ["legal", "US Legal"], ["a5", "A5"]]), fSeg("orient", "Orientation", [["auto", "Automatic"], ["portrait", "Portrait"], ["landscape", "Landscape"]]), fNum("margin", "Margin", "10", { suffix: "mm", min: 0 })],
    run: async (files, v, ctx) => {
      const { imagesToPdf, MM } = await engine();
      const images: { bytes: Uint8Array; png: boolean }[] = [];
      for (const [i, f] of files.entries()) {
        ctx.progress(`Reading image ${i + 1} of ${files.length}`);
        if (/\.jpe?g$/i.test(f.name)) images.push({ bytes: await bytesOf(f), png: false });
        else if (/\.png$/i.test(f.name)) images.push({ bytes: await bytesOf(f), png: true });
        else {
          const bmp = await createImageBitmap(f);
          const c = new OffscreenCanvas(bmp.width, bmp.height);
          c.getContext("2d")!.drawImage(bmp, 0, 0);
          bmp.close();
          images.push({ bytes: new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer()), png: true });
        }
      }
      const bytes = await imagesToPdf(images, { size: v.size as never, orientation: v.orient as never, marginPt: (num(v.margin) || 0) * MM });
      return { files: [pdf(bytes, `${files.length === 1 ? base(files[0]) : "images"}.pdf`)], stats: [{ label: "Pages", value: String(images.length) }] };
    },
  },
  "pdf.info": {
    accept: ["pdf"], action: "Inspect PDF", inputLabel: "Choose a PDF",
    run: async (files) => {
      const { readMeta, formFieldList, pageSizeLabel } = await engine();
      const { file, doc } = await one(files);
      const head = new TextDecoder().decode((await bytesOf(file)).subarray(0, 16)).match(/%PDF-(\d\.\d)/)?.[1] ?? "unknown";
      const pages = doc.getPages();
      const sizes = new Map<string, number>();
      pages.forEach((p) => { const s = pageSizeLabel(p.getWidth(), p.getHeight()); sizes.set(s, (sizes.get(s) ?? 0) + 1); });
      const meta = readMeta(doc);
      const fields = formFieldList(doc);
      const lines = [
        `File: ${file.name}`, `Size: ${file.size.toLocaleString()} bytes`, `PDF version: ${head}`, `Pages: ${pages.length}`,
        ...[...sizes].map(([s, n]) => `  ${n} × ${s}`),
        "", "Metadata:", ...Object.entries(meta).map(([k, val]) => `  ${k}: ${val || "—"}`),
        `  created: ${doc.getCreationDate()?.toISOString() ?? "—"}`, `  modified: ${doc.getModificationDate()?.toISOString() ?? "—"}`,
        "", `Form fields: ${fields.length}`, ...fields.slice(0, 200).map((f) => `  ${f.name} (${f.type})`),
        "", "Pages:", ...pages.map((p, i) => `  ${i + 1}: ${pageSizeLabel(p.getWidth(), p.getHeight())}${p.getRotation().angle ? `, rotated ${p.getRotation().angle}°` : ""}`),
      ];
      return {
        stats: [{ label: "Pages", value: String(pages.length) }, { label: "PDF version", value: head }, { label: "Page size", value: [...sizes.keys()].slice(0, 2).join(", ") }, { label: "Title", value: meta.title || "—" }, { label: "Author", value: meta.author || "—" }, { label: "Form fields", value: String(fields.length) }],
        text: lines.join("\n"), textName: `${base(file)}-info.txt`,
      };
    },
  },
};
