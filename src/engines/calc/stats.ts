/** Lists of numbers, attendance, grades and number bases. */

export function parseNumberList(text: string): { values: number[]; bad: string[] } {
  const values: number[] = [];
  const bad: string[] = [];
  for (const part of text.split(/[\s,;]+/).filter(Boolean)) {
    const n = Number(part);
    if (Number.isFinite(n)) values.push(n);
    else bad.push(part);
  }
  return { values, bad };
}

export function describe(values: number[]) {
  const n = values.length;
  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  const top = Math.max(...counts.values());
  const modes = top > 1 ? [...counts].filter(([, c]) => c === top).map(([v]) => v) : [];
  const sq = values.reduce((a, v) => a + (v - mean) ** 2, 0);
  return {
    count: n,
    sum,
    mean,
    median,
    modes,
    min: sorted[0],
    max: sorted[n - 1],
    range: sorted[n - 1] - sorted[0],
    sdPopulation: Math.sqrt(sq / n),
    sdSample: n > 1 ? Math.sqrt(sq / (n - 1)) : Number.NaN,
  };
}

/** Current attendance, classes needed to reach the target, or classes that can still be missed. */
export function attendance(attended: number, total: number, requiredPct: number) {
  const r = requiredPct / 100;
  const pct = (attended / total) * 100;
  const needed = pct >= requiredPct || r >= 1 ? 0 : Math.ceil((r * total - attended) / (1 - r));
  const canMiss = pct < requiredPct || r <= 0 ? 0 : Math.floor(attended / r - total);
  return { pct, needed, canMiss };
}

// ---------------------------------------------------------------- number bases

const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";

/** Parses an integer in base 2–36 exactly (BigInt), allowing a leading minus and 0x/0b/0o prefixes. */
export function parseInBase(input: string, base: number): bigint {
  let s = input.trim().toLowerCase().replace(/[\s_]/g, "");
  const negative = s.startsWith("-");
  if (negative) s = s.slice(1);
  const prefix = { 16: "0x", 2: "0b", 8: "0o" }[base as 2 | 8 | 16];
  if (prefix && s.startsWith(prefix)) s = s.slice(2);
  if (!s) throw new Error("Enter a number");
  let value = BigInt(0);
  const b = BigInt(base);
  for (const ch of s) {
    const d = DIGITS.indexOf(ch);
    if (d < 0 || d >= base) throw new Error(`"${ch}" is not a valid digit in base ${base}`);
    value = value * b + BigInt(d);
  }
  return negative ? -value : value;
}

export function toBase(value: bigint, base: number): string {
  return value.toString(base);
}
