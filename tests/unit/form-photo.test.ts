import { describe, expect, it } from "vitest";
import { cleanSignature, padJpeg, photoSheet, setJpegDpi } from "@/engines/image/form-photo";

const jfif = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xdb, 0xff, 0xd9]);
const bare = Uint8Array.from([0xff, 0xd8, 0xff, 0xdb, 0xff, 0xd9]);

describe("form photo helpers", () => {
  it("writes the resolution into an existing or a new JFIF header", () => {
    for (const src of [jfif, bare]) {
      const out = setJpegDpi(src, 300);
      expect([...out.subarray(13, 18)]).toEqual([1, 1, 44, 1, 44]);
      expect([...out.subarray(20)]).toEqual([0xff, 0xdb, 0xff, 0xd9]);
    }
    expect(() => setJpegDpi(Uint8Array.from([1, 2]), 300)).toThrow();
  });

  it("pads to the exact size with valid comment blocks and keeps the image data", () => {
    for (const min of [30, 1000, 70_000, 200_000]) {
      const out = padJpeg(jfif, min);
      expect(out.length).toBeGreaterThanOrEqual(min);
      expect(out.length).toBeLessThan(min + 4);
      let p = 20;
      while (out[p + 1] === 0xfe) p += 2 + ((out[p + 2] << 8) | out[p + 3]);
      expect([...out.subarray(p)]).toEqual([0xff, 0xdb, 0xff, 0xd9]);
    }
    expect(padJpeg(jfif, 5)).toEqual(new Uint8Array(jfif));
  });

  it("finds ink on unevenly lit paper and whitens the rest", () => {
    const w = 120, h = 60, d = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const paper = 230 - x; // a shadow falling across the page
        const ink = y >= 28 && y < 32 && x >= 20 && x < 100;
        d.set([ink ? paper * 0.3 : paper, ink ? paper * 0.3 : paper, ink ? paper * 0.3 : paper, 255], (y * w + x) * 4);
      }
    expect(cleanSignature(d, w, h, [0, 0, 0])).toEqual({ x: 20, y: 28, w: 80, h: 4 });
    expect([...d.subarray(0, 4)]).toEqual([255, 255, 255, 255]);
    expect(d[(5 * w + 115) * 4]).toBe(255);
    expect(d[(30 * w + 60) * 4]).toBe(0);
    expect(cleanSignature(new Uint8ClampedArray(400).fill(200), 10, 10, null)).toBeNull();
  });

  it("fits 35 × 45 mm photos on a 4 × 6 inch print and on A4", () => {
    const small = photoSheet([101.6, 152.4], [35, 45], 2, 3);
    expect(small.cols * small.rows).toBe(8);
    const a4 = photoSheet([210, 297], [35, 45], 2, 5);
    expect(a4.at).toHaveLength(30);
    for (const [x, y] of a4.at) {
      expect(x).toBeGreaterThanOrEqual(5);
      expect(x + 35).toBeLessThanOrEqual(a4.W - 5 + 1e-9);
      expect(y + 45).toBeLessThanOrEqual(a4.H - 5 + 1e-9);
    }
  });
});
