import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { calcPercentage, clean } from "@/engines/calc/percentage";
import { convertLength } from "@/engines/convert/length";
import { decodeBase64, encodeBase64 } from "@/engines/dev/base64";
import { formatJson } from "@/engines/dev/json";
import { calculateEmi, validateEmi } from "@/engines/finance/emi";
import { planResize, searchQuality } from "@/engines/image/plan";
import { looksLikePdf, mergePdfs } from "@/engines/pdf/merge";
import { qrContrastWarning, qrSvg, DEFAULT_QR } from "@/engines/qr/qr";
import { generatePassword, passwordEntropyBits, type PasswordOptions } from "@/engines/security/password";
import { convertCase, splitWords } from "@/engines/text/case";
import { analyzeText, countWords } from "@/engines/text/count";
import { ToolError } from "@/engines/types";

describe("word counter", () => {
  it("counts words, hyphenated words and contractions as one", () => {
    expect(countWords("Hello, world! It's a well-known fact.")).toBe(6);
  });
  it("handles Hindi and CJK", () => {
    expect(countWords("नमस्ते दुनिया")).toBe(2);
    expect(countWords("你好世界")).toBe(4);
  });
  it("counts sentences, paragraphs and graphemes", () => {
    const s = analyzeText("One. Two? Three!\n\nNew para 👍🏽");
    expect(s.sentences).toBe(4);
    expect(s.paragraphs).toBe(2);
    expect(analyzeText("👍🏽").characters).toBe(1);
    expect(analyzeText("").words).toBe(0);
  });
});

describe("case converter", () => {
  it("title case keeps small words lower except at the edges, and keeps acronyms", () => {
    expect(convertCase("the lord of the rings", "title")).toBe("The Lord of the Rings");
    expect(convertCase("a guide to NASA missions", "title")).toBe("A Guide to NASA Missions");
    expect(convertCase("SHOUTING TEXT HERE", "title")).toBe("Shouting Text Here");
  });
  it("sentence case", () => {
    expect(convertCase("HELLO THERE. how ARE you?", "sentence")).toBe("Hello there. How are you?");
  });
  it("programmer cases", () => {
    expect(splitWords("parseHTMLString v2")).toEqual(["parse", "html", "string", "v2"]);
    expect(convertCase("Hello big World", "camel")).toBe("helloBigWorld");
    expect(convertCase("hello big world", "pascal")).toBe("HelloBigWorld");
    expect(convertCase("helloBigWorld", "snake")).toBe("hello_big_world");
    expect(convertCase("Hello Big World", "kebab")).toBe("hello-big-world");
    expect(convertCase("hello world", "constant")).toBe("HELLO_WORLD");
    expect(convertCase("one two\nthree four", "kebab")).toBe("one-two\nthree-four");
  });
  it("upper/lower handle Unicode", () => {
    expect(convertCase("straße", "upper")).toBe("STRASSE");
    expect(convertCase("ÉCOLE", "lower")).toBe("école");
  });
});

describe("JSON formatter", () => {
  it("formats and minifies", () => {
    const r = formatJson('{"a":1,"b":[1,2,{}],"c":[]}', { indent: 2 });
    expect(r).toEqual({ ok: true, output: '{\n  "a": 1,\n  "b": [\n    1,\n    2,\n    {}\n  ],\n  "c": []\n}' });
    expect(formatJson('{ "a" : [ 1 , 2 ] }', { indent: "minify" })).toEqual({ ok: true, output: '{"a":[1,2]}' });
  });
  it("keeps big numbers and escapes exactly", () => {
    const r = formatJson('{"id":12345678901234567890,"s":"\\u00e9\\n"}', { indent: "minify" });
    expect(r).toEqual({ ok: true, output: '{"id":12345678901234567890,"s":"\\u00e9\\n"}' });
  });
  it("sorts keys at every level", () => {
    const r = formatJson('{"b":{"z":1,"a":2},"a":0}', { indent: "minify", sortKeys: true });
    expect(r).toEqual({ ok: true, output: '{"a":0,"b":{"a":2,"z":1}}' });
  });
  it("reports helpful errors with line and column", () => {
    const r = formatJson('{\n  "a": 1,\n}', { indent: 2 });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.message).toMatch(/Trailing comma/);
      expect(r.error.line).toBe(3);
      expect(r.error.column).toBe(1);
    }
    const q = formatJson("{'a': 1}", { indent: 2 });
    expect(!q.ok && q.error.message).toMatch(/double quotes/);
    const c = formatJson('{"a": 1} // note', { indent: 2 });
    expect(!c.ok && c.error.message).toMatch(/after the end/);
    const u = formatJson('{"a": [1, 2', { indent: 2 });
    expect(!u.ok && u.error.message).toMatch(/end of input/);
  });
  it("agrees with JSON.parse on what is valid", () => {
    for (const s of ["1", '"x"', "null", "[]", '{"a":{"b":[true,false,null,-1.5e3]}}', " \n[1] "]) {
      const r = formatJson(s, { indent: "minify" });
      expect(r.ok).toBe(true);
      if (r.ok) expect(JSON.parse(r.output)).toEqual(JSON.parse(s));
    }
    for (const s of ["01", "[1,]", "{a:1}", '"\t"', "tru", "1 2", "[", "-", "1.", ".5"]) {
      expect(formatJson(s, { indent: 2 }).ok).toBe(false);
    }
  });
});

