/** Plain-text transforms and analysis. Pure functions; no DOM. */

export const splitLines = (s: string) => s.split(/\r?\n/);

export function removeDuplicateLines(s: string, o: { ignoreCase?: boolean; trim?: boolean; keepEmpty?: boolean } = {}) {
  const seen = new Set<string>();
  const out: string[] = [];
  let removed = 0;
  for (const line of splitLines(s)) {
    let key = o.trim ? line.trim() : line;
    if (o.ignoreCase) key = key.toLowerCase();
    if (!key && o.keepEmpty) {
      out.push(line);
      continue;
    }
    if (seen.has(key)) removed++;
    else {
      seen.add(key);
      out.push(line);
    }
  }
  return { text: out.join("\n"), removed };
}

export type SortOrder = "az" | "za" | "length" | "numeric" | "reverse";

export function sortLines(s: string, o: { order: SortOrder; ignoreCase?: boolean; removeEmpty?: boolean }) {
  let ls = splitLines(s);
  if (o.removeEmpty) ls = ls.filter((l) => l.trim());
  const collator = new Intl.Collator(undefined, { sensitivity: o.ignoreCase ? "base" : "variant", numeric: true });
  switch (o.order) {
    case "az":
      return [...ls].sort(collator.compare).join("\n");
    case "za":
      return [...ls].sort((a, b) => collator.compare(b, a)).join("\n");
    case "length":
      return [...ls].sort((a, b) => a.length - b.length || collator.compare(a, b)).join("\n");
    case "numeric":
      return [...ls].sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0)).join("\n");
    case "reverse":
      return [...ls].reverse().join("\n");
  }
}

const INVISIBLE = /[​-‍⁠﻿­]/g;

