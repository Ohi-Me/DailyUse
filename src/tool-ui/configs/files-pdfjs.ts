/**
 * PDF tools that need to render or read page content: pdf.js (src/engines/pdf/render.ts) for pixels and text,
 * pdf-lib for writing new PDFs. Both load only when a tool runs.
 */
import { ToolError } from "@/engines/types";
import { baseName } from "@/lib/files";
import { num, type FieldDef, type Values } from "../parts/fields";
import type { FileOut, FileToolConfig, RunContext } from "../templates/file-types";
import { bytesOf, fNum, fSelect, fSeg, fText, fToggle, pdfOut, showIf } from "./files-pdf";

const render = () => import("@/engines/pdf/render");
const pages = () => import("@/engines/pdf/pages");
const pixels = () => import("@/engines/image/pixels");
const text = () => import("@/engines/pdf/text");
const base = (f: File) => baseName(f.name);

const pageFields = (): FieldDef[] => [
  fSeg("which", "Pages", [["all", "All pages"], ["some", "Selected pages"]]),
  showIf(fText("pages", "Page numbers", "1-3", "e.g. 1-3, 5, 8-"), (v) => v.which === "some"),
];
async function pageNumbers(v: Values, count: number): Promise<number[]> {
  if (v.which !== "some") return Array.from({ length: count }, (_, i) => i + 1);
  const { parseRanges } = await pages();
  return parseRanges(v.pages ?? "", count).flat().map((i) => i + 1);
}
async function closePdf(doc: Parameters<Awaited<ReturnType<typeof render>>["closePdf"]>[0]) {
  const m = await render();
  await m.closePdf(doc);
}
async function open(f: File) {
  const { loadPdf } = await render();
  return loadPdf(f, `“${f.name}”`);
}

const FORMATS: [string, string][] = [["image/jpeg", "JPG"], ["image/png", "PNG"], ["image/webp", "WebP"]];
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const DPI: [string, string][] = [["150", "150 DPI (screen)"], ["300", "300 DPI (print)"], ["96", "96 DPI (small)"], ["600", "600 DPI (sharp, large)"]];

/**
 * Renders the chosen pages, lets `edit` change the pixels, and writes them into a new PDF whose pages keep the
 * original page sizes. Used by compress, grayscale, dark mode and scan effect.
 */
async function rasterise(file: File, v: Values, ctx: RunContext, o: { dpi: number; quality: number; edit?: (d: Uint8ClampedArray, n: number) => void; rotateJitter?: number }) {
  const { eachPage, renderPage, canvasBlob } = await render();
  const { newDoc } = await pages();
  const doc = await open(file);
  const numbers = await pageNumbers(v, doc.numPages);
  const out = await newDoc();
  await eachPage(doc, numbers, ctx.signal, ctx.progress, async (page, n) => {
    const vp = page.getViewport({ scale: 1 });
    let canvas = await renderPage(page, o.dpi);
    if (o.edit) {
      const c2d = canvas.getContext("2d")!;
      const img = c2d.getImageData(0, 0, canvas.width, canvas.height);
      o.edit(img.data, n);
      c2d.putImageData(img, 0, 0);
    }
    if (o.rotateJitter) {
      const turned = document.createElement("canvas");
      turned.width = canvas.width;
      turned.height = canvas.height;
      const t = turned.getContext("2d")!;
      t.fillStyle = "#fff";
      t.fillRect(0, 0, turned.width, turned.height);
      t.translate(turned.width / 2, turned.height / 2);
      t.rotate(((((n * 7919) % 100) / 100 - 0.5) * o.rotateJitter * Math.PI) / 180);
      t.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
      canvas = turned;
    }
    const jpg = await out.embedJpg(new Uint8Array(await (await canvasBlob(canvas, "image/jpeg", o.quality)).arrayBuffer()));
    out.addPage([vp.width, vp.height]).drawImage(jpg, { x: 0, y: 0, width: vp.width, height: vp.height });
  });
  await closePdf(doc);
  return { bytes: await out.save(), pages: numbers.length };
}

const sizeStat = (before: number, after: number) => ({
  label: "Size",
  value: `${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB (${after <= before ? "−" : "+"}${Math.abs(Math.round((1 - after / before) * 100))}%)`,
});

