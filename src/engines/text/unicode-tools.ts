/**
 * Text and Unicode helpers: decorative "fancy" alphabets, upside-down text, Unicode normalisation reports, invisible
 * character cleaning, Devanagari to Latin transliteration, extracting emails/URLs/numbers, wrapping and chunking.
 */

const cp = (...n: number[]) => String.fromCodePoint(...n);

// ---------- Fancy text (Unicode Mathematical Alphanumeric Symbols) ----------
type Style = { upper?: number; lower?: number; digit?: number; except?: Record<string, number> };
const STYLES: Record<string, Style> = {
  bold: { upper: 0x1d400, lower: 0x1d41a, digit: 0x1d7ce },
  italic: { upper: 0x1d434, lower: 0x1d44e, except: { h: 0x210e } },
  "bold-italic": { upper: 0x1d468, lower: 0x1d482 },
  script: { upper: 0x1d49c, lower: 0x1d4b6, except: { B: 0x212c, E: 0x2130, F: 0x2131, H: 0x210b, I: 0x2110, L: 0x2112, M: 0x2133, R: 0x211b, e: 0x212f, g: 0x210a, o: 0x2134 } },
  "bold-script": { upper: 0x1d4d0, lower: 0x1d4ea },
  fraktur: { upper: 0x1d504, lower: 0x1d51e, except: { C: 0x212d, H: 0x210c, I: 0x2111, R: 0x211c, Z: 0x2128 } },
  "double-struck": { upper: 0x1d538, lower: 0x1d552, digit: 0x1d7d8, except: { C: 0x2102, H: 0x210d, N: 0x2115, P: 0x2119, Q: 0x211a, R: 0x211d, Z: 0x2124 } },
  sans: { upper: 0x1d5a0, lower: 0x1d5ba, digit: 0x1d7e2 },
  "sans-bold": { upper: 0x1d5d4, lower: 0x1d5ee, digit: 0x1d7ec },
  "sans-italic": { upper: 0x1d608, lower: 0x1d622 },
  monospace: { upper: 0x1d670, lower: 0x1d68a, digit: 0x1d7f6 },
};
export const FANCY_STYLES = [...Object.keys(STYLES), "circled", "fullwidth", "small-caps", "strikethrough", "underline"];

const SMALL_CAPS = [..."ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ"];

export function fancyText(text: string, style: string): string {
  if (style === "strikethrough") return [...text].map((c) => (c === "\n" ? c : c + cp(0x336))).join("");
  if (style === "underline") return [...text].map((c) => (c === "\n" ? c : c + cp(0x332))).join("");
  return [...text].map((c) => {
    const code = c.codePointAt(0)!;
    const up = code >= 65 && code <= 90, low = code >= 97 && code <= 122, dig = code >= 48 && code <= 57;
    if (style === "circled") {
      if (up) return cp(0x24b6 + code - 65);
      if (low) return cp(0x24d0 + code - 97);
      if (dig) return code === 48 ? cp(0x24ea) : cp(0x2460 + code - 49);
      return c;
    }
    if (style === "fullwidth") return code >= 0x21 && code <= 0x7e ? cp(code + 0xfee0) : code === 0x20 ? cp(0x3000) : c;
    if (style === "small-caps") return low ? SMALL_CAPS[code - 97] : c;
    const s = STYLES[style];
    if (!s) return c;
    if (s.except?.[c]) return cp(s.except[c]);
    if (up && s.upper) return cp(s.upper + code - 65);
    if (low && s.lower) return cp(s.lower + code - 97);
    if (dig && s.digit) return cp(s.digit + code - 48);
    return c;
  }).join("");
}

