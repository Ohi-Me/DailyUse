/**
 * Pure image encoders and pixel analysis that browsers don't provide: BMP and ICO writing, colour palettes,
 * box blur, pixelate and sharpen on RGBA arrays, and crop geometry. Unit tested; the canvas glue lives in the
 * image tool configs.
 */

/** 24-bit BMP (bottom-up, rows padded to 4 bytes), alpha flattened onto `bg`. */
export function encodeBmp(rgba: Uint8ClampedArray, width: number, height: number, bg: [number, number, number] = [255, 255, 255]): Uint8Array {
  const row = Math.ceil((width * 3) / 4) * 4;
  const size = 54 + row * height;
  const out = new Uint8Array(size);
  const v = new DataView(out.buffer);
  out[0] = 0x42; out[1] = 0x4d; // "BM"
  v.setUint32(2, size, true);
  v.setUint32(10, 54, true);
  v.setUint32(14, 40, true);
  v.setInt32(18, width, true);
  v.setInt32(22, height, true);
  v.setUint16(26, 1, true);
  v.setUint16(28, 24, true);
  v.setUint32(34, row * height, true);
  v.setInt32(38, 2835, true); // 72 DPI
  v.setInt32(42, 2835, true);
  for (let y = 0; y < height; y++) {
    const dst = 54 + (height - 1 - y) * row;
    for (let x = 0; x < width; x++) {
      const s = (y * width + x) * 4;
      const a = rgba[s + 3] / 255;
      out[dst + x * 3] = Math.round(rgba[s + 2] * a + bg[2] * (1 - a));
      out[dst + x * 3 + 1] = Math.round(rgba[s + 1] * a + bg[1] * (1 - a));
      out[dst + x * 3 + 2] = Math.round(rgba[s] * a + bg[0] * (1 - a));
    }
  }
  return out;
}

/** Packs PNG images into one .ico file (PNG-compressed entries, supported since Windows Vista and by all browsers). */
export function encodeIco(images: { png: Uint8Array; size: number }[]): Uint8Array {
  const total = 6 + 16 * images.length + images.reduce((n, i) => n + i.png.length, 0);
  const out = new Uint8Array(total);
  const v = new DataView(out.buffer);
  v.setUint16(2, 1, true); // type: icon
  v.setUint16(4, images.length, true);
  let offset = 6 + 16 * images.length;
  images.forEach((img, i) => {
    const e = 6 + 16 * i;
    out[e] = img.size >= 256 ? 0 : img.size;
    out[e + 1] = img.size >= 256 ? 0 : img.size;
    v.setUint16(e + 4, 1, true); // planes
    v.setUint16(e + 6, 32, true); // bits per pixel
    v.setUint32(e + 8, img.png.length, true);
    v.setUint32(e + 12, offset, true);
    out.set(img.png, offset);
    offset += img.png.length;
  });
  return out;
}

