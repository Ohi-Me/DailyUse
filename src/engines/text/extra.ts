/** Words, numerals, alphabets, ciphers and social-post helpers. Pure functions. */

// ------------------------------------------------------------------ number to words

const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
  "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function below100(n: number): string {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
}

function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ONES[h]} hundred` : "", r ? below100(r) : ""].filter(Boolean).join(" ");
}

/** Whole numbers up to 15 digits in words, using the Indian (lakh, crore) or international system. */
export function integerToWords(n: bigint, system: "indian" | "international"): string {
  const zero = BigInt(0);
  if (n === zero) return "zero";
  if (n < zero) return `minus ${integerToWords(-n, system)}`;
  const parts: string[] = [];
  const scales: [bigint, string][] =
    system === "indian"
      ? [[BigInt(10000000), "crore"], [BigInt(100000), "lakh"], [BigInt(1000), "thousand"]]
      : [[BigInt(1e12), "trillion"], [BigInt(1e9), "billion"], [BigInt(1e6), "million"], [BigInt(1000), "thousand"]];
  for (const [size, name] of scales) {
    if (n >= size) {
      const v = n / size;
      n %= size;
      // Indian: a crore count of 1,000 or more is itself spelled with lakh/thousand.
      parts.push(`${v >= BigInt(1000) ? integerToWords(v, system) : below1000(Number(v))} ${name}`);
    }
  }
  if (n > zero) parts.push(below1000(Number(n)));
  return parts.join(" ");
}

const titleCase = (s: string) => s.replace(/(^|[\s-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()).replace(/ And /g, " and ");

/** "1234.50" → words. Currency mode reads like a cheque: "Rupees … and Fifty Paise Only". */
export function numberToWords(input: string, system: "indian" | "international", currency: "none" | "inr" | "usd"): string | null {
  const m = /^\s*(-)?(\d{1,15})(?:\.(\d+))?\s*$/.exec(input.replace(/,/g, ""));
  if (!m) return null;
  const whole = integerToWords(BigInt(m[2]), system);
  const minus = m[1] ? "minus " : "";
  const frac = m[3] ?? "";
  if (currency === "none") {
    const dec = frac ? ` point ${[...frac].map((d) => ONES[+d] || "zero").join(" ")}` : "";
    const s = `${minus}${whole}${dec}`;
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const cents = Number(frac.padEnd(2, "0").slice(0, 2));
  if (currency === "inr") {
    return titleCase(`${minus}rupees ${whole}${cents ? ` and ${below100(cents)} paise` : ""} only`);
  }
  const one = m[2] === "1";
  return titleCase(`${minus}${whole} ${one ? "dollar" : "dollars"}${cents ? ` and ${below100(cents)} ${cents === 1 ? "cent" : "cents"}` : ""} only`);
}

// ------------------------------------------------------------------ Roman numerals

const ROMAN: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];

export function toRoman(n: number): string | null {
  if (!Number.isInteger(n) || n < 1 || n > 3999) return null;
  let out = "";
  for (const [v, s] of ROMAN) {
    while (n >= v) {
      out += s;
      n -= v;
    }
  }
  return out;
}

/** Strict: only canonical numerals (IIII or IC are rejected). */
export function fromRoman(s: string): number | null {
  const t = s.trim().toUpperCase();
  if (!/^[MDCLXVI]+$/.test(t)) return null;
  const val: Record<string, number> = { M: 1000, D: 500, C: 100, L: 50, X: 10, V: 5, I: 1 };
  let n = 0;
  for (let i = 0; i < t.length; i++) {
    const a = val[t[i]];
    const b = val[t[i + 1]] ?? 0;
    n += a < b ? -a : a;
  }
  return toRoman(n) === t ? n : null;
}

// ------------------------------------------------------------------ NATO alphabet

const NATO = ["Alfa", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf", "Hotel", "India", "Juliett", "Kilo", "Lima", "Mike",
  "November", "Oscar", "Papa", "Quebec", "Romeo", "Sierra", "Tango", "Uniform", "Victor", "Whiskey", "X-ray", "Yankee", "Zulu"];
const DIGITS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

export function toNato(text: string): string {
  return text
    .split("\n")
    .map((line) =>
      [...line]
        .map((c) => {
          const u = c.toUpperCase();
          if (u >= "A" && u <= "Z" && u.length === 1) return NATO[u.charCodeAt(0) - 65];
          if (c >= "0" && c <= "9") return DIGITS[+c];
          if (c === " ") return "/";
          return c.trim() ? c : "";
        })
        .filter(Boolean)
        .join(" "),
    )
    .join("\n");
}

const NATO_BACK = new Map<string, string>([
  ...NATO.map((w, i): [string, string] => [w.toLowerCase(), String.fromCharCode(65 + i)]),
  ...DIGITS.map((w, i): [string, string] => [w.toLowerCase(), String(i)]),
  ["alpha", "A"], ["juliet", "J"], ["xray", "X"], ["niner", "9"],
]);

export function fromNato(text: string): string {
  return text
    .split("\n")
    .map((line) => line.split(/\s+/).filter(Boolean).map((w) => (w === "/" ? " " : NATO_BACK.get(w.toLowerCase()) ?? w)).join(""))
    .join("\n");
}

// ------------------------------------------------------------------ ciphers

/** Vigenère: letters shift by the key's letters; other characters pass through and don't use up the key. */
export function vigenere(text: string, key: string, decode = false): string | null {
  const k = key.toUpperCase().replace(/[^A-Z]/g, "");
  if (!k) return null;
  let j = 0;
  return text.replace(/[a-z]/gi, (c) => {
    const base = c <= "Z" ? 65 : 97;
    const s = k.charCodeAt(j++ % k.length) - 65;
    return String.fromCharCode(((c.charCodeAt(0) - base + (decode ? 26 - s : s)) % 26) + base);
  });
}

export const atbash = (text: string) =>
  text.replace(/[a-z]/gi, (c) => {
    const base = c <= "Z" ? 65 : 97;
    return String.fromCharCode(base + 25 - (c.charCodeAt(0) - base));
  });

/** A1Z26: letters as numbers joined by "-", words separated by spaces. */
export const toA1z26 = (text: string) =>
  text
    .split("\n")
    .map((line) =>
      line.split(/\s+/).map((w) => [...w.toUpperCase()].filter((c) => c >= "A" && c <= "Z").map((c) => c.charCodeAt(0) - 64).join("-")).filter(Boolean).join(" "),
    )
    .join("\n");

export const fromA1z26 = (text: string) =>
  text
    .split("\n")
    .map((line) => line.split(/\s+/).filter(Boolean).map((w) => w.split(/[-,.]/).filter(Boolean).map((x) => (+x >= 1 && +x <= 26 ? String.fromCharCode(64 + +x) : "?")).join("")).join(" "))
    .join("\n");

// ------------------------------------------------------------------ Braille (Grade 1, Unicode)

const BRAILLE_LETTERS = "⠁⠃⠉⠙⠑⠋⠛⠓⠊⠚⠅⠇⠍⠝⠕⠏⠟⠗⠎⠞⠥⠧⠺⠭⠽⠵";
const BRAILLE_PUNCT: Record<string, string> = { ",": "⠂", ";": "⠆", ":": "⠒", ".": "⠲", "!": "⠖", "?": "⠦", "'": "⠄", "-": "⠤", "(": "⠐⠣", ")": "⠐⠜", '"': "⠘⠦" };

/** Uncontracted (Grade 1) English Braille with capital (⠠) and number (⠼) signs. */
export function toBraille(text: string): string {
  let out = "";
  let inNumber = false;
  for (const c of text) {
    if (c >= "0" && c <= "9") {
      if (!inNumber) out += "⠼";
      inNumber = true;
      out += BRAILLE_LETTERS[(+c + 9) % 10];
      continue;
    }
    const lower = c.toLowerCase();
    // After digits, a–j would read as numbers, so mark them as letters.
    if (inNumber && lower >= "a" && lower <= "j") out += "⠰";
    inNumber = false;
    if (lower >= "a" && lower <= "z" && lower.length === 1) out += (c !== lower ? "⠠" : "") + BRAILLE_LETTERS[lower.charCodeAt(0) - 97];
    else if (c === " ") out += "⠀";
    else out += BRAILLE_PUNCT[c] ?? c;
  }
  return out;
}

// ------------------------------------------------------------------ Unicode inspector

export interface CharInfo {
  char: string;
  code: string;
  kind: string;
  utf8: string;
  utf16: string;
  html: string;
}

const KINDS: [RegExp, string][] = [
  [/\p{Lu}/u, "Uppercase letter"], [/\p{Ll}/u, "Lowercase letter"], [/\p{L}/u, "Letter"], [/\p{Nd}/u, "Digit"], [/\p{N}/u, "Number"],
  [/\p{Extended_Pictographic}/u, "Emoji / pictograph"], [/\p{M}/u, "Combining mark"], [/\p{Zs}/u, "Space"], [/\p{P}/u, "Punctuation"],
  [/\p{S}/u, "Symbol"], [/\p{Cf}/u, "Invisible format character"], [/\p{Cc}/u, "Control character"],
];

export function inspectChars(text: string, limit = 500): CharInfo[] {
  const enc = new TextEncoder();
  return Array.from(text).slice(0, limit).map((char) => {
    const cp = char.codePointAt(0)!;
    return {
      char: /\p{Cc}|\p{Cf}|\p{Zs}/u.test(char) ? "␣" : char,
      code: `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`,
      kind: KINDS.find(([re]) => re.test(char))?.[1] ?? "Other",
      utf8: [...enc.encode(char)].map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" "),
      utf16: Array.from({ length: char.length }, (_, i) => char.charCodeAt(i).toString(16).toUpperCase().padStart(4, "0")).join(" "),
      html: `&#x${cp.toString(16).toUpperCase()};`,
    };
  });
}