describe("Base64", () => {
  it("round-trips Unicode text", () => {
    for (const s of ["hello", "नमस्ते 👋", "", "a+b/c?"]) expect(decodeBase64(encodeBase64(s))).toBe(s);
  });
  it("matches known vectors and URL-safe form", () => {
    expect(encodeBase64("Man")).toBe("TWFu");
    expect(encodeBase64("ab")).toBe("YWI=");
    expect(encodeBase64("ÿÿ", { urlSafe: true })).toBe("w7_Dvw");
    expect(decodeBase64("w7_Dvw")).toBe("ÿÿ");
    expect(decodeBase64("YW Jj\n")).toBe("abc");
  });
  it("rejects invalid input with a friendly error", () => {
    expect(() => decodeBase64("abc$")).toThrow(ToolError);
    expect(() => decodeBase64("/w==")).toThrow(/not readable text/);
  });
});

describe("percentage", () => {
  it("computes the three modes", () => {
    expect(calcPercentage("percent-of", 15, 200)).toMatchObject({ value: 30 });
    expect(calcPercentage("what-percent", 412, 500)).toMatchObject({ value: 82.4 });
    expect(calcPercentage("change", 80, 100)).toMatchObject({ value: 25 });
    expect(calcPercentage("change", 100, 80)).toMatchObject({ value: -20 });
    expect(calcPercentage("change", -50, -25)).toMatchObject({ value: 50 });
  });
  it("guards division by zero", () => {
    expect(calcPercentage("what-percent", 1, 0)).toHaveProperty("error");
    expect(calcPercentage("change", 0, 5)).toHaveProperty("error");
  });
  it("cleans float noise", () => {
    expect(clean(0.1 + 0.2)).toBe(0.3);
  });
});

describe("EMI", () => {
  it("matches the standard formula for a known case", () => {
    // ₹10,00,000 at 10% p.a. for 10 years → EMI ≈ 13,215.07
    const r = calculateEmi({ principal: 1_000_000, annualRate: 10, months: 120 });
    expect(r.emi).toBeCloseTo(13215.07, 2);
    expect(r.schedule).toHaveLength(10);
    expect(r.schedule.at(-1)!.balance).toBe(0);
    const principalSum = r.schedule.reduce((s, y) => s + y.principalPaid, 0);
    expect(principalSum).toBeCloseTo(1_000_000, 4);
    expect(r.totalInterest).toBeCloseTo(r.totalPayment - 1_000_000, 6);
  });
  it("handles 0% and partial final years", () => {
    const r = calculateEmi({ principal: 18000, annualRate: 0, months: 18 });
    expect(r.emi).toBe(1000);
    expect(r.totalInterest).toBe(0);
    expect(r.schedule).toHaveLength(2);
  });
  it("validates input", () => {
    expect(validateEmi({ principal: 0, annualRate: 5, months: 12 })).toBeTruthy();
    expect(validateEmi({ principal: 100, annualRate: 5, months: 0 })).toBeTruthy();
    expect(validateEmi({ principal: 100, annualRate: 101, months: 12 })).toBeTruthy();
  });
});

describe("length", () => {
  it("uses exact definitions", () => {
    expect(convertLength(1, "in", "cm")).toBe(2.54);
    expect(convertLength(1, "ft", "m")).toBe(0.3048);
    expect(convertLength(1, "mi", "km")).toBe(1.609344);
    expect(convertLength(100, "cm", "m")).toBe(1);
    expect(convertLength(12, "in", "ft")).toBe(1);
  });
});

