/** Pure planning helpers for image tools (unit-tested in Node; the canvas work is in canvas.ts). */

export interface Size {
  width: number;
  height: number;
}

/** Largest canvas we will allocate (~40 megapixels) to protect low-memory phones. */
export const MAX_PIXELS = 40_000_000;

export type ResizeSpec =
  | { mode: "percent"; percent: number }
  | { mode: "pixels"; width?: number; height?: number; keepAspect: boolean };

export function planResize(src: Size, spec: ResizeSpec): Size {
  let w: number;
  let h: number;
  if (spec.mode === "percent") {
    w = (src.width * spec.percent) / 100;
    h = (src.height * spec.percent) / 100;
  } else if (spec.keepAspect) {
    if (spec.width && spec.height) {
      const s = Math.min(spec.width / src.width, spec.height / src.height);
      w = src.width * s;
      h = src.height * s;
    } else if (spec.width) {
      w = spec.width;
      h = (src.height * spec.width) / src.width;
    } else if (spec.height) {
      h = spec.height;
      w = (src.width * spec.height) / src.height;
    } else {
      return { ...src };
    }
  } else {
    w = spec.width ?? src.width;
    h = spec.height ?? src.height;
  }
  const out = { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) };
  if (out.width * out.height > MAX_PIXELS)
    throw new RangeError("That size is too large to process safely in a browser");
  return out;
}

/**
 * Finds the highest quality whose encoded size fits the target, by binary search.
 * `encode` is injected so the search is testable without a browser.
 */
export async function searchQuality<T extends { size: number }>(
  encode: (quality: number) => Promise<T>,
  targetBytes: number,
  { min = 0.05, max = 0.95, steps = 7 } = {},
): Promise<{ result: T; quality: number; fits: boolean }> {
  const best = await encode(max);
  if (best.size <= targetBytes) return { result: best, quality: max, fits: true };
  let lo = min;
  let hi = max;
  let fit: { result: T; quality: number } | undefined;
  for (let i = 0; i < steps; i++) {
    const q = (lo + hi) / 2;
    const r = await encode(q);
    if (r.size <= targetBytes) {
      fit = { result: r, quality: q };
      lo = q;
    } else {
      hi = q;
    }
  }
  if (fit) return { ...fit, fits: true };
  const smallest = await encode(min);
  return { result: smallest, quality: min, fits: smallest.size <= targetBytes };
}
