/**
 * Browser-only pdf.js wrapper: open a PDF, render pages to canvas, read text and embedded images.
 * The worker and its data files are served from /pdfjs (copied by scripts/copy-pdfjs.mjs), never from a CDN.
 */
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { ToolError, throwIfAborted } from "../types";
import { piecesToLines, renderScale, toRgba, type TextPiece } from "./text";

let lib: Promise<typeof import("pdfjs-dist")> | undefined;
function pdfjs() {
  lib ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
    return m;
  });
  return lib;
}

const tasks = new WeakMap<PDFDocumentProxy, { destroy(): Promise<void> }>();

/** Frees the worker-side memory of a document opened with loadPdf. */
export async function closePdf(doc: PDFDocumentProxy) {
  await tasks.get(doc)?.destroy();
}

/** The file needs a password: none was given, or it was the wrong one. */
export class PasswordError extends ToolError {
  constructor(name: string, readonly wrong: boolean) {
    super(`${name} is password-protected`, "Remove the password first, then try again.");
  }
}

export async function loadPdf(file: File | Uint8Array, name = "This file", password?: string): Promise<PDFDocumentProxy> {
  const m = await pdfjs();
  const data = file instanceof Uint8Array ? file.slice() : new Uint8Array(await file.arrayBuffer());
  try {
    const task = m.getDocument({
      data, password, cMapUrl: "/pdfjs/cmaps/", cMapPacked: true, standardFontDataUrl: "/pdfjs/standard_fonts/",
      wasmUrl: "/pdfjs/wasm/", iccUrl: "/pdfjs/iccs/",
    });
    const doc = await task.promise;
    tasks.set(doc, task);
    return doc;
  } catch (e) {
    const n = (e as { name?: string })?.name;
    if (n === "PasswordException") throw new PasswordError(name, !!password);
    if (n === "InvalidPDFException") throw new ToolError(`${name} is not a valid PDF`);
    throw new ToolError(`${name} could not be read`, "The file may be damaged.");
  }
}

/** Renders one page onto a new canvas at the given DPI (white background). */
export async function renderPage(page: PDFPageProxy, dpi: number, maxPixels?: number): Promise<HTMLCanvasElement> {
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: renderScale(base.width, base.height, dpi, maxPixels) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport } as never).promise;
  return canvas;
}

export const canvasBlob = (c: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new ToolError("The browser couldn't encode the image"))), type, quality));

/** Calls fn for each selected page (1-based numbers), checking for cancellation between pages. */
export async function eachPage<T>(
  doc: PDFDocumentProxy, numbers: number[], signal: AbortSignal, progress: (s: string) => void,
  fn: (page: PDFPageProxy, n: number) => Promise<T>,
): Promise<T[]> {
  const out: T[] = [];
  for (const [i, n] of numbers.entries()) {
    throwIfAborted(signal);
    progress(`Page ${i + 1} of ${numbers.length}`);
    const page = await doc.getPage(n);
    out.push(await fn(page, n));
    page.cleanup();
  }
  return out;
}

export async function pageLines(page: PDFPageProxy): Promise<string[]> {
  const content = await page.getTextContent();
  return piecesToLines(content.items.filter((i) => "str" in i) as unknown as TextPiece[]);
}

/** Text pieces as they stand on the page the reader sees, also when the page is stored sideways. y grows upwards. */
export async function pagePieces(page: PDFPageProxy): Promise<TextPiece[]> {
  const content = await page.getTextContent();
  const { transform: [a, b, c, d, e, f], height } = page.getViewport({ scale: 1 });
  return (content.items.filter((i) => "str" in i) as unknown as TextPiece[]).map((p) => {
    const [x, y] = [p.transform[4], p.transform[5]];
    return { ...p, transform: [...p.transform.slice(0, 4), a * x + c * y + e, height - (b * x + d * y + f)] };
  });
}

/** Embedded raster images on a page, as canvases decoded by pdf.js. Tiny images (icons, spacers) are skipped. */
export async function pageImages(page: PDFPageProxy, minSide = 24): Promise<HTMLCanvasElement[]> {
  const m = await pdfjs();
  const ops = await page.getOperatorList();
  const names = new Set<string>();
  ops.fnArray.forEach((fn, i) => {
    if (fn === m.OPS.paintImageXObject || fn === m.OPS.paintImageXObjectRepeat) names.add(ops.argsArray[i][0] as string);
  });
  const out: HTMLCanvasElement[] = [];
  for (const name of names) {
    const objs = name.startsWith("g_") ? page.commonObjs : page.objs;
    const img = await new Promise<unknown>((res) => {
      try { objs.get(name, res); } catch { res(null); }
    });
    const im = img as { width?: number; height?: number; data?: Uint8ClampedArray; kind?: number; bitmap?: ImageBitmap } | null;
    if (!im?.width || !im.height || Math.min(im.width, im.height) < minSide) continue;
    const c = document.createElement("canvas");
    c.width = im.width;
    c.height = im.height;
    const ctx = c.getContext("2d")!;
    if (im.bitmap) ctx.drawImage(im.bitmap, 0, 0);
    else if (im.data) ctx.putImageData(new ImageData(toRgba(im.data, im.width, im.height, im.kind ?? 3) as Uint8ClampedArray<ArrayBuffer>, im.width, im.height), 0, 0);
    else continue;
    out.push(c);
  }
  return out;
}