describe("password generator", () => {
  const opts: PasswordOptions = { length: 20, lower: true, upper: true, digits: true, symbols: true, avoidAmbiguous: false };
  it("respects length and includes every chosen type", () => {
    for (let i = 0; i < 50; i++) {
      const p = generatePassword(opts);
      expect(p).toHaveLength(20);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/\d/);
      expect(p).toMatch(/[^A-Za-z0-9]/);
    }
  });
  it("can avoid ambiguous characters", () => {
    const p = generatePassword({ ...opts, length: 200, avoidAmbiguous: true });
    expect(p).not.toMatch(/[0Oo1lI|]/);
  });
  it("rejects impossible options", () => {
    expect(() => generatePassword({ ...opts, lower: false, upper: false, digits: false, symbols: false })).toThrow();
    expect(() => generatePassword({ ...opts, length: 3 })).toThrow();
  });
  it("estimates entropy", () => {
    expect(passwordEntropyBits({ ...opts, upper: false, digits: false, symbols: false, length: 10 })).toBeCloseTo(10 * Math.log2(26));
  });
});

describe("image planning", () => {
  it("resizes with aspect ratio", () => {
    expect(planResize({ width: 4000, height: 3000 }, { mode: "pixels", width: 1080, keepAspect: true })).toEqual({ width: 1080, height: 810 });
    expect(planResize({ width: 4000, height: 3000 }, { mode: "pixels", width: 1000, height: 1000, keepAspect: true })).toEqual({ width: 1000, height: 750 });
    expect(planResize({ width: 4000, height: 3000 }, { mode: "percent", percent: 50 })).toEqual({ width: 2000, height: 1500 });
    expect(planResize({ width: 10, height: 10 }, { mode: "pixels", width: 30, height: 5, keepAspect: false })).toEqual({ width: 30, height: 5 });
  });
  it("refuses huge canvases", () => {
    expect(() => planResize({ width: 100, height: 100 }, { mode: "pixels", width: 10000, height: 10000, keepAspect: false })).toThrow();
  });
  it("finds the highest quality that fits", async () => {
    const encode = async (q: number) => ({ size: Math.round(q * 1000) });
    const r = await searchQuality(encode, 500);
    expect(r.fits).toBe(true);
    expect(r.result.size).toBeLessThanOrEqual(500);
    expect(r.result.size).toBeGreaterThan(480);
    const none = await searchQuality(encode, 10);
    expect(none.fits).toBe(false);
  });
});

describe("PDF merge", () => {
  async function makePdf(pages: number): Promise<Uint8Array> {
    const d = await PDFDocument.create();
    for (let i = 0; i < pages; i++) d.addPage([200, 200]);
    return d.save();
  }
  it("merges pages in order", async () => {
    const a = await makePdf(2);
    const b = await makePdf(3);
    const progress: number[] = [];
    const r = await mergePdfs([{ name: "a.pdf", bytes: a }, { name: "b.pdf", bytes: b }], { onProgress: (f) => progress.push(f) });
    expect(r.pageCount).toBe(5);
    expect(looksLikePdf(r.bytes)).toBe(true);
    expect((await PDFDocument.load(r.bytes)).getPageCount()).toBe(5);
    expect(progress.at(-1)).toBe(1);
  });
  it("rejects non-PDFs and single files", async () => {
    const a = await makePdf(1);
    await expect(mergePdfs([{ name: "a.pdf", bytes: a }])).rejects.toThrow(/at least two/);
    await expect(mergePdfs([{ name: "a.pdf", bytes: a }, { name: "x.pdf", bytes: new TextEncoder().encode("hello") }])).rejects.toThrow(/not a PDF/);
  });
  it("can be cancelled", async () => {
    const a = await makePdf(1);
    const ac = new AbortController();
    ac.abort();
    await expect(mergePdfs([{ name: "a", bytes: a }, { name: "b", bytes: a }], { signal: ac.signal })).rejects.toThrow(/Cancelled/);
  });
});

describe("QR", () => {
  it("creates an SVG", async () => {
    const svg = await qrSvg("https://example.com", DEFAULT_QR);
    expect(svg).toMatch(/^<svg/);
  });
  it("explains over-long content", async () => {
    await expect(qrSvg("x".repeat(5000), { ...DEFAULT_QR, ecc: "H" })).rejects.toThrow(/too long/);
  });
  it("warns on low contrast or inverted colours", () => {
    expect(qrContrastWarning("#111111", "#ffffff")).toBeUndefined();
    expect(qrContrastWarning("#ffffff", "#000000")).toMatch(/darker/);
    expect(qrContrastWarning("#777777", "#888888")).toMatch(/similar/);
  });
});
