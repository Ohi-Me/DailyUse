/** Pure helpers for form photos and signatures: JPEG print size, minimum file size, signature clean-up, print sheets. */

/** Writes the print resolution into a JPEG's JFIF header, adding the header if the encoder left it out. */
export function setJpegDpi(jpeg: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error("Not a JPEG");
  const d = Math.max(1, Math.min(65535, Math.round(dpi)));
  const hasJfif = jpeg[2] === 0xff && jpeg[3] === 0xe0 && String.fromCharCode(...jpeg.subarray(6, 10)) === "JFIF";
  if (hasJfif) {
    const out = new Uint8Array(jpeg);
    out.set([1, d >> 8, d & 255, d >> 8, d & 255], 13);
    return out;
  }
  const head = [0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1, d >> 8, d & 255, d >> 8, d & 255, 0, 0];
  const out = new Uint8Array(head.length + jpeg.length - 2);
  out.set(head);
  out.set(jpeg.subarray(2), head.length);
  return out;
}

/** Grows a JPEG to at least `min` bytes with empty comment blocks. The picture itself doesn't change. */
export function padJpeg(jpeg: Uint8Array, min: number): Uint8Array<ArrayBuffer> {
  let need = min - jpeg.length;
  if (need <= 0) return new Uint8Array(jpeg);
  const blocks: Uint8Array[] = [];
  while (need > 0) {
    const size = Math.max(4, Math.min(65537, need));
    const b = new Uint8Array(size).fill(0x20);
    b.set([0xff, 0xfe, (size - 2) >> 8, (size - 2) & 255]);
    blocks.push(b);
    need -= size;
  }
  // After the JFIF header, which readers expect first.
  const at = jpeg[2] === 0xff && jpeg[3] === 0xe0 ? 4 + ((jpeg[4] << 8) | jpeg[5]) : 2;
  const out = new Uint8Array(jpeg.length + blocks.reduce((a, b) => a + b.length, 0));
  out.set(jpeg.subarray(0, at));
  let p = at;
  for (const b of blocks) {
    out.set(b, p);
    p += b.length;
  }
  out.set(jpeg.subarray(at), p);
  return out;
}

/**
 * Turns a phone photo of a signature into dark ink on white, in place. Each pixel is compared with the paper around it,
 * so shadows across the page disappear. Returns the ink's bounding box, or null when nothing was written.
 */
export function cleanSignature(d: Uint8ClampedArray, w: number, h: number, ink: [number, number, number] | null, strength = 50) {
  const grey = new Float64Array(w * h);
  for (let i = 0; i < grey.length; i++) grey[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  // Summed-area table, for the average brightness of any window in constant time.
  const sum = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += grey[y * w + x];
      sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row;
    }
  }
  const r = Math.max(8, Math.round(Math.max(w, h) / 12));
  const cut = 0.3 - (Math.min(100, Math.max(0, strength)) / 100) * 0.24; // darker than the paper by this share
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    const ya = Math.max(0, y - r), yb = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const xa = Math.max(0, x - r), xb = Math.min(w, x + r + 1);
      const mean = (sum[yb * (w + 1) + xb] - sum[ya * (w + 1) + xb] - sum[yb * (w + 1) + xa] + sum[ya * (w + 1) + xa]) / ((xb - xa) * (yb - ya));
      const i = y * w + x;
      const darker = 1 - grey[i] / Math.max(1, mean);
      const a = Math.min(1, Math.max(0, (darker - cut) / 0.12)); // soft edge
      for (let c = 0; c < 3; c++) d[i * 4 + c] = 255 - a * (255 - (ink ? ink[c] : Math.min(d[i * 4 + c], 120)));
      d[i * 4 + 3] = 255;
      if (a > 0.5) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** How many photos fit on a sheet and where, all in mm. Tries both sheet directions and keeps the fuller one. */
export function photoSheet(sheet: [number, number], photo: [number, number], gap: number, margin: number) {
  const fit = ([W, H]: [number, number]) => {
    const cols = Math.max(0, Math.floor((W - 2 * margin + gap) / (photo[0] + gap)));
    const rows = Math.max(0, Math.floor((H - 2 * margin + gap) / (photo[1] + gap)));
    return { W, H, cols, rows };
  };
  const a = fit(sheet), b = fit([sheet[1], sheet[0]]);
  const s = b.cols * b.rows > a.cols * a.rows ? b : a;
  const left = (s.W - (s.cols * (photo[0] + gap) - gap)) / 2, top = (s.H - (s.rows * (photo[1] + gap) - gap)) / 2;
  const at: [number, number][] = [];
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) at.push([left + c * (photo[0] + gap), top + r * (photo[1] + gap)]);
  return { ...s, at };
}
