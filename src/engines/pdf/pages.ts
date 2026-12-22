/**
 * Page-level PDF operations with pdf-lib: split, extract, delete, reorder, rotate, insert, N-up, booklet, crop, resize,
 * stamp text (page numbers, watermark, header/footer, Bates), metadata, flatten and images to PDF.
 * Everything runs in the browser; inputs are never uploaded.
 */
import { degrees, EncryptedPDFError, PageSizes, PDFDict, PDFDocument, PDFName, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { ToolError } from "../types";
import { looksLikePdf } from "./merge";

/** pdf-lib refuses to embed a page with nothing drawn on it, so an empty page gets an empty drawing. */
function drawable(page: PDFPage): PDFPage {
  if (!page.node.Contents()) page.node.set(PDFName.of("Contents"), page.doc.context.register(page.doc.context.stream("")));
  return page;
}

export const PAPER: Record<string, [number, number]> = {
  a4: PageSizes.A4, a3: PageSizes.A3, a5: PageSizes.A5, letter: PageSizes.Letter, legal: PageSizes.Legal, tabloid: PageSizes.Tabloid,
};
export const MM = 72 / 25.4;

export async function openPdf(bytes: Uint8Array, name = "This file"): Promise<PDFDocument> {
  if (!looksLikePdf(bytes)) throw new ToolError(`${name} is not a PDF file`);
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    if (e instanceof EncryptedPDFError) throw new ToolError(`${name} is password-protected`, "Remove the password first, then try again.");
    throw new ToolError(`${name} could not be read`, "The file may be damaged. Try opening and re-saving it in a PDF reader.");
  }
}

export async function newDoc() {
  const d = await PDFDocument.create();
  d.setProducer("DailyUse");
  d.setCreator("DailyUse PDF tools");
  return d;
}

/**
 * Parses page ranges such as "1-3, 5, 8-" (1-based, "-" ends open, "last" or "end" means the final page).
 * Returns groups of 0-based indices, one per comma-separated part. "5-2" counts down.
 */
export function parseRanges(spec: string, pageCount: number): number[][] {
  const groups: number[][] = [];
  const norm = spec.toLowerCase().replace(/\b(last|end)\b/g, String(pageCount)).replace(/\s+/g, "");
  if (!norm) throw new ToolError("Enter the pages, for example 1-3, 5, 8-");
  for (const part of norm.split(/[,;]/).filter(Boolean)) {
    const m = part.match(/^(\d*)(?:-(\d*))?$/);
    if (!m || (m[1] === "" && m[2] === undefined)) throw new ToolError(`“${part}” isn't a page or range`, "Use numbers like 3, 1-4 or 7- (to the end).");
    const a = m[1] === "" ? 1 : Number(m[1]);
    // An end past the last page is read as "to the end"; a start past it is an error.
    const b = m[2] === undefined ? a : m[2] === "" ? pageCount : Math.min(Number(m[2]), pageCount);
    if (a < 1 || b < 1 || a > pageCount) throw new ToolError(`Page ${a} doesn't exist`, `This PDF has ${pageCount} page${pageCount === 1 ? "" : "s"}.`);
    const g: number[] = [];
    if (a <= b) for (let i = a; i <= b; i++) g.push(i - 1);
    else for (let i = a; i >= b; i--) g.push(i - 1);
    groups.push(g);
  }
  return groups;
}

export async function copyPages(src: PDFDocument, indices: number[]): Promise<Uint8Array> {
  const out = await newDoc();
  const pages = await out.copyPages(src, indices);
  pages.forEach((p) => out.addPage(p));
  return out.save();
}

export function everyN(pageCount: number, n: number): number[][] {
  const g: number[][] = [];
  for (let i = 0; i < pageCount; i += n) g.push(Array.from({ length: Math.min(n, pageCount - i) }, (_, k) => i + k));
  return g;
}

export async function rotatePages(src: PDFDocument, indices: Set<number>, angle: number) {
  src.getPages().forEach((p, i) => {
    if (indices.has(i)) p.setRotation(degrees((((p.getRotation().angle + angle) % 360) + 360) % 360));
  });
  return src.save();
}