export function cleanText(
  s: string,
  o: { spaces?: boolean; trimLines?: boolean; blankLines?: "keep" | "single" | "none"; invisible?: boolean; quotes?: boolean; tabs?: boolean },
): string {
  let t = s.replace(/\r\n?/g, "\n");
  if (o.invisible) t = t.replace(INVISIBLE, "").replace(/ /g, " ");
  if (o.tabs) t = t.replace(/\t/g, " ");
  if (o.quotes) t = t.replace(/[‘’‚′]/g, "'").replace(/[“”„″]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...");
  if (o.spaces) t = t.replace(/[ \t]{2,}/g, " ");
  if (o.trimLines) t = t.split("\n").map((l) => l.trim()).join("\n");
  if (o.blankLines === "single") t = t.replace(/\n{3,}/g, "\n\n");
  if (o.blankLines === "none") t = t.replace(/\n{2,}/g, "\n");
  return t.trim();
}

export function slugify(s: string, o: { separator?: string; lower?: boolean; maxLength?: number } = {}): string {
  const sep = o.separator ?? "-";
  let t = s.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "").replace(/&/g, " and ");
  if (o.lower !== false) t = t.toLowerCase();
  t = t.replace(/[^\p{L}\p{N}]+/gu, sep).replace(new RegExp(`^${escapeRegExp(sep)}+|${escapeRegExp(sep)}+$`, "g"), "");
  if (o.maxLength && t.length > o.maxLength) t = t.slice(0, o.maxLength).replace(new RegExp(`${escapeRegExp(sep)}[^${escapeRegExp(sep)}]*$`), "");
  return t;
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function findReplace(s: string, find: string, replace: string, o: { regex?: boolean; caseSensitive?: boolean; wholeWord?: boolean }) {
  if (!find) return { text: s, count: 0 };
  let source = o.regex ? find : escapeRegExp(find);
  if (o.wholeWord) source = `\\b(?:${source})\\b`;
  let re: RegExp;
  try {
    re = new RegExp(source, o.caseSensitive ? "gu" : "giu");
  } catch (e) {
    throw new Error(`Invalid regular expression: ${(e as Error).message.replace(/^Invalid regular expression: /, "")}`);
  }
  let count = 0;
  const text = s.replace(re, (...args) => {
    count++;
    // With regex off, "$" in the replacement is literal.
    return o.regex ? expand(replace, args) : replace;
  });
  return { text, count };
}

function expand(template: string, args: unknown[]): string {
  const groups = args.slice(0, -2) as string[];
  return template.replace(/\$(\d{1,2}|&)/g, (_, g: string) => (g === "&" ? groups[0] : (groups[Number(g)] ?? "")));
}

const STOP = new Set("a an and are as at be but by for from has have i in is it its of on or that the this to was were will with you your".split(" "));

export function wordFrequency(s: string, o: { ignoreCase?: boolean; skipCommon?: boolean; minLength?: number } = {}) {
  const counts = new Map<string, number>();
  for (const m of s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)) {
    let w = m[0].replace(/['’]s$/u, "");
    if (o.ignoreCase !== false) w = w.toLowerCase();
    if (w.length < (o.minLength ?? 1)) continue;
    if (o.skipCommon && STOP.has(w.toLowerCase())) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** Rough English syllable count (vowel groups, silent e). Good enough for readability formulas. */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const groups = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

export function readability(s: string) {
  const words = s.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [];
  const sentences = Math.max(1, (s.match(/[.!?]+(?=\s|$)/g) ?? []).length);
  const syl = words.reduce((a, w) => a + syllables(w), 0);
  const wps = words.length / sentences;
  const spw = words.length ? syl / words.length : 0;
  const ease = 206.835 - 1.015 * wps - 84.6 * spw;
  const grade = 0.39 * wps + 11.8 * spw - 15.59;
  const level =
    ease >= 90 ? "Very easy" : ease >= 80 ? "Easy" : ease >= 70 ? "Fairly easy" : ease >= 60 ? "Plain English" : ease >= 50 ? "Fairly difficult" : ease >= 30 ? "Difficult" : "Very difficult";
  return { ease, grade, level, words: words.length, sentences, syllables: syl, wordsPerSentence: wps };
}

export function compareLists(a: string, b: string, ignoreCase = false) {
  const norm = (x: string) => (ignoreCase ? x.trim().toLowerCase() : x.trim());
  const listA = splitLines(a).map((l) => l.trim()).filter(Boolean);
  const listB = splitLines(b).map((l) => l.trim()).filter(Boolean);
  const setA = new Set(listA.map(norm));
  const setB = new Set(listB.map(norm));
  const uniq = (xs: string[]) => [...new Map(xs.map((x) => [norm(x), x])).values()];
  return {
    onlyA: uniq(listA.filter((x) => !setB.has(norm(x)))),
    onlyB: uniq(listB.filter((x) => !setA.has(norm(x)))),
    both: uniq(listA.filter((x) => setB.has(norm(x)))),
  };
}

/** Grapheme-safe reversal, so emoji and accented letters stay intact. */
export function reverseText(s: string, mode: "chars" | "words" | "lines"): string {
  if (mode === "lines") return splitLines(s).reverse().join("\n");
  if (mode === "words") return splitLines(s).map((l) => l.split(/(\s+)/).reverse().join("")).join("\n");
  const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return [...seg.segment(s)].map((x) => x.segment).reverse().join("");
}

export function numberLines(s: string, o: { start?: number; separator?: string; skipEmpty?: boolean; pad?: boolean } = {}) {
  const ls = splitLines(s);
  let n = o.start ?? 1;
  const width = String((o.start ?? 1) + ls.length - 1).length;
  return ls
    .map((l) => {
      if (o.skipEmpty && !l.trim()) return l;
      const label = o.pad ? String(n).padStart(width, " ") : String(n);
      n++;
      return `${label}${o.separator ?? ". "}${l}`;
    })
    .join("\n");
}

export function removeLineBreaks(s: string, o: { keepParagraphs?: boolean; joiner?: string } = {}) {
  const join = (t: string) => t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join(o.joiner ?? " ");
  if (!o.keepParagraphs) return join(s);
  return s.split(/\r?\n\s*\r?\n/).map(join).filter(Boolean).join("\n\n");
}

export function textToBinary(s: string, separator = " "): string {
  return [...new TextEncoder().encode(s)].map((b) => b.toString(2).padStart(8, "0")).join(separator);
}

export function binaryToText(b: string): string {
  const bits = b.replace(/[^01]/g, "");
  if (!bits) return "";
  if (bits.length % 8) throw new Error("Binary text must be whole bytes (groups of 8 bits)");
  const bytes = new Uint8Array(bits.length / 8);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

const MORSE: Record<string, string> = {
  a: ".-", b: "-...", c: "-.-.", d: "-..", e: ".", f: "..-.", g: "--.", h: "....", i: "..", j: ".---", k: "-.-", l: ".-..", m: "--",
  n: "-.", o: "---", p: ".--.", q: "--.-", r: ".-.", s: "...", t: "-", u: "..-", v: "...-", w: ".--", x: "-..-", y: "-.--", z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.",
  ".": ".-.-.-", ",": "--..--", "?": "..--..", "'": ".----.", "!": "-.-.--", "/": "-..-.", "(": "-.--.", ")": "-.--.-", "&": ".-...",
  ":": "---...", ";": "-.-.-.", "=": "-...-", "+": ".-.-.", "-": "-....-", _: "..--.-", '"': ".-..-.", $: "...-..-", "@": ".--.-.",
};
const FROM_MORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

export function toMorse(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => [...w].map((c) => MORSE[c] ?? "").filter(Boolean).join(" "))
    .join(" / ");
}

export function fromMorse(s: string): string {
  return s
    .trim()
    .split(/\s*\/\s*|\s{3,}/)
    .map((w) => w.split(/\s+/).map((c) => FROM_MORSE[c] ?? "?").join(""))
    .join(" ")
    .toUpperCase();
}

export function caesar(s: string, shift: number): string {
  const k = ((shift % 26) + 26) % 26;
  return s.replace(/[a-z]/gi, (c) => {
    const base = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + k) % 26) + base);
  });
}

export function repeatText(s: string, times: number, separator: string): string {
  if (times < 1) return "";
  if (s.length * times > 5_000_000) throw new Error("That would be over 5 million characters; use fewer repeats");
  return Array.from({ length: times }, () => s).join(separator);
}

const LOREM =
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa qui officia deserunt mollit anim id est laborum".split(" ");

export function loremIpsum(count: number, unit: "paragraphs" | "sentences" | "words", classicStart = true, rand: () => number = Math.random): string {
  const word = () => LOREM[Math.floor(rand() * LOREM.length)];
  const sentence = () => {
    const n = 6 + Math.floor(rand() * 10);
    const ws = Array.from({ length: n }, word);
    return `${ws.join(" ").replace(/^./, (c) => c.toUpperCase())}.`;
  };
  const paragraph = () => Array.from({ length: 4 + Math.floor(rand() * 4) }, sentence).join(" ");
  let out: string;
  if (unit === "words") out = Array.from({ length: count }, word).join(" ");
  else if (unit === "sentences") out = Array.from({ length: count }, sentence).join(" ");
  else out = Array.from({ length: count }, paragraph).join("\n\n");
  if (classicStart && count > 0) {
    const start = "Lorem ipsum dolor sit amet";
    out = unit === "words" ? LOREM.slice(0, count).join(" ").replace(/^l/, "L") : `${start}, ${out.charAt(0).toLowerCase()}${out.slice(1)}`;
  }
  return out;
}