export type Rgb = [number, number, number];
export const toHex = ([r, g, b]: Rgb) => `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;

/** Dominant colours by median cut on opaque pixels (sampled for speed), sorted by how much of the image they cover. */
export function palette(rgba: Uint8ClampedArray, count = 6, maxSamples = 40_000): { color: Rgb; share: number }[] {
  const step = Math.max(1, Math.floor(rgba.length / 4 / maxSamples));
  const px: Rgb[] = [];
  for (let i = 0; i < rgba.length; i += 4 * step) if (rgba[i + 3] > 127) px.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
  if (!px.length) return [];
  let boxes: Rgb[][] = [px];
  while (boxes.length < count) {
    // Split the box whose widest channel range, weighted by size, is largest.
    let best = -1, bestRange = 0, bestCh = 0;
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      for (let ch = 0; ch < 3; ch++) {
        let lo = 255, hi = 0;
        for (const p of b) { if (p[ch] < lo) lo = p[ch]; if (p[ch] > hi) hi = p[ch]; }
        const r = (hi - lo) * Math.log2(b.length + 1);
        if (r > bestRange) { bestRange = r; best = i; bestCh = ch; }
      }
    });
    if (best < 0) break;
    const b = boxes[best].sort((p, q) => p[bestCh] - q[bestCh]);
    // Cut at the middle of the colour range, so distinct colours land in different boxes; the median is the fallback.
    const cutValue = (b[0][bestCh] + b[b.length - 1][bestCh]) / 2;
    let mid = b.findIndex((p) => p[bestCh] > cutValue);
    if (mid <= 0) mid = b.length >> 1;
    boxes = [...boxes.slice(0, best), b.slice(0, mid), b.slice(mid), ...boxes.slice(best + 1)];
  }
  return boxes
    .filter((b) => b.length)
    .map((b) => ({ color: [0, 1, 2].map((ch) => b.reduce((s, p) => s + p[ch], 0) / b.length) as Rgb, share: b.length / px.length }))
    .sort((a, b) => b.share - a.share);
}

/** Replaces each block of `size` pixels with its average colour. */
export function pixelate(d: Uint8ClampedArray, w: number, h: number, size: number): Uint8ClampedArray {
  const s = Math.max(1, Math.floor(size));
  for (let by = 0; by < h; by += s) {
    for (let bx = 0; bx < w; bx += s) {
      const sum = [0, 0, 0, 0];
      let n = 0;
      for (let y = by; y < Math.min(by + s, h); y++) for (let x = bx; x < Math.min(bx + s, w); x++) {
        const i = (y * w + x) * 4;
        for (let c = 0; c < 4; c++) sum[c] += d[i + c];
        n++;
      }
      for (let y = by; y < Math.min(by + s, h); y++) for (let x = bx; x < Math.min(bx + s, w); x++) {
        const i = (y * w + x) * 4;
        for (let c = 0; c < 4; c++) d[i + c] = sum[c] / n;
      }
    }
  }
  return d;
}

/** Separable box blur with the given radius, repeated `passes` times (three passes are close to a Gaussian). */
export function boxBlur(d: Uint8ClampedArray, w: number, h: number, radius: number, passes = 3): Uint8ClampedArray {
  const r = Math.max(0, Math.floor(radius));
  if (!r) return d;
  const tmp = new Float32Array(d.length);
  const pass = (src: ArrayLike<number>, dst: { [i: number]: number }, horizontal: boolean) => {
    const outer = horizontal ? h : w, inner = horizontal ? w : h;
    for (let o = 0; o < outer; o++) {
      for (let c = 0; c < 4; c++) {
        const at = (k: number) => {
          const kk = Math.min(inner - 1, Math.max(0, k));
          return horizontal ? (o * w + kk) * 4 + c : (kk * w + o) * 4 + c;
        };
        let acc = 0;
        for (let k = -r; k <= r; k++) acc += src[at(k)];
        for (let k = 0; k < inner; k++) {
          dst[at(k)] = acc / (2 * r + 1);
          acc += src[at(k + r + 1)] - src[at(k - r)];
        }
      }
    }
  };
  for (let p = 0; p < passes; p++) {
    pass(d, tmp, true);
    pass(tmp, d, false);
  }
  return d;
}

/** Unsharp mask: original + amount × (original − blurred). */
export function sharpen(d: Uint8ClampedArray, w: number, h: number, amount = 1, radius = 1): Uint8ClampedArray {
  const blurred = boxBlur(Uint8ClampedArray.from(d), w, h, radius, 1);
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = d[i + c] + amount * (d[i + c] - blurred[i + c]);
  return d;
}

/** Largest centred rectangle with the given aspect ratio (w:h) inside a width × height image. */
export function centreCrop(width: number, height: number, ratioW: number, ratioH: number) {
  const target = ratioW / ratioH;
  let w = width, h = Math.round(width / target);
  if (h > height) { h = height; w = Math.round(height * target); }
  return { x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), w, h };
}

/** Rectangles for cutting an image into a rows × cols grid (rounding is spread so tiles cover every pixel). */
export function gridTiles(width: number, height: number, rows: number, cols: number) {
  const tiles: { x: number; y: number; w: number; h: number; row: number; col: number }[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = Math.floor((c * width) / cols), y = Math.floor((r * height) / rows);
    tiles.push({ x, y, w: Math.floor(((c + 1) * width) / cols) - x, h: Math.floor(((r + 1) * height) / rows) - y, row: r + 1, col: c + 1 });
  }
  return tiles;
}
