/** Maths and study calculators built on the expression compiler: graph plotter, integral, derivative, equation
 * solver and value table, plus final grade, significant figures, modulo, Bayes, expected value and Fibonacci.
 * Merged by ./calculators.ts. */
import { compile, derivative, ExprError, integrate, plotSvg, roots } from "@/engines/calc/expr";
import { num, type FieldDef } from "../parts/fields";
import type { CalcConfig, CalcResult, CalcStat } from "../templates/calc-types";

type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, ...extra });
export const textF = (id: string, label: string, def: string, hint?: string): FieldDef => ({ id, label, kind: "text", default: def, hint, mono: true, width: "full" } as FieldDef);
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});

export const HINT = "Use x, + − * / ^, sin cos tan, sqrt, ln, log, abs, exp, pi, e. 2x and x(x+1) work. Angles are in radians.";
/** Short, readable number: up to 10 significant digits, no trailing zeros, scientific for very big or small values. */
export const nice = (v: number) => {
  if (!Number.isFinite(v)) return Number.isNaN(v) ? "undefined" : v > 0 ? "∞" : "−∞";
  if (v !== 0 && (Math.abs(v) >= 1e12 || Math.abs(v) < 1e-6)) return v.toExponential(6).replace(/\.?0+e/, "e");
  return String(Number(v.toPrecision(10)));
};
export const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
export const graph = (svg: string, label: string): CalcResult["preview"] => ({ style: { backgroundImage: svgUrl(svg), backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center", aspectRatio: "8 / 5", borderRadius: "0.5rem" }, text: label, wide: true });
export function tryCompile(src: string | undefined): { f?: (x: number) => number; error?: string } {
  if (!src?.trim()) return {};
  try { return { f: compile(src) }; } catch (e) { return { error: e instanceof ExprError ? e.message : "Can't read that expression." }; }
}
export const COLORS = ["#2563eb", "#e11d48", "#16a34a"];

export const CALC_CONFIGS_GRAPHING: Record<string, CalcConfig> = {
  "calculators.graph-plotter": {
    fields: [textF("f1", "y =", "x^2 - 2", HINT), textF("f2", "Second function (optional)", "sin(2x) * 3"), textF("f3", "Third function (optional)", ""), numF("x0", "x from", "-5"), numF("x1", "x to", "5")],
    compute: (v) => {
      const fns = [v.f1, v.f2, v.f3].map(tryCompile);
      const bad = fns.find((r) => r.error);
      if (bad) return { error: bad.error! };
      const list = fns.map((r, i) => ({ f: r.f, color: COLORS[i], src: [v.f1, v.f2, v.f3][i] })).filter((r) => r.f) as { f: (x: number) => number; color: string; src: string }[];
      const x0 = num(v.x0), x1 = num(v.x1);
      if (!list.length || !(x1 > x0)) return null;
      const { svg } = plotSvg(list, x0, x1);
      const xs = Array.from({ length: 11 }, (_, i) => x0 + ((x1 - x0) * i) / 10);
      return {
        stats: list.map((l, i): CalcStat => { const z = roots(l.f, x0, x1); return { label: `${["Blue", "Red", "Green"][i]}: y = ${l.src} crosses zero at`, value: z.length ? z.slice(0, 6).map(nice).join(", ") + (z.length > 6 ? ` … (${z.length})` : "") : "nowhere in this range" }; }),
        preview: graph(svg, `Graph of ${list.map((l) => l.src).join(", ")}`),
        swatches: list.map((l, i) => ({ label: `${["Blue", "Red", "Green"][i]}: ${l.src}`, color: l.color })),
        table: { caption: "Values", head: ["x", ...list.map((l) => `y = ${l.src}`)], rows: xs.map((x) => [nice(x), ...list.map((l) => nice(l.f(x)))]) },
      };
    },
  },
  "calculators.definite-integral": {
    fields: [textF("f", "Integrate f(x) =", "x^2 + 1", HINT), numF("a", "From x =", "0"), numF("b", "To x =", "3")],
    compute: (v) => {
      const { f, error } = tryCompile(v.f);
      if (error) return { error };
      const a = num(v.a), b = num(v.b);
      if (!f || !Number.isFinite(a) || !Number.isFinite(b) || a === b) return null;
      const val = integrate(f, a, b), area = integrate((x) => Math.abs(f(x)), a, b);
      if (!Number.isFinite(val)) return { error: "The integral doesn't converge on this range (the function blows up)." };
      const lo = Math.min(a, b), hi = Math.max(a, b), pad = (hi - lo) * 0.15;
      return {
        stats: [{ label: `∫ from ${nice(a)} to ${nice(b)}`, value: nice(val), big: true, copy: true }, { label: "Total area (counting below the axis as positive)", value: nice(area) }, { label: "Average value of f", value: nice(val / (b - a)) }],
        preview: graph(plotSvg([{ f, color: COLORS[0] }, { f: (x) => (x >= lo && x <= hi ? 0 : NaN), color: "#f59e0b" }], lo - pad, hi + pad).svg, `Graph of ${v.f}`),
        note: "Worked out numerically with Simpson's rule (2,000 steps), accurate to many decimal places for smooth functions. The orange line marks the range.",
      };
    },
  },
  "calculators.derivative": {
    fields: [textF("f", "f(x) =", "x^3 - 2x", HINT), numF("x", "At x =", "2")],
    compute: (v) => {
      const { f, error } = tryCompile(v.f);
      if (error) return { error };
      const x = num(v.x);
      if (!f || !Number.isFinite(x)) return null;
      const y = f(x), { d1, d2 } = derivative(f, x);
      if (!Number.isFinite(y) || !Number.isFinite(d1)) return { error: "f isn't defined or smooth at that point." };
      const c = y - d1 * x;
      const tangent = (t: number) => d1 * t + c;
      return {
        stats: [{ label: `f′(${nice(x)}) (slope)`, value: nice(+d1.toPrecision(8)), big: true, copy: true }, { label: `f(${nice(x)})`, value: nice(y) }, { label: "f″ (curvature)", value: nice(+d2.toPrecision(5)) }, { label: "Tangent line", value: `y = ${nice(+d1.toPrecision(8))}x ${c < 0 ? "−" : "+"} ${nice(Math.abs(+c.toPrecision(8)))}`, copy: true }, { label: "Shape here", value: Math.abs(d2) < 1e-4 ? "Straight / inflection" : d2 > 0 ? "Curving up (∪)" : "Curving down (∩)" }],
        preview: graph(plotSvg([{ f, color: COLORS[0] }, { f: tangent, color: COLORS[1] }], x - 4, x + 4).svg, `Graph of ${v.f} with its tangent`),
        note: "Numerical derivative by central differences, shown with the tangent line in red.",
      };
    },
  },
  "calculators.equation-solver": {
    fields: [textF("l", "Left side", "x^3", HINT), textF("r", "Right side", "2x + 4"), numF("x0", "Search from x =", "-10"), numF("x1", "to x =", "10")],
    compute: (v) => {
      const L = tryCompile(v.l), R = tryCompile(v.r || "0");
      if (L.error || R.error) return { error: (L.error ?? R.error)! };
      const x0 = num(v.x0), x1 = num(v.x1);
      if (!L.f || !R.f || !(x1 > x0)) return null;
      const g = (x: number) => L.f!(x) - R.f!(x);
      const z = roots(g, x0, x1);
      return {
        stats: [{ label: z.length === 1 ? "Solution" : "Solutions", value: z.length ? z.map((r) => `x = ${nice(+r.toPrecision(10))}`).join(", ") : "None in this range", big: true, copy: true }, { label: "Number found", value: z.length }],
        preview: graph(plotSvg([{ f: L.f, color: COLORS[0] }, { f: R.f, color: COLORS[1] }], x0, x1).svg, "Both sides plotted"),
        table: z.length ? { caption: "Check", head: ["x", "Left side", "Right side"], rows: z.map((r) => [nice(+r.toPrecision(10)), nice(L.f!(r)), nice(R.f!(r))]) } : undefined,
        note: "Finds real solutions where the two sides cross (blue = left, red = right). Solutions that only touch without crossing, like x² = 0, may be missed; widen or shift the range to search elsewhere.",
      };
    },
  },
  "calculators.function-table": {
    fields: [textF("f", "f(x) =", "2x^2 - 3x + 1", HINT), numF("start", "Start x", "-3"), numF("end", "End x", "3"), numF("step", "Step", "0.5", { min: 0 })],
    compute: (v) => {
      const { f, error } = tryCompile(v.f);
      if (error) return { error };
      const s = num(v.start), e = num(v.end), st = num(v.step);
      if (!f || !(st > 0) || !(e >= s)) return null;
      const n = Math.floor((e - s) / st + 1e-9) + 1;
      if (n > 1000) return { error: "That's more than 1,000 rows. Use a bigger step." };
      const rows = Array.from({ length: n }, (_, i) => { const x = +(s + i * st).toPrecision(12); return [nice(x), nice(f(x))]; });
      return { stats: [{ label: "Rows", value: n }], table: { caption: `Values of ${v.f}`, head: ["x", "f(x)"], rows } };
    },
  },
  "calculators.final-grade": {
    fields: [numF("current", "Your grade so far", "78", { suffix: "%", min: 0, max: 100 }), numF("weight", "Final exam weight", "40", { suffix: "%", min: 1, max: 100 }), numF("target", "Grade you want overall", "80", { suffix: "%", min: 0, max: 100 })],
    compute: (v) => {
      const c = num(v.current), w = num(v.weight) / 100, t = num(v.target);
      if (![c, t].every(Number.isFinite) || !(w > 0 && w <= 1)) return null;
      const need = (t - c * (1 - w)) / w;
      const rows = [50, 60, 70, 80, 90, 100].map((score) => [`${score}%`, `${(c * (1 - w) + score * w).toFixed(1)}%`]);
      return {
        stats: [{ label: "You need on the final", value: need <= 0 ? "Already there" : `${need.toFixed(1)}%`, big: true, tone: need > 100 ? "bad" : need > 85 ? "warn" : "good" }, { label: "If you score 0 on the final", value: `${(c * (1 - w)).toFixed(1)}%` }, { label: "Best possible overall", value: `${(c * (1 - w) + 100 * w).toFixed(1)}%` }],
        table: { caption: "Overall grade for each final score", head: ["Final score", "Overall"], rows },
        note: need > 100 ? "Over 100% isn't possible here; aim for the best score you can and check for extra credit." : undefined,
      };
    },
  },
  "calculators.significant-figures": {
    fields: [textF("n", "Number", "0.0045060"), numF("to", "Round to (significant figures)", "3", { min: 1, max: 20 })],
    compute: (v) => {
      const raw = (v.n ?? "").trim().replace(/[,\s_]/g, "");
      const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(raw);
      if (!raw || !m || !(m[2] || m[3])) return raw ? { error: "Type a plain number like 0.00450 or 1.20e5." } : null;
      const int = m[2] ?? "", frac = m[3] ?? "", hasDot = raw.includes(".");
      const digits = (int + frac).replace(/^0+/, "");
      let count: number, ambiguous = false;
      if (!digits) count = hasDot ? Math.max(1, frac.length) : 1;
      else if (hasDot) count = digits.length;
      else { const trimmed = digits.replace(/0+$/, ""); count = trimmed.length; ambiguous = trimmed.length !== digits.length; }
      const value = Number(raw), to = Math.round(num(v.to));
      const rounded = value === 0 ? "0" : Number(value.toPrecision(to)).toString();
      const exact = value.toPrecision(to);
      return {
        stats: [{ label: "Significant figures", value: count, big: true }, { label: `Rounded to ${to} s.f.`, value: exact.includes("e") ? rounded : exact, big: true, copy: true }, { label: "Scientific notation", value: value.toExponential(Math.max(0, to - 1)).replace("e+", " × 10^").replace("e-", " × 10^-"), copy: true }],
        note: ambiguous ? "Trailing zeros in a whole number without a decimal point (like 1500) are ambiguous; they are not counted here. Write 1500. or 1.500 × 10³ to show they matter." : "Leading zeros never count; zeros between digits and trailing zeros after a decimal point do.",
      };
    },
  },
  "calculators.modulo": {
    fields: [numF("a", "Number (a)", "-17"), numF("n", "Divide by (n)", "5")],
    compute: (v) => {
      const a = num(v.a), n = num(v.n);
      if (!Number.isFinite(a) || !Number.isFinite(n) || n === 0) return null;
      const trunc = a % n, floorMod = ((a % n) + n) % n, euclid = ((a % Math.abs(n)) + Math.abs(n)) % Math.abs(n);
      return {
        stats: [{ label: `${nice(a)} mod ${nice(n)}`, value: nice(floorMod), big: true, copy: true }, { label: "Quotient (rounded down)", value: nice(Math.floor(a / n)) }, { label: "Remainder like JavaScript/C (%)", value: nice(trunc) }, { label: "Euclidean (always ≥ 0)", value: nice(euclid) }],
        note: `Check: ${nice(n)} × ${nice(Math.floor(a / n))} + ${nice(floorMod)} = ${nice(n * Math.floor(a / n) + floorMod)}. Languages disagree for negative numbers: Python uses the first result, JavaScript and C the % one.`,
      };
    },
  },
  "calculators.bayes": {
    fields: [numF("prior", "How common it is (base rate)", "1", { suffix: "%", min: 0, max: 100 }), numF("sens", "Chance the test is positive if true (sensitivity)", "90", { suffix: "%", min: 0, max: 100 }), numF("fpr", "Chance the test is positive if false (false-positive rate)", "9", { suffix: "%", min: 0, max: 100 })],
    compute: (v) => {
      const p = num(v.prior) / 100, s = num(v.sens) / 100, f = num(v.fpr) / 100;
      if (![p, s, f].every((x) => x >= 0 && x <= 1)) return null;
      const pos = s * p + f * (1 - p);
      if (pos === 0) return { error: "With these numbers the test is never positive." };
      const post = (s * p) / pos, negPost = (1 - s) * p / (1 - pos || 1);
      const per = 10000;
      return {
        stats: [{ label: "Chance it's true after a positive result", value: `${(post * 100).toFixed(1)}%`, big: true }, { label: "Chance it's true after a negative result", value: `${(negPost * 100).toFixed(2)}%` }, { label: "People testing positive", value: `${(pos * 100).toFixed(1)}%` }],
        table: { caption: `Out of ${per.toLocaleString("en-US")} people`, head: ["", "Test positive", "Test negative"], rows: [["Actually true", Math.round(per * p * s), Math.round(per * p * (1 - s))], ["Actually false", Math.round(per * (1 - p) * f), Math.round(per * (1 - p) * (1 - f))]] },
        note: "Bayes' theorem: when something is rare, most positives can be false alarms even with an accurate test. Educational only; ask a doctor about real test results.",
      };
    },
  },
  "calculators.expected-value": {
    fields: [{ id: "rows", label: "Outcome value and probability, one per line", kind: "textarea", default: "1000, 1%\n50, 10%\n0, 89%", rows: 6, mono: true, hint: "Probability as 0.25 or 25%. Add a cost below to see the value of playing." } as FieldDef, numF("cost", "Cost to play (optional)", "10", { min: 0 })],
    compute: (v) => {
      const rows = (v.rows ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
        const [a, b] = l.split(/\s*[,;\t]\s*|\s+/).filter(Boolean);
        const val = Number(a), pr = b?.endsWith("%") ? Number(b.slice(0, -1)) / 100 : Number(b);
        return [val, pr] as [number, number];
      });
      if (!rows.length || rows.some(([a, b]) => !Number.isFinite(a) || !Number.isFinite(b) || b < 0)) return rows.length ? { error: "Each line needs a value and a probability, like 50, 10%." } : null;
      const total = rows.reduce((s, [, p]) => s + p, 0);
      const ev = rows.reduce((s, [x, p]) => s + x * p, 0);
      const sd = Math.sqrt(rows.reduce((s, [x, p]) => s + p * (x - ev) ** 2, 0));
      const cost = num(v.cost) || 0;
      return {
        stats: [{ label: "Expected value", value: nice(+ev.toPrecision(10)), big: true }, ...(cost ? [{ label: "Expected gain after cost", value: nice(+(ev - cost).toPrecision(10)), big: true, tone: ev - cost >= 0 ? "good" : "bad" } as CalcStat] : []), { label: "Standard deviation", value: nice(+sd.toPrecision(6)) }, { label: "Probabilities add up to", value: `${+(total * 100).toFixed(4)}%`, tone: Math.abs(total - 1) < 1e-6 ? "good" : "warn" }],
        note: Math.abs(total - 1) > 1e-6 ? "Probabilities should add up to 100%; check for a missing outcome." : "The average result per play if you played many times.",
      };
    },
  },
  "calculators.fibonacci": {
    fields: [numF("n", "Term number (n)", "50", { min: 0, max: 5000 }), seg("start", "Start", [["0", "0, 1, 1, 2…"], ["1", "1, 1, 2, 3…"]])],
    compute: (v) => {
      const n = Math.round(num(v.n));
      if (!(n >= 0 && n <= 5000)) return n > 5000 ? { error: "Up to n = 5,000." } : null;
      const off = v.start === "1" ? 1 : 0;
      let a = BigInt(0), b = BigInt(1);
      const seq: bigint[] = [];
      for (let i = 0; i <= n + off; i++) { if (i >= off) seq.push(a); [a, b] = [b, a + b]; }
      const term = seq[seq.length - 1];
      const s = term.toString();
      const prev = seq.length > 1 ? seq[seq.length - 2] : BigInt(0);
      return {
        stats: [{ label: `F(${n})`, value: s.length > 60 ? `${s.slice(0, 30)}…${s.slice(-10)}` : s, big: true }, { label: "Digits", value: s.length }, ...(s.length > 60 ? [{ label: "Full value", value: s, copy: true } as CalcStat] : []), ...(prev > BigInt(0) && n > 2 ? [{ label: "Ratio to the term before", value: (Number((term * BigInt(10) ** BigInt(12)) / prev) / 1e12).toFixed(10) }] : [])],
        table: { caption: "Sequence", head: ["n", "F(n)"], rows: seq.slice(0, 40).map((x, i) => [i, x.toString()]) },
        note: "The ratio of neighbouring terms approaches the golden ratio φ ≈ 1.6180339887.",
      };
    },
  },
};