/** Insert blank pages (same size as the page before) after the given 0-based positions; -1 inserts at the start. */
export async function insertBlank(src: PDFDocument, after: number[], count = 1) {
  const sorted = [...new Set(after)].sort((a, b) => b - a);
  for (const pos of sorted) {
    const ref = src.getPage(Math.max(0, Math.min(pos, src.getPageCount() - 1)));
    const { width, height } = ref.getSize();
    for (let k = 0; k < count; k++) src.insertPage(pos + 1, [width, height]);
  }
  return src.save();
}

/** Interleave two scans: fronts A1, A2… and backs B (optionally reversed, as a flipped stack gives). */
export async function interleave(a: PDFDocument, b: PDFDocument, reverseB: boolean) {
  const out = await newDoc();
  const pa = await out.copyPages(a, a.getPageIndices());
  const pb = await out.copyPages(b, b.getPageIndices());
  if (reverseB) pb.reverse();
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if (pa[i]) out.addPage(pa[i]);
    if (pb[i]) out.addPage(pb[i]);
  }
  return out.save();
}

/** Places pages in a grid on each output sheet. `order` may contain null for an empty slot. */
export async function nUp(src: PDFDocument, cols: number, rows: number, sheet: [number, number], gapPt = 0, order: (number | null)[] | null = null) {
  const out = await newDoc();
  const slots = order ?? src.getPageIndices();
  const real = [...new Set(slots.filter((i): i is number => i !== null))];
  const embedded = new Map((await out.embedPages(real.map((i) => drawable(src.getPage(i))))).map((e, k) => [real[k], e]));
  const per = cols * rows;
  const [W, H] = sheet;
  const cw = (W - gapPt * (cols + 1)) / cols, ch = (H - gapPt * (rows + 1)) / rows;
  for (let s = 0; s < slots.length; s += per) {
    const page = out.addPage([W, H]);
    for (let k = 0; k < per && s + k < slots.length; k++) {
      const idx = slots[s + k];
      if (idx === null) continue;
      const e = embedded.get(idx)!;
      const scale = Math.min(cw / e.width, ch / e.height);
      const w = e.width * scale, h = e.height * scale;
      const c = k % cols, r = Math.floor(k / cols);
      const x = gapPt + c * (cw + gapPt) + (cw - w) / 2;
      const y = H - (gapPt + (r + 1) * ch + r * gapPt) + (ch - h) / 2;
      page.drawPage(e, { x, y, width: w, height: h });
    }
  }
  return out.save();
}

/** Saddle-stitch booklet order for 2-up sheets printed double-sided (pads with blanks to a multiple of 4). */
export function bookletOrder(n: number): (number | null)[] {
  const total = Math.ceil(n / 4) * 4;
  const order: number[] = [];
  for (let i = 0; i < total / 2; i += 2) order.push(total - 1 - i, i, i + 1, total - 2 - i);
  return order.map((p) => (p < n ? p : null));
}

/** Crop pages by margins in points (left, right, top, bottom). */
export async function cropMargins(src: PDFDocument, m: [number, number, number, number], indices?: Set<number>) {
  src.getPages().forEach((p, i) => {
    if (indices && !indices.has(i)) return;
    const box = p.getCropBox();
    const w = box.width - m[0] - m[1], h = box.height - m[2] - m[3];
    if (w <= 10 || h <= 10) throw new ToolError("The margins are larger than the page");
    p.setCropBox(box.x + m[0], box.y + m[3], w, h);
    p.setMediaBox(box.x + m[0], box.y + m[3], w, h);
  });
  return src.save();
}

/** Scale every page onto a target paper size (fit, centred), with an optional margin. Null target just adds margins. */
export async function resizePages(src: PDFDocument, target: [number, number] | null, marginPt: number, keepOrientation = true) {
  const out = await newDoc();
  const embedded = await out.embedPages(src.getPages().map(drawable));
  for (const e of embedded) {
    let [W, H] = target ?? [e.width + 2 * marginPt, e.height + 2 * marginPt];
    if (target && keepOrientation && e.width > e.height !== W > H) [W, H] = [H, W];
    const scale = Math.min((W - 2 * marginPt) / e.width, (H - 2 * marginPt) / e.height);
    const page = out.addPage([W, H]);
    page.drawPage(e, { x: (W - e.width * scale) / 2, y: (H - e.height * scale) / 2, width: e.width * scale, height: e.height * scale });
  }
  return out.save();
}