// ------------------------------------------------------------------ Russian transliteration (ICAO 9303, as in passports)

const RU: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o",
  п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "ie", ы: "y", ь: "", э: "e",
  ю: "iu", я: "ia",
};

export function cyrillicToLatin(text: string): string {
  return [...text]
    .map((c) => {
      const l = c.toLowerCase();
      const t = RU[l];
      if (t === undefined) return c;
      return c === l ? t : t.charAt(0).toUpperCase() + t.slice(1);
    })
    .join("");
}

// ------------------------------------------------------------------ social posts

/** X (Twitter) weighting: links count as 23; CJK, emoji and other heavy characters count as 2. */
export function xLength(text: string): number {
  const urls = text.match(/https?:\/\/\S+/g) ?? [];
  let rest = text;
  for (const u of urls) rest = rest.replace(u, "");
  let n = urls.length * 23;
  for (const c of rest) {
    const cp = c.codePointAt(0)!;
    const light = cp <= 0x10ff || (cp >= 0x2000 && cp <= 0x200d) || (cp >= 0x2010 && cp <= 0x201f) || (cp >= 0x2032 && cp <= 0x2037);
    n += light ? 1 : 2;
  }
  return n;
}

const GSM7 = /^[@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&'()*+,\-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà^{}\\[~\]|€]*$/;
const GSM7_EXT = /[\^{}\\[~\]|€]/g;

/** SMS parts: GSM-7 allows 160 characters (153 per part when split); anything else forces UCS-2 (70 / 67). */
export function smsInfo(text: string) {
  const gsm = GSM7.test(text);
  const units = gsm ? text.length + (text.match(GSM7_EXT)?.length ?? 0) : text.length;
  const [single, multi] = gsm ? [160, 153] : [70, 67];
  return { encoding: gsm ? "GSM-7" : "Unicode (UCS-2)", units, parts: units === 0 ? 0 : units <= single ? 1 : Math.ceil(units / multi) };
}

/** Words or phrases → hashtags. Separators: commas, new lines or "#". */
export function toHashtags(text: string, style: "camel" | "lower"): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/[,\n#]+/)) {
    const words = raw.normalize("NFKC").replace(/[^\p{L}\p{M}\p{N}\s_]/gu, " ").split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    const tag = style === "lower" ? words.join("").toLowerCase() : words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
    const key = tag.toLowerCase();
    if (!seen.has(key) && !/^\d+$/.test(tag)) {
      seen.add(key);
      out.push(`#${tag}`);
    }
  }
  return out;
}

