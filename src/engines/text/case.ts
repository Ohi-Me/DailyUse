export const CASES = [
  { id: "upper", label: "UPPER CASE" },
  { id: "lower", label: "lower case" },
  { id: "title", label: "Title Case" },
  { id: "sentence", label: "Sentence case" },
  { id: "camel", label: "camelCase" },
  { id: "pascal", label: "PascalCase" },
  { id: "snake", label: "snake_case" },
  { id: "kebab", label: "kebab-case" },
  { id: "constant", label: "CONSTANT_CASE" },
  { id: "inverse", label: "iNVERSE cASE" },
] as const;

export type CaseId = (typeof CASES)[number]["id"];

const SMALL_WORDS = new Set(
  "a an the and but or nor for so yet as at by in of off on per to up via vs v".split(" "),
);

const WORD_RE = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

function capitalize(word: string): string {
  const first = Array.from(word)[0] ?? "";
  return first.toLocaleUpperCase() + word.slice(first.length);
}

function titleCase(text: string): string {
  // If the text has no lower-case letters at all, treat it as shouting and lower it first.
  const base = /\p{Ll}/u.test(text) ? text : text.toLocaleLowerCase();
  return base
    .split(/(\r?\n)/)
    .map((line) => {
      const matches = [...line.matchAll(WORD_RE)];
      if (!matches.length) return line;
      let out = "";
      let last = 0;
      matches.forEach((m, i) => {
        const word = m[0];
        const isEdge = i === 0 || i === matches.length - 1;
        // Start of a new phrase after : or . also gets a capital.
        const prev = line.slice(last, m.index);
        const afterBreak = /[:.!?]\s*$/.test(prev) || /[:.!?]\s*$/.test(out);
        const isAcronym = word.length > 1 && word === word.toLocaleUpperCase() && /\p{Lu}/u.test(word);
        let next: string;
        if (isAcronym) next = word;
        else if (!isEdge && !afterBreak && SMALL_WORDS.has(word.toLocaleLowerCase())) next = word.toLocaleLowerCase();
        else next = capitalize(word.toLocaleLowerCase());
        out += prev + next;
        last = m.index + word.length;
      });
      return out + line.slice(last);
    })
    .join("");
}

function sentenceCase(text: string): string {
  const lower = text.toLocaleLowerCase();
  return lower.replace(/(^\s*|[.!?।]\s+|\n\s*)(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toLocaleUpperCase());
}

/** Split identifiers and phrases into lower-case words: "parseHTMLString v2" → [parse, html, string, v2]. */
export function splitWords(text: string): string[] {
  return text
    .replace(/(\p{Ll}|\p{N})(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => w.toLocaleLowerCase());
}

function perLine(text: string, fn: (words: string[]) => string): string {
  return text
    .split(/(\r?\n)/)
    .map((line) => (/\r?\n/.test(line) ? line : fn(splitWords(line))))
    .join("");
}

export function convertCase(text: string, to: CaseId): string {
  switch (to) {
    case "upper":
      return text.toLocaleUpperCase();
    case "lower":
      return text.toLocaleLowerCase();
    case "title":
      return titleCase(text);
    case "sentence":
      return sentenceCase(text);
    case "camel":
      return perLine(text, (w) => w.map((x, i) => (i === 0 ? x : capitalize(x))).join(""));
    case "pascal":
      return perLine(text, (w) => w.map(capitalize).join(""));
    case "snake":
      return perLine(text, (w) => w.join("_"));
    case "kebab":
      return perLine(text, (w) => w.join("-"));
    case "constant":
      return perLine(text, (w) => w.join("_").toLocaleUpperCase());
    case "inverse":
      return Array.from(text)
        .map((ch) => (ch === ch.toLocaleUpperCase() ? ch.toLocaleLowerCase() : ch.toLocaleUpperCase()))
        .join("");
  }
}
