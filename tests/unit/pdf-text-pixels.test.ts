import { describe, expect, it } from "vitest";
import { darkMode, grayscale, inkRatio, invert, noise, threshold } from "@/engines/image/pixels";
import { compareTexts, joinPages, piecesToLines, renderScale, textStats, toRgba } from "@/engines/pdf/text";

const piece = (str: string, x: number, y: number, width = str.length * 6, height = 12) => ({ str, transform: [12, 0, 0, 12, x, y], width, height });

describe("pdf text helpers", () => {
  it("orders pieces top to bottom, left to right, and adds spaces at gaps", () => {
    const lines = piecesToLines([piece("world", 100, 700), piece("Hello", 50, 701), piece("Second line", 50, 680), piece("", 0, 0)]);
    expect(lines).toEqual(["Hello world", "Second line"]);
  });
  it("does not add a space between touching pieces", () => {
    expect(piecesToLines([piece("Daily", 50, 700, 30), piece("Use", 80, 700)])).toEqual(["DailyUse"]);
  });
  it("counts words and lines, including non-Latin text", () => {
    const s = textStats("Hello world\nनमस्ते दुनिया");
    expect(s.words).toBe(4);
    expect(s.lines).toBe(2);
  });
  it("joins pages with optional markers", () => {
    expect(joinPages([["a"], ["b"]], true)).toBe("--- Page 1 ---\na\n\n--- Page 2 ---\nb");
    expect(joinPages([["a"], ["b"]], false)).toBe("a\n\nb");
  });
  it("compares texts line by line", () => {
    const r = compareTexts("one\ntwo\nthree", "one\n2\nthree\nfour");
    expect(r).toMatchObject({ added: 2, removed: 1, identical: false });
    expect(r.report).toContain("- two");
    expect(r.report).toContain("+ four");
    expect(compareTexts("A  b\n\n", "a b", { ignoreSpace: true, ignoreCase: true }).identical).toBe(true);
  });
  it("converts pdf.js image kinds to RGBA", () => {
    expect([...toRgba(Uint8Array.from([10, 20, 30]), 1, 1, 2)]).toEqual([10, 20, 30, 255]);
    // 1-bit: 0b10000000 → first pixel white, second black.
    expect([...toRgba(Uint8Array.from([0b10000000]), 2, 1, 1)]).toEqual([255, 255, 255, 255, 0, 0, 0, 255]);
  });
  it("caps the render scale for huge pages", () => {
    expect(renderScale(612, 792, 144)).toBe(2);
    const s = renderScale(612, 792, 600, 4_000_000);
    expect(612 * s * 792 * s).toBeCloseTo(4_000_000, -2);
  });
});

describe("pixel operations", () => {
  const px = () => Uint8ClampedArray.from([255, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 255]);
  it("grayscale uses Rec. 601 weights", () => {
    expect(grayscale(px())[0]).toBe(76);
  });
  it("threshold makes pure black and white", () => {
    expect([...threshold(px(), 128)].filter((_, i) => i % 4 === 0)).toEqual([0, 255, 0]);
  });
  it("invert flips channels", () => {
    expect([...invert(px())].slice(0, 3)).toEqual([0, 255, 255]);
  });
  it("dark mode turns white paper dark and black text light", () => {
    const d = darkMode(px());
    expect(d[4]).toBeLessThan(40);
    expect(d[8]).toBeGreaterThan(200);
  });
  it("noise is deterministic per seed", () => {
    expect([...noise(px(), 40, 7)]).toEqual([...noise(px(), 40, 7)]);
  });
  it("measures ink coverage", () => {
    expect(inkRatio(px())).toBeCloseTo(2 / 3);
    expect(inkRatio(Uint8ClampedArray.from([255, 255, 255, 255]))).toBe(0);
  });
});
