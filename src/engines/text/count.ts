export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingMinutes: number;
  speakingMinutes: number;
}

export const READING_WPM = 238;
export const SPEAKING_WPM = 140;

// Scripts written without spaces: count each character as a word.
const NO_SPACE_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/gu;
// A word: letters/numbers/marks, joined by inner hyphens or apostrophes (well-known, don't).
const WORD = /[\p{L}\p{N}\p{M}]+(?:[-'’][\p{L}\p{N}\p{M}]+)*/gu;

const graphemes =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : undefined;

function countGraphemes(text: string): number {
  if (!graphemes) return Array.from(text).length;
  let n = 0;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only the count matters
  for (const _ of graphemes.segment(text)) n++;
  return n;
}

export function countWords(text: string): number {
  const spaced = text.replace(NO_SPACE_SCRIPT, (ch) => ` ${ch} `);
  return spaced.match(WORD)?.length ?? 0;
}

export function analyzeText(text: string): TextStats {
  const words = countWords(text);
  const trimmed = text.trim();
  const sentences = trimmed
    ? trimmed.split(/(?<=[.!?।。！？])\s+|[\r\n]+/u).filter((s) => /[\p{L}\p{N}]/u.test(s)).length
    : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  const lines = text ? text.split(/\r\n|\r|\n/).length : 0;
  return {
    words,
    characters: countGraphemes(text),
    charactersNoSpaces: countGraphemes(text.replace(/\s+/g, "")),
    sentences,
    paragraphs,
    lines,
    readingMinutes: words / READING_WPM,
    speakingMinutes: words / SPEAKING_WPM,
  };
}