export const FILE_CONFIGS_PDFJS: Record<string, FileToolConfig> = {
  "pdf.to-images": {
    accept: ["pdf"], action: "Convert to images", inputLabel: "Choose a PDF",
    fields: [fSeg("format", "Format", FORMATS), fSelect("dpi", "Resolution", DPI), showIf(fNum("quality", "Quality", "90", { suffix: "%", min: 10, max: 100 }), (v) => v.format !== "image/png"), ...pageFields()],
    run: async (files, v, ctx) => {
      const { eachPage, renderPage, canvasBlob } = await render();
      const file = files[0];
      const doc = await open(file);
      const numbers = await pageNumbers(v, doc.numPages);
      const type = v.format || "image/jpeg";
      const q = Math.min(100, Math.max(10, num(v.quality) || 90)) / 100;
      const pad = String(doc.numPages).length;
      const out = await eachPage(doc, numbers, ctx.signal, ctx.progress, async (page, n): Promise<FileOut> => ({
        name: `${base(file)}-page-${String(n).padStart(pad, "0")}.${EXT[type]}`,
        blob: await canvasBlob(await renderPage(page, num(v.dpi) || 150), type, q),
      }));
      const total = doc.numPages;
      await closePdf(doc);
      return { files: out, stats: [{ label: "Pages converted", value: `${out.length} of ${total}` }] };
    },
  },
  "pdf.to-long-image": {
    accept: ["pdf"], action: "Make long image", inputLabel: "Choose a PDF",
    fields: [fSeg("format", "Format", [["image/png", "PNG"], ["image/jpeg", "JPG"]]), fNum("width", "Image width", "1200", { suffix: "px", min: 200, max: 4000, step: 1 }), fNum("gap", "Gap between pages", "16", { suffix: "px", min: 0, max: 200, step: 1 }), ...pageFields()],
    hint: "Handy for sharing a short PDF in chat apps that only accept images.",
    run: async (files, v, ctx) => {
      const { eachPage, renderPage, canvasBlob } = await render();
      const file = files[0];
      const doc = await open(file);
      const numbers = await pageNumbers(v, doc.numPages);
      const width = Math.min(4000, Math.max(200, Math.floor(num(v.width) || 1200)));
      const gap = Math.max(0, Math.floor(num(v.gap) || 0));
      const shots = await eachPage(doc, numbers, ctx.signal, ctx.progress, async (page) => {
        const vp = page.getViewport({ scale: 1 });
        return renderPage(page, (width / vp.width) * 72);
      });
      await closePdf(doc);
      const height = shots.reduce((h, c) => h + Math.round((c.height * width) / c.width), 0) + gap * (shots.length - 1);
      if (width * height > 120_000_000) throw new ToolError("That image would be too tall", "Choose fewer pages or a smaller width.");
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const g = out.getContext("2d")!;
      g.fillStyle = "#e5e7eb";
      g.fillRect(0, 0, width, height);
      let y = 0;
      for (const c of shots) {
        const h = Math.round((c.height * width) / c.width);
        g.drawImage(c, 0, y, width, h);
        y += h + gap;
      }
      const type = v.format || "image/png";
      return { files: [{ name: `${base(file)}-long.${EXT[type]}`, blob: await canvasBlob(out, type, 0.9) }], stats: [{ label: "Image size", value: `${width} × ${height} px` }] };
    },
  },
  "pdf.to-text": {
    accept: ["pdf"], action: "Extract text", inputLabel: "Choose a PDF",
    fields: [fToggle("markers", "Mark where each page starts", "true"), ...pageFields()],
    hint: "Works on PDFs with real text. Scanned pages are pictures of text and come out empty.",
    run: async (files, v, ctx) => {
      const { eachPage, pageLines } = await render();
      const { joinPages, textStats } = await text();
      const file = files[0];
      const doc = await open(file);
      const numbers = await pageNumbers(v, doc.numPages);
      const all = await eachPage(doc, numbers, ctx.signal, ctx.progress, (page) => pageLines(page));
      await closePdf(doc);
      const out = joinPages(all, v.markers === "true");
      const s = textStats(joinPages(all, false));
      return {
        text: out, textName: `${base(file)}.txt`,
        stats: [{ label: "Pages", value: String(numbers.length) }, { label: "Words", value: s.words.toLocaleString() }, { label: "Characters", value: s.characters.toLocaleString() }],
        note: s.words === 0 ? "No text was found. If this is a scan, the pages are images; text recognition (OCR) isn't available yet." : undefined,
      };
    },
  },
  "pdf.word-count": {
    accept: ["pdf"], action: "Count words", inputLabel: "Choose PDFs", multiple: true,
    run: async (files, _v, ctx) => {
      const { eachPage, pageLines } = await render();
      const { textStats } = await text();
      const rows: string[] = [];
      let total = 0, chars = 0, pagesN = 0;
      for (const f of files) {
        const doc = await open(f);
        const n = doc.numPages;
        const all = await eachPage(doc, Array.from({ length: n }, (_, i) => i + 1), ctx.signal, ctx.progress, (page) => pageLines(page));
        const s = textStats(all.map((l) => l.join("\n")).join("\n"));
        rows.push(`${f.name}: ${s.words.toLocaleString()} words, ${s.characters.toLocaleString()} characters, ${n} pages`);
        total += s.words; chars += s.characters; pagesN += n;
        await closePdf(doc);
      }
      return {
        stats: [{ label: "Words", value: total.toLocaleString() }, { label: "Characters", value: chars.toLocaleString() }, { label: "Pages", value: String(pagesN) }, { label: "Reading time", value: `${Math.max(1, Math.round(total / 238))} min` }],
        text: rows.join("\n"), textName: "word-count.txt",
      };
    },
  },
  "pdf.compare": {
    accept: ["pdf"], action: "Compare", inputLabel: "Choose the original PDF, then the changed one", multiple: true, minFiles: 2, reorder: true,
    fields: [fToggle("space", "Ignore spacing and blank lines", "true"), fToggle("case", "Ignore upper/lower case")],
    hint: "Compares the text of both PDFs line by line: “+” lines were added in the second file, “−” lines removed.",
    run: async (files, v, ctx) => {
      if (files.length !== 2) throw new ToolError("Add exactly two PDFs");
      const { eachPage, pageLines } = await render();
      const { compareTexts } = await text();
      const texts: string[] = [];
      for (const f of files) {
        const doc = await open(f);
        const all = await eachPage(doc, Array.from({ length: doc.numPages }, (_, i) => i + 1), ctx.signal, ctx.progress, (page) => pageLines(page));
        texts.push(all.map((l) => l.join("\n")).join("\n"));
        await closePdf(doc);
      }
      const r = compareTexts(texts[0], texts[1], { ignoreSpace: v.space === "true", ignoreCase: v.case === "true" });
      return {
        stats: [{ label: "Result", value: r.identical ? "Text is identical" : "Differences found" }, { label: "Lines added", value: String(r.added) }, { label: "Lines removed", value: String(r.removed) }, { label: "Unchanged lines", value: String(r.same) }],
        text: r.report, textName: "pdf-comparison.txt",
      };
    },
  },
  "pdf.compress": {
    accept: ["pdf"], action: "Compress PDF", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [fSeg("level", "Compression", [["medium", "Recommended"], ["low", "Light (best quality)"], ["high", "Strong (smallest)"]]), fToggle("gray", "Also convert to black and white"), ...pageFields()],
    hint: "Pages are re-drawn as compressed images, which shrinks scans and photo-heavy PDFs most. Text is no longer selectable.",
    run: async (files, v, ctx) => {
      const { grayscale } = await pixels();
      const file = files[0];
      const preset = ({ low: [150, 0.8], medium: [110, 0.62], high: [80, 0.45] } as Record<string, [number, number]>)[v.level] ?? [110, 0.62];
      const r = await rasterise(file, v, ctx, { dpi: preset[0], quality: preset[1], edit: v.gray === "true" ? (d) => void grayscale(d) : undefined });
      if (r.bytes.length >= file.size) {
        return { files: [{ name: file.name, blob: file }], stats: [sizeStat(file.size, file.size)], note: "This PDF is already compact; compressing made it bigger, so the original is offered unchanged." };
      }
      return { files: [pdfOut(r.bytes, `${base(file)}-compressed.pdf`)], stats: [sizeStat(file.size, r.bytes.length), { label: "Pages", value: String(r.pages) }] };
    },
  },
  "pdf.grayscale": {
    accept: ["pdf"], action: "Convert to grayscale", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [fSeg("mode", "Style", [["gray", "Grayscale"], ["bw", "Pure black & white"]]), showIf(fNum("cut", "Threshold", "160", { min: 1, max: 254, step: 1, hint: "Lower keeps only darker ink." }), (v) => v.mode === "bw"), fSelect("dpi", "Resolution", [["150", "150 DPI"], ["200", "200 DPI"], ["300", "300 DPI"]])],
    hint: "Saves colour ink when printing. Pages are re-drawn as images.",
    run: async (files, v, ctx) => {
      const { grayscale, threshold } = await pixels();
      const file = files[0];
      const cut = Math.min(254, Math.max(1, num(v.cut) || 160));
      const r = await rasterise(file, { ...v, which: "all" }, ctx, { dpi: num(v.dpi) || 150, quality: 0.8, edit: (d) => void (v.mode === "bw" ? threshold(d, cut) : grayscale(d)) });
      return { files: [pdfOut(r.bytes, `${base(file)}-${v.mode === "bw" ? "bw" : "grayscale"}.pdf`)], stats: [sizeStat(file.size, r.bytes.length)] };
    },
  },
  "pdf.dark-mode": {
    accept: ["pdf"], action: "Make dark PDF", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [fSeg("style", "Style", [["dark", "Dark grey paper"], ["invert", "Fully inverted"]]), fSelect("dpi", "Resolution", [["150", "150 DPI"], ["200", "200 DPI"], ["110", "110 DPI (smaller file)"]])],
    hint: "For reading at night on a tablet or e-reader. Coloured highlights keep their colour in the dark style.",
    run: async (files, v, ctx) => {
      const { darkMode, invert } = await pixels();
      const file = files[0];
      const r = await rasterise(file, { ...v, which: "all" }, ctx, { dpi: num(v.dpi) || 150, quality: 0.82, edit: (d) => void (v.style === "invert" ? invert(d) : darkMode(d)) });
      return { files: [pdfOut(r.bytes, `${base(file)}-dark.pdf`)], stats: [{ label: "Pages", value: String(r.pages) }] };
    },
  },
  "pdf.scan-effect": {
    accept: ["pdf"], action: "Make it look scanned", inputLabel: "Choose a PDF",
    fields: [fToggle("gray", "Black and white", "true"), fNum("noise", "Grain", "18", { min: 0, max: 60 }), fNum("tilt", "Tilt", "0.8", { suffix: "°", min: 0, max: 3 })],
    run: async (files, v, ctx) => {
      const { grayscale, noise, brightnessContrast } = await pixels();
      const file = files[0];
      const r = await rasterise(file, { ...v, which: "all" }, ctx, {
        dpi: 150, quality: 0.72, rotateJitter: Math.min(3, Math.max(0, num(v.tilt) || 0)) * 2,
        edit: (d, n) => { if (v.gray === "true") grayscale(d); brightnessContrast(d, -4, 12); noise(d, num(v.noise) || 0, n); },
      });
      return { files: [pdfOut(r.bytes, `${base(file)}-scanned.pdf`)] };
    },
  },
  "pdf.remove-blank-pages": {
    accept: ["pdf"], action: "Remove blank pages", inputLabel: "Choose PDFs", multiple: true, perFile: true,
    fields: [fNum("ink", "Counts as blank below", "0.3", { suffix: "% ink", min: 0, max: 5, hint: "Raise it if near-empty scanned pages are kept; lower it if light pages are removed." })],
    run: async (files, v, ctx) => {
      const { eachPage, renderPage } = await render();
      const { inkRatio } = await pixels();
      const { openPdf, copyPages } = await pages();
      const file = files[0];
      const doc = await open(file);
      const limit = Math.max(0, num(v.ink) || 0) / 100;
      const blank = await eachPage(doc, Array.from({ length: doc.numPages }, (_, i) => i + 1), ctx.signal, ctx.progress, async (page) => {
        const c = await renderPage(page, 40);
        return inkRatio(c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data) <= limit;
      });
      await closePdf(doc);
      const keep = blank.flatMap((b, i) => (b ? [] : [i]));
      const removed = blank.flatMap((b, i) => (b ? [i + 1] : []));
      if (!keep.length) throw new ToolError("Every page looks blank", "Lower the ink setting and try again.");
      const src = await openPdf(await bytesOf(file), `“${file.name}”`);
      return {
        files: [pdfOut(await copyPages(src, keep), `${base(file)}-no-blanks.pdf`)],
        stats: [{ label: "Blank pages removed", value: removed.length ? `${removed.length} (pages ${removed.join(", ")})` : "None found" }, { label: "Pages left", value: String(keep.length) }],
      };
    },
  },
  "pdf.extract-images": {
    accept: ["pdf"], action: "Extract images", inputLabel: "Choose a PDF",
    fields: [fSeg("format", "Save as", [["image/png", "PNG (lossless)"], ["image/jpeg", "JPG (smaller)"]]), ...pageFields()],
    run: async (files, v, ctx) => {
      const { eachPage, pageImages, canvasBlob } = await render();
      const file = files[0];
      const doc = await open(file);
      const numbers = await pageNumbers(v, doc.numPages);
      const type = v.format || "image/png";
      const out: FileOut[] = [];
      await eachPage(doc, numbers, ctx.signal, ctx.progress, async (page, n) => {
        const imgs = await pageImages(page);
        for (const [k, c] of imgs.entries()) out.push({ name: `${base(file)}-p${n}-${k + 1}.${EXT[type]}`, blob: await canvasBlob(c, type, 0.92) });
      });
      await closePdf(doc);
      return { files: out, stats: [{ label: "Images found", value: String(out.length) }], note: out.length ? undefined : "No embedded photos or pictures were found. Text and drawings aren't images; use PDF to JPG to capture whole pages." };
    },
  },
};