export type Position = "tl" | "tc" | "tr" | "bl" | "bc" | "br";
export function hexToRgb(hex: string) {
  const m = hex.replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  return m ? rgb(parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255) : rgb(0, 0, 0);
}
/** pdf-lib's standard fonts cover Western European text only; replace anything else so drawing never throws. */
export function winAnsiSafe(text: string, font: PDFFont) {
  return [...text].map((ch) => { try { font.encodeText(ch); return ch; } catch { return "?"; } }).join("");
}

function placeText(page: PDFPage, text: string, font: PDFFont, size: number, pos: Position, marginPt: number) {
  const { width, height } = page.getSize();
  const { x: ox, y: oy } = page.getCropBox();
  const w = font.widthOfTextAtSize(text, size);
  const x = pos.endsWith("l") ? marginPt : pos.endsWith("c") ? (width - w) / 2 : width - marginPt - w;
  const y = pos.startsWith("t") ? height - marginPt - size : marginPt;
  return { x: ox + x, y: oy + y };
}

/** Stamps text on pages: {n} page number, {total} page count, {bates} Bates number. */
export async function stampText(
  src: PDFDocument,
  o: { template: string; pos: Position; size: number; marginPt: number; color: string; start?: number; indices?: Set<number>; bold?: boolean; batesPrefix?: string; batesDigits?: number; skipFirst?: boolean },
) {
  const font = await src.embedFont(o.bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica);
  const pages = src.getPages();
  const total = pages.length;
  let counter = o.start ?? 1;
  pages.forEach((p, i) => {
    if (o.indices && !o.indices.has(i)) return;
    if (o.skipFirst && i === 0) return;
    const n = counter++;
    const bates = `${o.batesPrefix ?? ""}${String(n).padStart(o.batesDigits ?? 6, "0")}`;
    const text = winAnsiSafe(o.template.replaceAll("{n}", String(n)).replaceAll("{total}", String(total)).replaceAll("{bates}", bates), font);
    const { x, y } = placeText(p, text, font, o.size, o.pos, o.marginPt);
    p.drawText(text, { x, y, size: o.size, font, color: hexToRgb(o.color) });
  });
  return src.save();
}

/** Text watermark across the middle of each page. */
export async function watermark(src: PDFDocument, o: { text: string; size: number; opacity: number; angle: number; color: string; indices?: Set<number> }) {
  const font = await src.embedFont(StandardFonts.HelveticaBold);
  const text = winAnsiSafe(o.text, font);
  src.getPages().forEach((p, i) => {
    if (o.indices && !o.indices.has(i)) return;
    const { width, height } = p.getSize();
    const { x: ox, y: oy } = p.getCropBox();
    const w = font.widthOfTextAtSize(text, o.size);
    const rad = (o.angle * Math.PI) / 180;
    const x = ox + width / 2 - (Math.cos(rad) * w) / 2 + (Math.sin(rad) * o.size) / 3;
    const y = oy + height / 2 - (Math.sin(rad) * w) / 2 - (Math.cos(rad) * o.size) / 3;
    p.drawText(text, { x, y, size: o.size, font, color: hexToRgb(o.color), opacity: o.opacity, rotate: degrees(o.angle) });
  });
  return src.save();
}

/** Places an image (logo, stamp, signature) on pages. */
export async function stampImage(src: PDFDocument, img: Uint8Array, isPng: boolean, o: { pos: Position | "c"; widthPt: number; marginPt: number; opacity: number; indices?: Set<number> }) {
  const image = isPng ? await src.embedPng(img) : await src.embedJpg(img);
  const h = (image.height / image.width) * o.widthPt;
  src.getPages().forEach((p, i) => {
    if (o.indices && !o.indices.has(i)) return;
    const { width, height } = p.getSize();
    const { x: ox, y: oy } = p.getCropBox();
    const x = o.pos === "c" || o.pos.endsWith("c") ? (width - o.widthPt) / 2 : o.pos.endsWith("l") ? o.marginPt : width - o.marginPt - o.widthPt;
    const y = o.pos === "c" ? (height - h) / 2 : o.pos.startsWith("t") ? height - o.marginPt - h : o.marginPt;
    p.drawImage(image, { x: ox + x, y: oy + y, width: o.widthPt, height: h, opacity: o.opacity });
  });
  return src.save();
}

