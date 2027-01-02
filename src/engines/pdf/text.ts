/**
 * Pure helpers for pdf.js output: turning positioned text items into reading-order lines, comparing two documents'
 * text, and converting pdf.js image objects to RGBA. No pdf.js import, so these run in unit tests.
 */
import { diffLines } from "diff";

/** The parts of a pdf.js TextItem these helpers use. transform is [a, b, c, d, x, y] in PDF points. */
export interface TextPiece {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
}

/**
 * Groups text pieces into lines (top to bottom, then left to right). Pieces whose baselines are within half a
 * line height share a line; a gap wider than about a third of the font size becomes a space.
 */
export function piecesToLines(pieces: TextPiece[]): string[] {
  const items = pieces
    .filter((p) => p.str.length > 0)
    .map((p) => ({ str: p.str, x: p.transform[4], y: p.transform[5], w: p.width, h: Math.abs(p.height) || Math.abs(p.transform[3]) || 10 }));
  items.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: (typeof items)[] = [];
  for (const it of items) {
    const line = lines[lines.length - 1];
    if (line && Math.abs(line[0].y - it.y) <= Math.max(line[0].h, it.h) * 0.5) line.push(it);
    else lines.push([it]);
  }
  return lines.map((line) => {
    line.sort((a, b) => a.x - b.x);
    let out = "";
    let end = -Infinity;
    for (const it of line) {
      const gap = it.x - end;
      if (out && gap > it.h * 0.3 && !out.endsWith(" ") && !it.str.startsWith(" ")) out += " ";
      out += it.str;
      end = it.x + it.w;
    }
    return out.trimEnd();
  });
}

export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  lines: number;
}

export function textStats(text: string): TextStats {
  const words = text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’_-]*/gu)?.length ?? 0;
  return {
    words,
    characters: [...text.replace(/\n/g, "")].length,
    charactersNoSpaces: [...text.replace(/\s/g, "")].length,
    lines: text ? text.split("\n").filter((l) => l.trim()).length : 0,
  };
}

/** Joins per-page lines into one text, optionally with "--- Page N ---" markers. */
export function joinPages(pages: string[][], markers: boolean): string {
  return pages
    .map((lines, i) => (markers ? `--- Page ${i + 1} ---\n` : "") + lines.join("\n"))
    .join("\n\n")
    .trim();
}

export interface TextComparison {
  report: string;
  added: number;
  removed: number;
  same: number;
  identical: boolean;
}

const normalise = (t: string, ignoreSpace: boolean, ignoreCase: boolean) =>
  t
    .split("\n")
    .map((l) => (ignoreSpace ? l.replace(/\s+/g, " ").trim() : l))
    .map((l) => (ignoreCase ? l.toLowerCase() : l))
    .filter((l) => !ignoreSpace || l)
    .join("\n") + "\n";

/** Line-by-line comparison: "+ " added in the second text, "- " removed from the first, "  " unchanged context. */
export function compareTexts(a: string, b: string, o: { ignoreSpace?: boolean; ignoreCase?: boolean; context?: number } = {}): TextComparison {
  const parts = diffLines(normalise(a, !!o.ignoreSpace, !!o.ignoreCase), normalise(b, !!o.ignoreSpace, !!o.ignoreCase));
  const ctx = o.context ?? 2;
  let added = 0;
  let removed = 0;
  let same = 0;
  const out: string[] = [];
  parts.forEach((p, i) => {
    const lines = p.value.replace(/\n$/, "").split("\n");
    if (p.added) {
      added += lines.length;
      out.push(...lines.map((l) => `+ ${l}`));
    } else if (p.removed) {
      removed += lines.length;
      out.push(...lines.map((l) => `- ${l}`));
    } else {
      same += lines.length;
      const head = i > 0 ? lines.slice(0, ctx) : [];
      const tail = i < parts.length - 1 ? lines.slice(Math.max(head.length, lines.length - ctx)) : [];
      out.push(...head.map((l) => `  ${l}`));
      const hidden = lines.length - head.length - tail.length;
      if (hidden > 0) out.push(`  … ${hidden} unchanged line${hidden === 1 ? "" : "s"} …`);
      out.push(...tail.map((l) => `  ${l}`));
    }
  });
  return { report: out.join("\n"), added, removed, same, identical: added === 0 && removed === 0 };
}

/** pdf.js ImageKind values. */
export const IMAGE_KIND = { GRAYSCALE_1BPP: 1, RGB_24BPP: 2, RGBA_32BPP: 3 } as const;

/** Converts raw pdf.js image data (1-bit grey, RGB or RGBA) to RGBA pixels. */
export function toRgba(data: Uint8Array | Uint8ClampedArray, width: number, height: number, kind: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(width * height * 4);
  if (kind === IMAGE_KIND.RGBA_32BPP) {
    out.set(data.subarray(0, out.length));
    return out;
  }
  if (kind === IMAGE_KIND.RGB_24BPP) {
    for (let i = 0, j = 0; j < out.length; i += 3, j += 4) {
      out[j] = data[i];
      out[j + 1] = data[i + 1];
      out[j + 2] = data[i + 2];
      out[j + 3] = 255;
    }
    return out;
  }
  // 1 bit per pixel, rows padded to whole bytes; a set bit is white.
  const rowBytes = Math.ceil(width / 8);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const bit = (data[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1;
      const j = (y * width + x) * 4;
      out[j] = out[j + 1] = out[j + 2] = bit ? 255 : 0;
      out[j + 3] = 255;
    }
  }
  return out;
}

/** Render scale (pixels per PDF point) for a DPI, reduced if needed so the page stays under maxPixels. */
export function renderScale(widthPt: number, heightPt: number, dpi: number, maxPixels = 40_000_000): number {
  const want = Math.max(0.1, dpi / 72);
  return widthPt * want * heightPt * want > maxPixels ? Math.sqrt(maxPixels / (widthPt * heightPt)) : want;
}
