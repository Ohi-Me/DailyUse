/** Browser-only image encoding (Canvas). Pure maths lives in plan.ts. */
import { ToolError } from "../types";
import { MAX_PIXELS, planResize, searchQuality, type ResizeSpec, type Size } from "./plan";

export type OutputType = "image/jpeg" | "image/webp" | "image/png";

export async function decodeImage(file: Blob, name: string): Promise<ImageBitmap> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    if (bmp.width * bmp.height > MAX_PIXELS) {
      bmp.close();
      throw new ToolError(`"${name}" is too large (over 40 megapixels) to process safely in a browser`);
    }
    return bmp;
  } catch (e) {
    if (e instanceof ToolError) throw e;
    throw new ToolError(
      `"${name}" could not be opened`,
      "This browser cannot read that image format. Try JPG, PNG or WebP.",
    );
  }
}

function makeCanvas(size: Size): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size.width;
  c.height = size.height;
  return c;
}

/** Draws with step-down halving for big reductions, which avoids jagged edges. */
function draw(bitmap: ImageBitmap, size: Size, flatten: boolean): HTMLCanvasElement {
  let source: CanvasImageSource = bitmap;
  let cur: Size = { width: bitmap.width, height: bitmap.height };
  while (cur.width / 2 > size.width && cur.height / 2 > size.height) {
    const half = { width: Math.round(cur.width / 2), height: Math.round(cur.height / 2) };
    const step = makeCanvas(half);
    const sctx = step.getContext("2d")!;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(source, 0, 0, half.width, half.height);
    source = step;
    cur = half;
  }
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext("2d")!;
  if (flatten) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size.width, size.height);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, size.width, size.height);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, type: OutputType, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new ToolError("The browser could not encode the image"))), type, quality),
  );
}

export interface EncodedImage {
  blob: Blob;
  width: number;
  height: number;
  quality?: number;
  /** Set when the browser could not produce the requested format and used another. */
  fellBackFrom?: OutputType;
  note?: string;
}

async function encodeAt(bitmap: ImageBitmap, size: Size, type: OutputType, quality?: number): Promise<EncodedImage> {
  const canvas = draw(bitmap, size, type === "image/jpeg");
  const blob = await toBlob(canvas, type, quality);
  canvas.width = canvas.height = 0; // free GPU memory early
  return {
    blob,
    width: size.width,
    height: size.height,
    quality,
    fellBackFrom: blob.type !== type ? type : undefined,
  };
}

export interface CompressOptions {
  type: "image/jpeg" | "image/webp";
  quality: number;
  targetBytes?: number;
}

export async function compressImage(file: File, o: CompressOptions): Promise<EncodedImage> {
  const bitmap = await decodeImage(file, file.name);
  try {
    let size: Size = { width: bitmap.width, height: bitmap.height };
    if (!o.targetBytes) {
      const r = await encodeAt(bitmap, size, o.type, o.quality);
      return r;
    }
    // Try quality first; if even the lowest quality is too big, shrink dimensions and retry.
    for (let attempt = 0; attempt < 5; attempt++) {
      const s = size;
      const found = await searchQuality((q) => encodeAt(bitmap, s, o.type, q).then((r) => ({ ...r, size: r.blob.size })), o.targetBytes);
      if (found.fits) {
        const note =
          attempt > 0 ? `Dimensions reduced to ${s.width}×${s.height} px to reach the target size.` : undefined;
        return { ...found.result, note };
      }
      const ratio = Math.sqrt(o.targetBytes / found.result.size) * 0.9;
      size = planResize(size, { mode: "percent", percent: Math.max(10, ratio * 100) });
      if (size.width < 16 || size.height < 16) break;
    }
    throw new ToolError("Could not reach that target size", "Try a larger target size.");
  } finally {
    bitmap.close();
  }
}

export interface ResizeOptions {
  spec: ResizeSpec;
  type: OutputType;
  quality: number;
}

export async function resizeImage(file: File, o: ResizeOptions): Promise<EncodedImage> {
  const bitmap = await decodeImage(file, file.name);
  try {
    let size: Size;
    try {
      size = planResize({ width: bitmap.width, height: bitmap.height }, o.spec);
    } catch (e) {
      throw new ToolError(e instanceof Error ? e.message : "Invalid size");
    }
    return await encodeAt(bitmap, size, o.type, o.type === "image/png" ? undefined : o.quality);
  } finally {
    bitmap.close();
  }
}

/** Keeps JPEG/PNG/WebP as is; anything else becomes PNG. */
export function sameFormatType(file: File): OutputType {
  if (file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp") return file.type;
  return "image/png";
}

export function extensionFor(type: string): string {
  return type === "image/jpeg" ? "jpg" : type === "image/webp" ? "webp" : "png";
}

export interface EditOptions {
  type: OutputType;
  quality?: number;
  /** Clockwise degrees. */
  rotate?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
  /** CSS filter string, e.g. "grayscale(1)". */
  filter?: string;
}

/**
 * Re-encodes an image with optional rotation, flips and a filter. Orientation from EXIF is applied first,
 * and re-encoding drops all metadata (EXIF, GPS, camera details).
 */
export async function editImage(file: File, o: EditOptions): Promise<EncodedImage> {
  const bitmap = await decodeImage(file, file.name);
  try {
    const turn = o.rotate === 90 || o.rotate === 270;
    const size: Size = turn ? { width: bitmap.height, height: bitmap.width } : { width: bitmap.width, height: bitmap.height };
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext("2d")!;
    if (o.type === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size.width, size.height);
    }
    if (o.filter) ctx.filter = o.filter;
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate(((o.rotate ?? 0) * Math.PI) / 180);
    ctx.scale(o.flipH ? -1 : 1, o.flipV ? -1 : 1);
    ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    const blob = await toBlob(canvas, o.type, o.type === "image/png" ? undefined : (o.quality ?? 0.92));
    canvas.width = canvas.height = 0;
    return { blob, width: size.width, height: size.height, quality: o.quality, fellBackFrom: blob.type !== o.type ? o.type : undefined };
  } finally {
    bitmap.close();
  }
}