export interface PdfMeta { title?: string; author?: string; subject?: string; keywords?: string; creator?: string; producer?: string }
export function readMeta(d: PDFDocument): PdfMeta {
  return { title: d.getTitle(), author: d.getAuthor(), subject: d.getSubject(), keywords: d.getKeywords(), creator: d.getCreator(), producer: d.getProducer() };
}
export async function writeMeta(d: PDFDocument, m: PdfMeta) {
  d.setTitle(m.title ?? "");
  d.setAuthor(m.author ?? "");
  d.setSubject(m.subject ?? "");
  d.setKeywords(m.keywords ? m.keywords.split(/\s*,\s*/).filter(Boolean) : []);
  d.setCreator(m.creator ?? "");
  d.setProducer(m.producer ?? "");
  return d.save({ useObjectStreams: true });
}

/** Removes document info, XMP metadata, JavaScript, attachments and/or annotations. */
export async function stripHidden(d: PDFDocument, o: { metadata: boolean; javascript: boolean; attachments: boolean; annotations: boolean }) {
  const removed: string[] = [];
  const catalog = d.catalog;
  const key = (k: string) => PDFName.of(k);
  if (o.metadata) {
    const info = d.context.trailerInfo.Info;
    if (info) {
      d.context.delete(info as never);
      d.context.trailerInfo.Info = undefined;
    }
    removed.push("document info (title, author, dates, software)");
    if (catalog.has(key("Metadata"))) {
      catalog.delete(key("Metadata"));
      removed.push("XMP metadata");
    }
  }
  const names = catalog.lookupMaybe(key("Names"), PDFDict);
  if (names && o.javascript && names.has(key("JavaScript"))) { names.delete(key("JavaScript")); removed.push("document JavaScript"); }
  if (names && o.attachments && names.has(key("EmbeddedFiles"))) { names.delete(key("EmbeddedFiles")); removed.push("embedded attachments"); }
  if (o.javascript && catalog.has(key("OpenAction"))) { catalog.delete(key("OpenAction")); removed.push("open action"); }
  if (o.annotations) {
    let n = 0;
    for (const p of d.getPages()) if (p.node.has(key("Annots"))) { p.node.delete(key("Annots")); n++; }
    if (n) removed.push(`annotations and links on ${n} page(s)`);
  }
  return { bytes: await d.save({ useObjectStreams: true, updateFieldAppearances: false }), removed };
}

/** Flattens fillable form fields into plain page content. */
export async function flattenForm(d: PDFDocument) {
  const form = d.getForm();
  const count = form.getFields().length;
  if (count) form.flatten();
  return { bytes: await d.save(), count };
}

export function formFieldList(d: PDFDocument) {
  try {
    return d.getForm().getFields().map((f) => ({ name: f.getName(), type: f.constructor.name.replace(/^PDF/, "") }));
  } catch {
    return [];
  }
}

/** Builds a PDF from JPG/PNG images (other formats should be converted to PNG first). */
export async function imagesToPdf(
  images: { bytes: Uint8Array; png: boolean }[],
  o: { size: "fit" | keyof typeof PAPER; orientation: "auto" | "portrait" | "landscape"; marginPt: number },
) {
  const out = await newDoc();
  for (const im of images) {
    const img = im.png ? await out.embedPng(im.bytes) : await out.embedJpg(im.bytes);
    let W: number, H: number;
    if (o.size === "fit") [W, H] = [img.width * 0.75 + 2 * o.marginPt, img.height * 0.75 + 2 * o.marginPt];
    else {
      [W, H] = PAPER[o.size];
      const landscape = o.orientation === "landscape" || (o.orientation === "auto" && img.width > img.height);
      if (landscape) [W, H] = [H, W];
    }
    const scale = Math.min((W - 2 * o.marginPt) / img.width, (H - 2 * o.marginPt) / img.height);
    const page = out.addPage([W, H]);
    page.drawImage(img, { x: (W - img.width * scale) / 2, y: (H - img.height * scale) / 2, width: img.width * scale, height: img.height * scale });
  }
  return out.save();
}

export function pageSizeLabel(w: number, h: number) {
  for (const [name, [a, b]] of Object.entries(PAPER)) {
    if ((Math.abs(w - a) < 3 && Math.abs(h - b) < 3) || (Math.abs(w - b) < 3 && Math.abs(h - a) < 3)) return `${name.toUpperCase()} ${w > h ? "landscape" : "portrait"}`;
  }
  return `${Math.round(w / MM)} × ${Math.round(h / MM)} mm`;
}
