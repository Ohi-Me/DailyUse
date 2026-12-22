import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  bookletOrder, copyPages, cropMargins, everyN, imagesToPdf, insertBlank, interleave, nUp, openPdf, PAPER, pageSizeLabel,
  parseRanges, readMeta, resizePages, rotatePages, stampText, stripHidden, watermark, writeMeta,
} from "@/engines/pdf/pages";

/** A test PDF whose pages carry their own number in their width (600 + n), so order can be checked. */
async function makePdf(n: number) {
  const d = await PDFDocument.create();
  const font = await d.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= n; i++) d.addPage([600 + i, 800]).drawText(`Page ${i}`, { x: 50, y: 700, font, size: 20 });
  d.setTitle("Test");
  d.setAuthor("Someone");
  return d.save();
}
const widths = (d: PDFDocument) => d.getPages().map((p) => Math.round(p.getWidth()) - 600);
const reopen = async (bytes: Uint8Array) => PDFDocument.load(bytes);

// A 1×1 red PNG.
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

describe("parseRanges", () => {
  it("parses lists, open ranges, reverse ranges and last", () => {
    expect(parseRanges("1-3, 5, 8-", 10)).toEqual([[0, 1, 2], [4], [7, 8, 9]]);
    expect(parseRanges("-2", 10)).toEqual([[0, 1]]);
    expect(parseRanges("5-3", 10)).toEqual([[4, 3, 2]]);
    expect(parseRanges("last", 7)).toEqual([[6]]);
    expect(parseRanges("4-9", 5)).toEqual([[3, 4]]);
  });
  it("rejects bad input with a helpful message", () => {
    expect(() => parseRanges("12", 10)).toThrow(/doesn't exist/);
    expect(() => parseRanges("a-b", 10)).toThrow(/isn't a page/);
    expect(() => parseRanges(" ", 10)).toThrow();
  });
  it("splits every N pages", () => {
    expect(everyN(5, 2)).toEqual([[0, 1], [2, 3], [4]]);
  });
});

describe("page operations", () => {
  it("copies pages in the given order", async () => {
    const src = await openPdf(await makePdf(5));
    expect(widths(await reopen(await copyPages(src, [4, 0, 0])))).toEqual([5, 1, 1]);
  });
  it("rejects non-PDF input", async () => {
    await expect(openPdf(new TextEncoder().encode("hello"))).rejects.toThrow(/not a PDF/);
  });
  it("rotates only the chosen pages", async () => {
    const out = await reopen(await rotatePages(await openPdf(await makePdf(3)), new Set([1]), 90));
    expect(out.getPages().map((p) => p.getRotation().angle)).toEqual([0, 90, 0]);
  });
  it("inserts blank pages after positions and at the start", async () => {
    const out = await reopen(await insertBlank(await openPdf(await makePdf(3)), [-1, 1], 1));
    expect(out.getPageCount()).toBe(5);
    expect(widths(out)).toEqual([1, 1, 2, 2, 3]); // blanks copy the neighbour's size
  });
  it("interleaves fronts with reversed backs", async () => {
    const a = await openPdf(await makePdf(3));
    const b = await openPdf(await makePdf(3));
    expect(widths(await reopen(await interleave(a, b, true)))).toEqual([1, 3, 2, 2, 3, 1]);
  });
  it("lays out N-up sheets", async () => {
    const out = await reopen(await nUp(await openPdf(await makePdf(5)), 2, 2, PAPER.a4, 5));
    expect(out.getPageCount()).toBe(2);
    expect(Math.round(out.getPage(0).getWidth())).toBe(Math.round(PAPER.a4[0]));
  });
  it("orders booklet pages for saddle stitching", () => {
    expect(bookletOrder(8)).toEqual([7, 0, 1, 6, 5, 2, 3, 4]);
    expect(bookletOrder(5)).toEqual([null, 0, 1, null, null, 2, 3, 4]);
  });
  it("crops by margins", async () => {
    const out = await reopen(await cropMargins(await openPdf(await makePdf(1)), [10, 10, 20, 20]));
    expect(Math.round(out.getPage(0).getCropBox().width)).toBe(601 - 20);
    expect(Math.round(out.getPage(0).getCropBox().height)).toBe(760);
  });
  it("resizes onto A4 and keeps orientation", async () => {
    const out = await reopen(await resizePages(await openPdf(await makePdf(1)), PAPER.a4, 0));
    expect(pageSizeLabel(out.getPage(0).getWidth(), out.getPage(0).getHeight())).toBe("A4 portrait");
  });
  it("adds margins when no target size is given", async () => {
    const out = await reopen(await resizePages(await openPdf(await makePdf(1)), null, 10));
    expect(Math.round(out.getPage(0).getWidth())).toBe(621);
  });
});

describe("stamping, metadata and images", () => {
  it("stamps page numbers and watermarks without throwing on non-Latin text", async () => {
    const bytes = await stampText(await openPdf(await makePdf(3)), { template: "Page {n} of {total} — नमस्ते", pos: "bc", size: 10, marginPt: 20, color: "#333333", skipFirst: true });
    expect((await reopen(bytes)).getPageCount()).toBe(3);
    const wm = await watermark(await openPdf(bytes), { text: "DRAFT", size: 50, opacity: 0.2, angle: 45, color: "#ff0000" });
    expect(wm.length).toBeGreaterThan(bytes.length);
  });
  it("writes and strips metadata", async () => {
    const d = await openPdf(await makePdf(1));
    expect(readMeta(d).author).toBe("Someone");
    const edited = await openPdf(await writeMeta(d, { title: "New", author: "" }));
    expect(readMeta(edited).title).toBe("New");
    const { bytes, removed } = await stripHidden(await openPdf(await makePdf(1)), { metadata: true, javascript: true, attachments: true, annotations: true });
    expect(removed.join(" ")).toMatch(/document info/);
    const clean = await PDFDocument.load(bytes, { updateMetadata: false });
    expect(clean.getAuthor()).toBeUndefined();
  });
  it("builds a PDF from images", async () => {
    const out = await reopen(await imagesToPdf([{ bytes: PNG, png: true }, { bytes: PNG, png: true }], { size: "a4", orientation: "auto", marginPt: 20 }));
    expect(out.getPageCount()).toBe(2);
    const fit = await reopen(await imagesToPdf([{ bytes: PNG, png: true }], { size: "fit", orientation: "auto", marginPt: 0 }));
    expect(fit.getPage(0).getWidth()).toBeCloseTo(0.75);
  });
});