// ---------- Upside-down and mirror text ----------
const FLIP_FROM = [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,'\"?!()[]{}<>_&;"];
const FLIP_TO = [..."ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz∀ꓭƆᗡƎℲ⅁HIſꓘ˥WNOԀΌꓤS⊥∩ΛMX⅄Z0ƖᄅƐㄣϛ9ㄥ86˙',„¿¡)(][}{><‾⅋؛"];
const FLIP = new Map<string, string>(FLIP_FROM.map((c, i) => [c, FLIP_TO[i]]));
export function upsideDown(text: string): string {
  return text.split("\n").map((line) => [...line].reverse().map((c) => FLIP.get(c) ?? c).join("")).reverse().join("\n");
}
export const mirrorText = (text: string) => text.split("\n").map((l) => [...l].reverse().join("")).join("\n");

// ---------- Normalisation ----------
export type NormForm = "NFC" | "NFD" | "NFKC" | "NFKD";
export function normalizeReport(text: string, form: NormForm) {
  const out = text.normalize(form);
  const changed: { from: string; to: string }[] = [];
  const seen = new Set<string>();
  for (const ch of text) {
    const n = ch.normalize(form);
    if (n !== ch && !seen.has(ch)) { seen.add(ch); changed.push({ from: ch, to: n }); }
  }
  return { out, changed, before: [...text].length, after: [...out].length };
}

// ---------- Invisible characters ----------
const INVISIBLE: [number, number, string, string][] = [
  [0x200b, 0x200b, "Zero-width space", ""],
  [0x200c, 0x200c, "Zero-width non-joiner", ""],
  [0x200d, 0x200d, "Zero-width joiner", ""],
  [0x2060, 0x2060, "Word joiner", ""],
  [0xfeff, 0xfeff, "Byte order mark", ""],
  [0x00ad, 0x00ad, "Soft hyphen", ""],
  [0x180e, 0x180e, "Mongolian vowel separator", ""],
  [0x200e, 0x200f, "Direction mark", ""],
  [0x202a, 0x202e, "Bidirectional override", ""],
  [0x2066, 0x2069, "Bidirectional isolate", ""],
  [0x061c, 0x061c, "Arabic letter mark", ""],
  [0xe0000, 0xe007f, "Tag character (hidden text)", ""],
  [0x00a0, 0x00a0, "No-break space", " "],
  [0x202f, 0x202f, "Narrow no-break space", " "],
  [0x2000, 0x200a, "Typographic space", " "],
  [0x205f, 0x205f, "Medium mathematical space", " "],
  [0x3000, 0x3000, "Ideographic space", " "],
  [0x2028, 0x2029, "Line/paragraph separator", "\n"],
];
/** Removes invisible characters and turns odd spaces into normal ones; keepEmojiJoiners keeps ZWJ inside emoji. */
export function cleanInvisible(text: string, o: { keepEmojiJoiners?: boolean; fixSpaces?: boolean } = {}) {
  const counts = new Map<string, number>();
  const chars = [...text];
  const out: string[] = [];
  const isPic = (s?: string) => !!s && /\p{Extended_Pictographic}/u.test(s);
  chars.forEach((c, i) => {
    const code = c.codePointAt(0)!;
    const hit = INVISIBLE.find(([a, b]) => code >= a && code <= b);
    if (!hit) { out.push(c); return; }
    const [, , name, rep] = hit;
    if (code === 0x200d && o.keepEmojiJoiners) {
      const prev = chars[i - 1] === cp(0xfe0f) ? chars[i - 2] : chars[i - 1];
      if (isPic(prev) && isPic(chars[i + 1])) { out.push(c); return; }
    }
    if (rep === " " && o.fixSpaces === false) { out.push(c); return; }
    counts.set(name, (counts.get(name) ?? 0) + 1);
    out.push(rep);
  });
  return { out: out.join(""), counts: [...counts.entries()].sort((a, b) => b[1] - a[1]), total: [...counts.values()].reduce((s, n) => s + n, 0) };
}

// ---------- Devanagari to Latin ----------
const V_IND: Record<string, string> = { "अ": "a", "आ": "ā", "इ": "i", "ई": "ī", "उ": "u", "ऊ": "ū", "ऋ": "ṛ", "ॠ": "ṝ", "ऌ": "ḷ", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऍ": "ê", "ऑ": "ô" };
const MATRA: Record<string, string> = { "ा": "ā", "ि": "i", "ी": "ī", "ु": "u", "ू": "ū", "ृ": "ṛ", "ॄ": "ṝ", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॅ": "ê", "ॉ": "ô" };
const CONS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ṅ", "च": "c", "छ": "ch", "ज": "j", "झ": "jh", "ञ": "ñ",
  "ट": "ṭ", "ठ": "ṭh", "ड": "ḍ", "ढ": "ḍh", "ण": "ṇ", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "ś", "ष": "ṣ", "स": "s", "ह": "h", "ळ": "ḷ",
};
const NUKTA: Record<string, string> = { "क": "q", "ख": "ḵh", "ग": "ġ", "ज": "z", "ड": "ṛ", "ढ": "ṛh", "फ": "f", "य": "ẏ" };
const NUKTA_MARK = cp(0x93c);
const SIMPLE: [RegExp, string][] = [
  [/ch/g, "chh"], [/c(?!hh)/g, "ch"], [/ā/g, "aa"], [/ī/g, "ee"], [/ū/g, "oo"], [/ṛh/g, "rh"], [/ṝ|ṛ/g, "ri"],
  [/ṅ|ñ|ṇ/g, "n"], [/ṭ/g, "t"], [/ḍ/g, "d"], [/ś|ṣ/g, "sh"], [/ḷ/g, "l"], [/ṁ/g, "n"], [/m̐/g, "n"], [/ḥ/g, "h"],
  // People write a word-final long a as one letter: mera, kya, Asha.
  [/(?<=[a-z]{2})aa(?![a-z])/g, "a"],
  [/ḵ/g, "k"], [/ġ/g, "g"], [/ẏ/g, "y"], [/ê/g, "e"], [/ô/g, "o"],
];

/**
 * Devanagari (Hindi, Marathi, Nepali, Sanskrit) to Latin. "iso" keeps diacritics (ISO 15919 style); "simple" gives
 * easy spelling (aa, ee, sh, ch). Hindi mode drops the silent final "a" of words (कमल → kamal).
 */
export function devanagariToLatin(input: string, o: { style?: "iso" | "simple"; hindi?: boolean } = {}): string {
  const chars = [...input.normalize("NFD")];
  let out = "", pending = false, aksharas = 0;
  const flush = (wordEnd: boolean) => {
    if (pending && !(wordEnd && o.hindi && aksharas > 1)) out += "a";
    pending = false;
  };
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (CONS[c]) {
      flush(false);
      const nukta = chars[i + 1] === NUKTA_MARK;
      out += nukta ? (NUKTA[c] ?? CONS[c]) : CONS[c];
      if (nukta) i++;
      pending = true;
      aksharas++;
    } else if (MATRA[c]) { out += MATRA[c]; pending = false; }
    else if (c === "्") pending = false;
    else if (c === "ं" || c === "ँ" || c === "ः") { flush(false); out += c === "ं" ? "ṁ" : c === "ँ" ? "m̐" : "ḥ"; }
    else if (V_IND[c]) { flush(false); out += V_IND[c]; aksharas++; }
    else if (c === "ॐ") { flush(false); out += "oṁ"; }
    else if (c === "ऽ") { flush(false); out += "'"; }
    else if (c === "।" || c === "॥") { flush(true); out += c === "।" ? "." : ".."; aksharas = 0; }
    else if (c >= "०" && c <= "९") { flush(true); out += String(c.charCodeAt(0) - 0x966); aksharas = 0; }
    else if (c === NUKTA_MARK) { /* stray nukta */ }
    else { flush(true); out += c; aksharas = 0; }
  }
  flush(true);
  if (o.style === "simple") for (const [re, rep] of SIMPLE) out = out.replace(re, rep);
  return out.normalize("NFC");
}

// ---------- Extractors ----------
export type ExtractKind = "emails" | "urls" | "numbers" | "phones" | "hashtags" | "mentions";
const PATTERNS: Record<ExtractKind, RegExp> = {
  emails: /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu,
  urls: /\b(?:https?:\/\/|www\.)[^\s<>"'()]*[^\s<>"'().,;:!?]/gi,
  numbers: /(?<![\p{L}\d.,])-?\d{1,3}(?:,\d{2,3})+(?:\.\d+)?(?!\d|,\d)|(?<![\p{L}\d.,])-?\d+(?:\.\d+)?(?![\d])/gu,
  phones: /(?<![\w+])(?:\+\d{1,3}[\s.-]?)?(?:\(\d{1,4}\)[\s.-]?)?\d{2,5}(?:[\s.-]?\d{2,5}){1,4}(?!\w)/g,
  hashtags: /(?<![\p{L}\p{N}_&])#[\p{L}\p{N}_]+/gu,
  mentions: /(?<![\p{L}\p{N}_@.])@[\p{L}\p{N}_.]*[\p{L}\p{N}_]/gu,
};
export function extract(text: string, kind: ExtractKind, o: { unique?: boolean; sort?: boolean; lower?: boolean } = {}): string[] {
  let found = [...text.matchAll(PATTERNS[kind])].map((m) => m[0].trim());
  if (kind === "phones") found = found.filter((p) => { const d = p.replace(/\D/g, "").length; return d >= 7 && d <= 15; });
  if (o.lower) found = found.map((s) => s.toLowerCase());
  if (o.unique) found = [...new Set(found)];
  if (o.sort) {
    const n = (s: string) => parseFloat(s.replace(/,/g, ""));
    found = [...found].sort((a, b) => (kind === "numbers" ? n(a) - n(b) : a.localeCompare(b)));
  }
  return found;
}

// ---------- Wrap and chunk ----------
/** Wraps each paragraph to `width` characters; words longer than the width are split only if breakWords is set. */
export function wrapText(text: string, width: number, o: { breakWords?: boolean } = {}): string {
  const w = Math.max(1, Math.floor(width));
  const len = (s: string) => [...s].length;
  return text.split("\n").map((para) => {
    if (!para.trim()) return para;
    const lead = para.match(/^\s*/)![0];
    const lines: string[] = [];
    let cur = "";
    for (let word of para.trim().split(/\s+/)) {
      while (o.breakWords && len(word) > w) {
        if (cur) { lines.push(cur); cur = ""; }
        lines.push([...word].slice(0, w).join(""));
        word = [...word].slice(w).join("");
      }
      if (!word) continue;
      if (!cur) cur = word;
      else if (len(cur) + 1 + len(word) <= w) cur += ` ${word}`;
      else { lines.push(cur); cur = word; }
    }
    if (cur) lines.push(cur);
    return lines.map((l) => lead + l).join("\n");
  }).join("\n");
}

/** Splits text into parts of at most `size` characters (breaking at spaces when possible), words or lines. */
export function chunkText(text: string, by: "chars" | "words" | "lines", size: number): string[] {
  const n = Math.max(1, Math.floor(size));
  if (by === "lines") {
    const ls = text.split("\n");
    return Array.from({ length: Math.ceil(ls.length / n) }, (_, i) => ls.slice(i * n, i * n + n).join("\n"));
  }
  if (by === "words") {
    const ws = text.trim().split(/\s+/).filter(Boolean);
    return Array.from({ length: Math.ceil(ws.length / n) }, (_, i) => ws.slice(i * n, i * n + n).join(" "));
  }
  const parts: string[] = [];
  let rest = [...text.trim()];
  while (rest.length > n) {
    let cut = -1;
    for (let i = n; i > n / 2; i--) if (/\s/.test(rest[i])) { cut = i; break; }
    if (cut < 0) cut = n;
    parts.push(rest.slice(0, cut).join("").trimEnd());
    rest = [...rest.slice(cut).join("").trimStart()];
  }
  if (rest.length) parts.push(rest.join(""));
  return parts;
}