export interface Chapter {
  seconds: number;
  title: string;
}

const stamp = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

const TIME = String.raw`\(?(\d{1,2}(?::\d{1,2}){1,2})\)?`;
const TIME_FIRST = new RegExp(String.raw`^(?:[-–•*]\s*)?${TIME}\s*[-–:|]?\s*(.+)$`);
const TIME_LAST = new RegExp(String.raw`^(.+?)\s*[-–:|]?\s*${TIME}$`);

/** Parses "0:00 Intro" lines (time first or last), sorts them and checks YouTube's chapter rules. */
export function youtubeChapters(text: string): { chapters: Chapter[]; output: string; problems: string[]; bad: string[] } {
  const chapters: Chapter[] = [];
  const bad: string[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const a = TIME_FIRST.exec(line);
    const b = a ? null : TIME_LAST.exec(line);
    const time = a?.[1] ?? b?.[2];
    const title = (a?.[2] ?? b?.[1])?.trim();
    const parts = time?.split(":").map(Number) ?? [];
    if (!time || !title || parts.slice(1).some((x) => x > 59)) {
      bad.push(line);
      continue;
    }
    chapters.push({ seconds: parts.reduce((acc, x) => acc * 60 + x, 0), title });
  }
  chapters.sort((x, y) => x.seconds - y.seconds);
  const problems: string[] = [];
  if (chapters.length && chapters[0].seconds !== 0) problems.push("The first chapter must start at 0:00.");
  if (chapters.length < 3) problems.push("YouTube needs at least 3 chapters.");
  chapters.forEach((c, i) => {
    const next = chapters[i + 1];
    if (next && next.seconds - c.seconds < 10) problems.push(`“${c.title}” is shorter than 10 seconds.`);
  });
  return { chapters, output: chapters.map((c) => `${stamp(c.seconds)} ${c.title}`).join("\n"), problems, bad };
}

/** Splits text into posts of at most `limit` characters (including a " 1/n" suffix), breaking at sentence ends, then words. */
export function splitThread(text: string, limit: number, numbering: boolean): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (!words.length) return [];
  const build = (room: (i: number) => number) => {
    const posts: string[] = [];
    let cur = "";
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (!cur || next.length <= room(posts.length)) {
        cur = next;
        continue;
      }
      const cut = Math.max(cur.lastIndexOf(". "), cur.lastIndexOf("? "), cur.lastIndexOf("! "));
      if (cut > room(posts.length) * 0.6) {
        posts.push(cur.slice(0, cut + 1));
        cur = `${cur.slice(cut + 2)} ${w}`;
      } else {
        posts.push(cur);
        cur = w;
      }
    }
    if (cur) posts.push(cur);
    return posts;
  };
  if (!numbering) return build(() => limit);
  // The suffix length depends on the post count, so settle it in a few passes.
  let total = 1;
  let posts: string[] = [];
  for (let pass = 0; pass < 5; pass++) {
    const t = total;
    posts = build((i) => limit - ` ${i + 1}/${t}`.length);
    if (posts.length === total) break;
    total = posts.length;
  }
  return posts.map((p, i) => `${p} ${i + 1}/${posts.length}`);
}
