import { describe, expect, it } from "vitest";
import { boxBlur, centreCrop, encodeBmp, encodeIco, gridTiles, palette, pixelate, sharpen, toHex } from "@/engines/image/encode";

describe("encoders", () => {
  it("writes a valid 24-bit BMP with padded bottom-up rows", () => {
    // 2×1: red, then half-transparent blue over white.
    const bmp = encodeBmp(Uint8ClampedArray.from([255, 0, 0, 255, 0, 0, 255, 128]), 2, 1);
    const v = new DataView(bmp.buffer);
    expect(String.fromCharCode(bmp[0], bmp[1])).toBe("BM");
    expect(v.getUint32(2, true)).toBe(bmp.length);
    expect(bmp.length).toBe(54 + 8); // 6 bytes of pixels padded to 8
    expect(v.getInt32(18, true)).toBe(2);
    expect(v.getUint16(28, true)).toBe(24);
    expect([...bmp.subarray(54, 57)]).toEqual([0, 0, 255]); // BGR red
    expect([...bmp.subarray(57, 60)]).toEqual([255, 127, 127]); // blue at 50% over white
  });
  it("packs PNG entries into an ICO directory", () => {
    const a = Uint8Array.from([1, 2, 3]), b = Uint8Array.from([4, 5]);
    const ico = encodeIco([{ png: a, size: 16 }, { png: b, size: 256 }]);
    const v = new DataView(ico.buffer);
    expect(v.getUint16(2, true)).toBe(1);
    expect(v.getUint16(4, true)).toBe(2);
    expect(ico[6]).toBe(16);
    expect(ico[22]).toBe(0); // 256 is stored as 0
    expect(v.getUint32(6 + 12, true)).toBe(38); // first image after the 6 + 2×16 byte header
    expect([...ico.subarray(38, 41)]).toEqual([1, 2, 3]);
    expect([...ico.subarray(41)]).toEqual([4, 5]);
  });
});

describe("palette", () => {
  it("finds the two colours of a split image, biggest share first", () => {
    const px: number[] = [];
    for (let i = 0; i < 300; i++) px.push(250, 10, 10, 255);
    for (let i = 0; i < 100; i++) px.push(10, 10, 250, 255);
    const p = palette(Uint8ClampedArray.from(px), 2);
    expect(p.map((c) => toHex(c.color))).toEqual(["#fa0a0a", "#0a0afa"]);
    expect(p[0].share).toBeCloseTo(0.75);
  });
  it("ignores transparent pixels", () => {
    expect(palette(Uint8ClampedArray.from([0, 0, 0, 0]))).toEqual([]);
  });
});

describe("pixel filters", () => {
  it("pixelate averages each block", () => {
    const d = pixelate(Uint8ClampedArray.from([0, 0, 0, 255, 100, 100, 100, 255]), 2, 1, 2);
    expect([...d]).toEqual([50, 50, 50, 255, 50, 50, 50, 255]);
  });
  it("blur keeps a flat image flat and spreads a spike", () => {
    const flat = new Uint8ClampedArray(5 * 5 * 4).fill(120);
    expect([...boxBlur(flat, 5, 5, 1)].every((x) => x === 120)).toBe(true);
    const spike = new Uint8ClampedArray(5 * 5 * 4);
    spike[(2 * 5 + 2) * 4] = 255;
    boxBlur(spike, 5, 5, 1, 1);
    expect(spike[(2 * 5 + 2) * 4]).toBeLessThan(255);
    expect(spike[(2 * 5 + 1) * 4]).toBeGreaterThan(0);
  });
  it("sharpen raises edge contrast", () => {
    const d = Uint8ClampedArray.from([100, 100, 100, 255, 100, 100, 100, 255, 200, 200, 200, 255, 200, 200, 200, 255]);
    sharpen(d, 4, 1, 1, 1);
    expect(d[4]).toBeLessThan(100);
    expect(d[8]).toBeGreaterThan(200);
  });
});

describe("geometry", () => {
  it("centre-crops to a ratio", () => {
    expect(centreCrop(4000, 3000, 1, 1)).toEqual({ x: 500, y: 0, w: 3000, h: 3000 });
    expect(centreCrop(1000, 1000, 16, 9)).toEqual({ x: 0, y: 218, w: 1000, h: 563 });
  });
  it("splits into tiles that cover every pixel", () => {
    const t = gridTiles(100, 50, 3, 3);
    expect(t).toHaveLength(9);
    expect(t.filter((x) => x.row === 1).reduce((s, x) => s + x.w, 0)).toBe(100);
    expect(t.filter((x) => x.col === 1).reduce((s, x) => s + x.h, 0)).toBe(50);
  });
});
