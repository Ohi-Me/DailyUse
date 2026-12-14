import { describe, expect, it } from "vitest";
import { chunkText, cleanInvisible, devanagariToLatin, extract, fancyText, normalizeReport, upsideDown, wrapText } from "@/engines/text/unicode-tools";

describe("unicode tools", () => {
  it("styles text with Unicode letters, including the reserved exceptions", () => {
    expect(fancyText("Ab1", "bold")).toBe("𝐀𝐛𝟏");
    expect(fancyText("h", "italic")).toBe("ℎ");
    expect(fancyText("R", "double-struck")).toBe("ℝ");
    expect(fancyText("a 0", "circled")).toBe("ⓐ ⓪");
    expect(fancyText("hi!", "fullwidth")).toBe("ｈｉ！");
  });
  it("flips text upside down", () => {
    expect(upsideDown("hello")).toBe("ollǝɥ");
    expect(upsideDown("ab\ncd")).toBe("pɔ\nqɐ");
  });
  it("reports normalisation changes", () => {
    const r = normalizeReport("ﬁ①", "NFKC");
    expect(r.out).toBe("fi1");
    expect(r.changed).toHaveLength(2);
    expect(normalizeReport("Café", "NFC").out).toBe("Café");
  });
  it("removes invisible characters but keeps emoji joiners on request", () => {
    const r = cleanInvisible("a​b c­👩‍💻", { keepEmojiJoiners: true });
    expect(r.out).toBe("ab c👩‍💻");
    expect(r.total).toBe(3);
    expect(cleanInvisible("👩‍💻").out).toBe("👩💻");
  });
  it("transliterates Devanagari", () => {
    expect(devanagariToLatin("नमस्ते", { style: "simple", hindi: true })).toBe("namaste");
    expect(devanagariToLatin("कमल", { hindi: true })).toBe("kamal");
    expect(devanagariToLatin("कमल")).toBe("kamala");
    expect(devanagariToLatin("भारत", { style: "iso", hindi: true })).toBe("bhārat");
    expect(devanagariToLatin("ज़रा", { style: "simple", hindi: true })).toBe("zaraa");
    expect(devanagariToLatin("२०२६")).toBe("2026");
  });
  it("extracts emails, links, numbers and phones", () => {
    expect(extract("a@x.com, A@x.com b@y.co.in.", "emails", { unique: true, lower: true })).toEqual(["a@x.com", "b@y.co.in"]);
    expect(extract("see https://x.com/a?b=1, and (www.y.org).", "urls")).toEqual(["https://x.com/a?b=1", "www.y.org"]);
    expect(extract("3 items at 1,250.50, ref -12 v2", "numbers")).toEqual(["3", "1,250.50", "-12"]);
    expect(extract("call +91 98765 43210 in 2026", "phones")).toEqual(["+91 98765 43210"]);
    expect(extract("#a #b #a a#c", "hashtags", { unique: true })).toEqual(["#a", "#b"]);
  });
  it("wraps and chunks text", () => {
    expect(wrapText("aaa bbb ccc", 7)).toBe("aaa bbb\nccc");
    expect(wrapText("abcdefghij", 4, { breakWords: true })).toBe("abcd\nefgh\nij");
    expect(chunkText("one two three four", "words", 3)).toEqual(["one two three", "four"]);
    const parts = chunkText("alpha beta gamma delta", "chars", 11);
    expect(parts).toEqual(["alpha beta", "gamma delta"]);
  });
});
