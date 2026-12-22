import { lengthUnitFromAlias, type LengthUnitId } from "@/engines/convert/length";

/** Normalise a raw query: Unicode NFKC, lowercase, arrows and "2" become "to". */
export function normalizeQuery(raw: string): string {
  return raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[→⇒]|->|=>/g, " to ")
    .replace(/\b([a-z]{2,5})2([a-z]{2,5})\b/g, "$1 to $2") // json2csv → json to csv
    .replace(/\.(?=[a-z]{2,5}\b)/g, " ") // ".pdf" → "pdf"
    .replace(/[^\p{L}\p{N}%.\s'"]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface QueryIntent {
  /** Target file size in bytes, e.g. "50kb" → 51,200. */
  targetBytes?: number;
  /** Canonical size label for URL presets, e.g. "50kb". */
  targetLabel?: string;
  /** Format pair, e.g. { from: "heic", to: "jpg" }. */
  formatPair?: { from: string; to: string };
  /** Unit pair for converters, e.g. { from: "cm", to: "in" }. */
  lengthPair?: { from: LengthUnitId; to: LengthUnitId };
  /** Query with intent phrases removed, ready for full-text search. */
  rest: string;
}

const SIZE_RE = /(\d+(?:\.\d+)?)\s*(kb|kib|k|mb|mib|m)\b/;
const PAIR_RE = /\b([a-z0-9]+(?: [a-z0-9]+)?) to ([a-z0-9]+(?: [a-z0-9]+)?)\b/;

export function parseSize(text: string): { bytes: number; label: string } | undefined {
  const m = SIZE_RE.exec(text);
  if (!m) return undefined;
  const n = Number(m[1]);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const isMb = m[2].startsWith("m");
  const bytes = Math.round(n * (isMb ? 1024 * 1024 : 1024));
  return { bytes, label: `${n}${isMb ? "mb" : "kb"}` };
}

export function detectIntent(normalized: string, knownFormats: Set<string>): QueryIntent {
  let rest = normalized;
  const intent: QueryIntent = { rest };

  const size = parseSize(rest);
  if (size) {
    intent.targetBytes = size.bytes;
    intent.targetLabel = size.label;
    rest = rest.replace(SIZE_RE, " ").trim();
  }

  const pair = PAIR_RE.exec(rest);
  if (pair) {
    const [from, to] = [pair[1], pair[2]];
    const lf = lengthUnitFromAlias(from.split(" ").at(-1)!) ?? lengthUnitFromAlias(from);
    const lt = lengthUnitFromAlias(to.split(" ")[0]) ?? lengthUnitFromAlias(to);
    // Single letters like "m" or "in" are too ambiguous unless both sides are units.
    if (lf && lt && lf !== lt) {
      intent.lengthPair = { from: lf, to: lt };
    } else {
      const ff = from.split(" ").at(-1)!;
      const ft = to.split(" ")[0];
      if (knownFormats.has(ff) && knownFormats.has(ft) && ff !== ft) intent.formatPair = { from: ff, to: ft };
    }
  }

  intent.rest = rest;
  return intent;
}
