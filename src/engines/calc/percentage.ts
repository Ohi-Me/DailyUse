export type PercentageMode = "percent-of" | "what-percent" | "change";

export interface PercentageResult {
  value: number;
  /** Human-readable working, e.g. "15 × 200 ÷ 100". */
  steps: string[];
}

/** Rounds away binary floating-point noise (0.1 + 0.2 → 0.3) without hiding real precision. */
export function clean(n: number): number {
  return Number.parseFloat(n.toPrecision(12));
}

export function calcPercentage(
  mode: PercentageMode,
  a: number,
  b: number,
): PercentageResult | { error: string } {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return { error: "Enter two numbers" };
  switch (mode) {
    case "percent-of": {
      const value = clean((a * b) / 100);
      return { value, steps: [`${a}% of ${b} = ${a} × ${b} ÷ 100`, `= ${value}`] };
    }
    case "what-percent": {
      if (b === 0) return { error: "The second number cannot be zero" };
      const value = clean((a / b) * 100);
      return { value, steps: [`${a} ÷ ${b} × 100`, `= ${value}%`] };
    }
    case "change": {
      if (a === 0) return { error: "The starting value cannot be zero" };
      const value = clean(((b - a) / Math.abs(a)) * 100);
      return {
        value,
        steps: [`(${b} − ${a}) ÷ ${Math.abs(a)} × 100`, `= ${value}% ${value >= 0 ? "increase" : "decrease"}`],
      };
    }
  }
}
