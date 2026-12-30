/**
 * Wave 3 school and college maths calculators (10th, 12th, first year).
 * Merged into CALC_CONFIGS by ./calculators.ts. Engine: src/engines/calc/algebra.ts.
 */
import {
  addM, apPosition, arithmetic, binomialExpand, cAbs, cAdd, cArg, cDiv, clean, cMul, cPow, cSub, cubic, determinant,
  diceDistribution, engineering, exactTrig, factorialBig, formatComplex, geometric, groupedStats, inverse, longDivision, multiply,
  parseClasses, parseComplex, parseLinearSystem, parseMatrix, parseNum, parseSet, parseVector, percentError, rref, sectionPoint,
  setOps, sigFigs, solveLinear, toSigFigs, trailingZeros, transpose, triangleFromPoints, trig, twoEvents, vectorInfo, type Matrix,
} from "@/engines/calc/algebra";
import { num, type FieldDef, type Values } from "../parts/fields";
import type { CalcConfig, CalcResult, CalcStat } from "../templates/calc-types";
import { sci } from "./science";

const ok = (...xs: number[]) => xs.every((x) => Number.isFinite(x));
const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);
const isInt = (...xs: number[]) => xs.every((x) => Number.isInteger(x));
type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, step: "any", ...extra });
const hinted = (f: FieldDef, hint: string): FieldDef => ({ ...f, hint });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const textF = (id: string, label: string, def: string, placeholder?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder, mono: true });
const area = (id: string, label: string, def: string, placeholder?: string, rows = 4): FieldDef => ({ id, label, kind: "textarea", default: def, placeholder, rows, mono: true });
const showIf = (f: FieldDef, when: (v: Values) => boolean): FieldDef => ({ ...f, show: when });

const q = (label: string, value: number, unit?: string, big = false): CalcStat => ({ label, value: sci(value, 6), unit, big });
const t = (label: string, value: string, big = false, copy = false): CalcStat => ({ label, value, big, copy });
const pct = (x: number) => `${sci(x * 100, 5)}%`;
const big = (b: bigint) => {
  const s = b.toString();
  return s.length > 60 ? `${s.slice(0, 20)}…${s.slice(-10)} (${s.length} digits)` : b.toLocaleString("en-US");
};
const vecS = (v: number[]) => `(${v.map((x) => sci(x, 6)).join(", ")})`;
const matTable = (caption: string, m: Matrix): NonNullable<CalcResult["table"]> => ({
  caption, head: ["", ...m[0].map((_, j) => `C${j + 1}`)], rows: m.map((r, i) => [`R${i + 1}`, ...r.map((x) => sci(clean(x), 6))]),
});

const MATRIX_OPS: [string, string][] = [
  ["det", "Determinant"], ["inv", "Inverse"], ["t", "Transpose"], ["rank", "Rank & row echelon form"], ["sq", "A² (A × A)"],
  ["mul", "A × B"], ["add", "A + B"], ["sub", "A − B"],
];
const BINARY = new Set(["mul", "add", "sub"]);

export const CALC_CONFIGS_MATHS: Record<string, CalcConfig> = {
  "calculators.matrix": {
    fields: [
      hinted(area("a", "Matrix A", "2 1 3\n0 -1 4\n1 2 0", "1 2\n3 4"), "One row per line; separate values with spaces or commas. Fractions like 1/2 work."),
      select("op", "Operation", MATRIX_OPS),
      showIf(area("b", "Matrix B", "1 0 0\n0 1 0\n0 0 1"), (v) => BINARY.has(v.op)),
    ],
    compute: (v) => {
      if (!v.a?.trim()) return null;
      const a = parseMatrix(v.a);
      if ("error" in a) return { error: `Matrix A: ${a.error}` };
      const square = a.length === a[0].length;
      const size = `${a.length} × ${a[0].length}`;
      if (BINARY.has(v.op)) {
        const b = parseMatrix(v.b ?? "");
        if ("error" in b) return { error: `Matrix B: ${b.error}` };
        const r = v.op === "mul" ? multiply(a, b) : addM(a, b, v.op === "sub" ? -1 : 1);
        if (!r) return { error: v.op === "mul" ? "A × B needs A's column count to equal B's row count" : "A and B must be the same size" };
        return { stats: [t("Result size", `${r.length} × ${r[0].length}`, true)], table: matTable("Result", r) };
      }
      if (v.op === "t") return { stats: [t("Size", `${a[0].length} × ${a.length}`, true)], table: matTable("Transpose Aᵀ", transpose(a)) };
      if (v.op === "rank") {
        const r = rref(a);
        return { stats: [t("Rank", String(r.rank), true), t("Size", size)], table: matTable("Reduced row echelon form", r.m) };
      }
      if (!square) return { error: `This needs a square matrix; A is ${size}` };
      if (v.op === "sq") return { stats: [t("Size", size, true)], table: matTable("A²", multiply(a, a)!) };
      const det = determinant(a);
      if (v.op === "inv") {
        const inv = inverse(a);
        if (!inv) return { stats: [q("Determinant", det, undefined, true)], error: "The determinant is 0, so A has no inverse (it is singular)" };
        return { stats: [q("Determinant", det, undefined, true)], table: matTable("Inverse A⁻¹", inv), note: "A⁻¹ = adj(A) ÷ |A|, computed by Gauss–Jordan elimination. Multiply each entry by the determinant to get the adjoint." };
      }
      return { stats: [q("Determinant |A|", det, undefined, true), t("Invertible", det === 0 ? "No (singular)" : "Yes"), t("Size", size)] };
    },
  },
  "calculators.linear-equations": {
    fields: [hinted(area("eq", "Equations", "2x + 3y - z = 5\nx - y + 2z = 3\n3x + y + z = 10", "2x + 3y = 8"), "One equation per line, any variable names. Fractions like x/2 work.")],
    compute: (v) => {
      if (!v.eq?.trim()) return null;
      const p = parseLinearSystem(v.eq);
      if ("error" in p) return { error: p.error };
      const s = solveLinear(p.a, p.b);
      const det = p.a.length === p.vars.length ? determinant(p.a) : NaN;
      if (s.kind === "none") return { stats: [t("Solution", "No solution (the equations contradict each other)", true)], note: "Inconsistent system: the lines or planes never meet." };
      if (s.kind === "infinite") return { stats: [t("Solution", `Infinitely many solutions (${s.free} free variable${s.free > 1 ? "s" : ""})`, true)], note: "The equations depend on each other, so they don't fix a single point." };
      const lines = v.eq.split(/\n|;/).map((l) => l.trim()).filter(Boolean);
      return {
        stats: [...p.vars.map((name, i) => q(name, s.x[i], undefined, true)), ...(ok(det) ? [q("Determinant of coefficients", det)] : [])],
        table: { caption: "Check: each equation with these values", head: ["Equation", "Left side", "Right side"], rows: p.a.map((row, i) => [lines[i] ?? "", sci(clean(row.reduce((acc, c, j) => acc + c * s.x[j], 0)), 6), sci(p.b[i], 6)]) },
        note: "Solved by Gaussian elimination (the same answer as Cramer's rule when the determinant isn't zero).",
      };
    },
  },
  "calculators.logarithm": {
    fields: [numF("x", "Number (x)", "1000"), select("base", "Base", [["10", "10 (common log)"], ["e", "e (natural log, ln)"], ["2", "2 (binary log)"], ["custom", "Other"]]), showIf(numF("b", "Base", "5", { min: 0 }), (v) => v.base === "custom")],
    compute: (v) => {
      const x = num(v.x);
      const b = v.base === "e" ? Math.E : v.base === "custom" ? num(v.b) : Number(v.base);
      if (!ok(x) || !pos(b) || b === 1) return null;
      const name = v.base === "e" ? "ln" : `log base ${v.base === "custom" ? sci(b) : v.base}`;
      const antilog = b ** x;
      return {
        stats: [
          ...(x > 0 ? [q(`${name} of ${sci(x)}`, Math.log(x) / Math.log(b), undefined, true), q("log₁₀", Math.log10(x)), q("ln", Math.log(x)), q("log₂", Math.log2(x))] : [t("Logarithm", "Undefined for zero or negative numbers", true)]),
          t(`Antilog (${v.base === "e" ? "e" : sci(b)} to the power ${sci(x)})`, Number.isFinite(antilog) ? sci(antilog, 6) : "Too large"),
        ],
        note: "log_b(x) = ln x ÷ ln b. Antilog reverses it: b raised to the power x.",
      };
    },
  },
  "calculators.arithmetic-progression": {
    fields: [numF("a", "First term (a)", "2"), numF("d", "Common difference (d)", "3"), numF("n", "Number of terms (n)", "10", { min: 1, step: 1 }), hinted(numF("x", "Is this a term? (optional)", ""), "Checks whether a number appears in the AP and at which position.")],
    compute: (v) => {
      const [a, d, n, x] = ["a", "d", "n", "x"].map((k) => num(v[k]));
      if (!ok(a, d) || !pos(n) || !isInt(n)) return null;
      const r = arithmetic(a, d, n);
      const position = ok(x) ? apPosition(a, d, x) : undefined;
      return {
        stats: [q(`Term ${n} (aₙ)`, r.nth, undefined, true), q(`Sum of ${n} terms (Sₙ)`, r.sum, undefined, true), ...(position !== undefined ? [t(`Is ${sci(x)} a term?`, position ? `Yes, term number ${position}` : "No")] : [])],
        table: { caption: "First terms", head: ["n", "aₙ"], rows: r.terms.map((term, i) => [i + 1, sci(term, 6)]) },
        note: "aₙ = a + (n − 1)d, Sₙ = n/2 × [2a + (n − 1)d].",
      };
    },
  },
  "calculators.geometric-progression": {
    fields: [numF("a", "First term (a)", "3"), numF("r", "Common ratio (r)", "2"), numF("n", "Number of terms (n)", "8", { min: 1, step: 1 })],
    compute: (v) => {
      const [a, r, n] = ["a", "r", "n"].map((k) => num(v[k]));
      if (!ok(a, r) || !pos(n) || !isInt(n)) return null;
      const g = geometric(a, r, n);
      return {
        stats: [q(`Term ${n} (aₙ)`, g.nth, undefined, true), q(`Sum of ${n} terms (Sₙ)`, g.sum, undefined, true), t("Sum to infinity", g.infinite === null ? "Doesn't exist (|r| ≥ 1)" : sci(g.infinite, 6))],
        table: { caption: "First terms", head: ["n", "aₙ"], rows: g.terms.map((term, i) => [i + 1, sci(term, 6)]) },
        note: "aₙ = a·rⁿ⁻¹, Sₙ = a(rⁿ − 1)/(r − 1), S∞ = a/(1 − r) when |r| < 1.",
      };
    },
  },
  "calculators.trigonometry": {
    fields: [
      seg("mode", "Find", [["ratios", "Ratios from an angle"], ["inverse", "Angle from a ratio"]]),
      showIf(numF("angle", "Angle", "30"), (v) => v.mode !== "inverse"),
      showIf(seg("unit", "Unit", [["deg", "Degrees"], ["rad", "Radians"]]), (v) => v.mode !== "inverse"),
      showIf(select("fn", "Function", [["sin", "sin⁻¹ (arcsin)"], ["cos", "cos⁻¹ (arccos)"], ["tan", "tan⁻¹ (arctan)"]]), (v) => v.mode === "inverse"),
      showIf(textF("val", "Ratio value", "1/2", "0.5 or 1/2"), (v) => v.mode === "inverse"),
    ],
    compute: (v) => {
      if (v.mode === "inverse") {
        const x = parseNum(v.val ?? "");
        if (!ok(x)) return null;
        if (v.fn !== "tan" && Math.abs(x) > 1) return { error: "sin and cos values must be between −1 and 1" };
        const rad = v.fn === "sin" ? Math.asin(x) : v.fn === "cos" ? Math.acos(x) : Math.atan(x);
        return { stats: [q("Angle", (rad * 180) / Math.PI, "°", true), q("Angle", rad, "radians")], note: "Principal value: sin⁻¹ and tan⁻¹ give −90° to 90°, cos⁻¹ gives 0° to 180°." };
      }
      const a = num(v.angle);
      if (!ok(a)) return null;
      const deg = v.unit === "rad" ? (a * 180) / Math.PI : a;
      const r = trig(deg);
      const ex = v.unit === "rad" ? null : exactTrig(deg);
      const f = (x: number) => (Number.isFinite(x) ? sci(x, 6) : "not defined");
      return {
        stats: [t("sin", f(r.sin), true), t("cos", f(r.cos), true), t("tan", f(r.tan), true), t("cosec", f(r.cosec)), t("sec", f(r.sec)), t("cot", f(r.cot)), ...(ex ? [t("Exact values", `sin = ${ex.sin}, cos = ${ex.cos}, tan = ${ex.tan}`)] : []), q(v.unit === "rad" ? "In degrees" : "In radians", v.unit === "rad" ? deg : r.rad)],
        note: "Exact surd values are shown for multiples of 30° and 45°. tan and sec are undefined at 90° and 270°; cot and cosec at 0° and 180°.",
      };
    },
  },
  "calculators.complex-number": {
    fields: [textF("a", "z₁", "3 + 4i", "3 + 4i"), select("op", "Operation", [["info", "Modulus, argument, polar form"], ["add", "z₁ + z₂"], ["sub", "z₁ − z₂"], ["mul", "z₁ × z₂"], ["div", "z₁ ÷ z₂"], ["pow", "z₁ to a power"]], "info"), showIf(textF("b", "z₂", "1 - 2i"), (v) => ["add", "sub", "mul", "div"].includes(v.op)), showIf(numF("n", "Power (n)", "2"), (v) => v.op === "pow")],
    compute: (v) => {
      if (!v.a?.trim()) return null;
      const a = parseComplex(v.a);
      if (!a) return { error: "Write z₁ like 3 + 4i, -2i or 5" };
      const describe = (z: { re: number; im: number }, label: string): CalcStat[] => {
        const r = cAbs(z);
        const th = (cArg(z) * 180) / Math.PI;
        return [t(label, formatComplex(z), true, true), q("Modulus |z|", r), t("Argument", `${sci(th, 6)}° (${sci(cArg(z), 6)} rad)`), t("Polar form", `${sci(r, 6)}(cos ${sci(th, 5)}° + i sin ${sci(th, 5)}°)`), t("Conjugate", formatComplex({ re: z.re, im: -z.im }))];
      };
      if (v.op === "info") return { stats: describe(a, "z"), note: "|z| = √(a² + b²), arg z = atan2(b, a), conjugate = a − bi." };
      if (v.op === "pow") {
        const n = num(v.n);
        if (!ok(n)) return null;
        return { stats: describe(cPow(a, n), `z₁ to the power ${sci(n)}`), note: "De Moivre's theorem: (r∠θ)ⁿ = rⁿ∠nθ. Fractional powers give the principal root." };
      }
      const b = parseComplex(v.b ?? "");
      if (!b) return { error: "Write z₂ like 1 - 2i" };
      const r = v.op === "add" ? cAdd(a, b) : v.op === "sub" ? cSub(a, b) : v.op === "mul" ? cMul(a, b) : cDiv(a, b);
      if (!r) return { error: "Can't divide by zero" };
      return { stats: describe(r, "Result") };
    },
  },
  "calculators.binomial-expansion": {
    fields: [numF("a", "Coefficient a", "2", { step: 1 }), textF("x", "First variable", "x"), numF("b", "Coefficient b", "-3", { step: 1 }), textF("y", "Second variable (blank for a constant)", ""), numF("n", "Power n", "4", { min: 0, max: 60, step: 1 })],
    compute: (v) => {
      const [a, b, n] = [num(v.a), num(v.b), num(v.n)];
      if (!ok(a, b, n) || !isInt(a, b, n) || n < 0) return null;
      if (n > 60) return { error: "Use a power of 60 or less" };
      const xs = (v.x ?? "").trim();
      const ys = (v.y ?? "").trim();
      if (xs.length > 40 || ys.length > 40) return { error: "Use a shorter name for each variable, such as x or 2ab." };
      const vars = (px: number, py: number) => `${px && xs ? `${xs}${px > 1 ? `^${px}` : ""}` : ""}${py && ys ? `${ys}${py > 1 ? `^${py}` : ""}` : ""}`;
      const terms = binomialExpand(a, b, n);
      const parts = terms.filter(([c]) => c !== BigInt(0)).map(([c, px, py], i) => {
        const neg = c < BigInt(0);
        const abs = neg ? -c : c;
        const vs = vars(px, py);
        const body = vs && abs === BigInt(1) ? vs : `${abs}${vs}`;
        return i === 0 ? `${neg ? "−" : ""}${body}` : `${neg ? "−" : "+"} ${body}`;
      });
      return {
        stats: [t(`(${a}${xs} ${b < 0 ? "−" : "+"} ${Math.abs(b)}${ys})^${n}`, parts.join(" ") || "0", true, true), t("Number of terms", String(n + 1))],
        table: { caption: "Terms", head: ["Term", "C(n, r)", "Term value"], rows: terms.map(([c, px, py], r) => [`T${r + 1}`, `C(${n}, ${r})`, `${big(c)}${vars(px, py) ? ` ${vars(px, py)}` : ""}`]) },
        note: "General term: Tᵣ₊₁ = C(n, r) aⁿ⁻ʳ bʳ. When n is even, the middle term is T(n/2 + 1).",
      };
    },
  },
  "calculators.cubic-equation": {
    fields: [numF("a", "a (x³)", "1"), numF("b", "b (x²)", "-6"), numF("c", "c (x)", "11"), numF("d", "d (constant)", "-6")],
    compute: (v) => {
      const [a, b, c, d] = ["a", "b", "c", "d"].map((k) => num(v[k]));
      if (!ok(a, b, c, d)) return null;
      if (a === 0) return { error: "a can't be 0 for a cubic; use the quadratic equation solver" };
      const r = cubic(a, b, c, d);
      return {
        stats: [...r.real.map((x, i) => q(r.real.length > 1 ? `Real root ${i + 1}` : "Real root", x, undefined, true)), ...r.complex.map((z, i) => t(`Complex root ${i + 1}`, formatComplex(z)))],
        note: `Sum of roots = −b/a = ${sci(-b / a)}, product = −d/a = ${sci(-d / a)}. Solved with Cardano's formula and the trigonometric method; a repeated root is listed once.`,
      };
    },
  },
  "calculators.section-formula": {
    fields: [numF("x1", "A: x₁", "4"), numF("y1", "A: y₁", "-3"), numF("x2", "B: x₂", "8"), numF("y2", "B: y₂", "5"), numF("m", "Ratio m", "3", { min: 0 }), numF("n", "Ratio n", "1", { min: 0 }), seg("kind", "Division", [["in", "Internal"], ["ex", "External"]])],
    compute: (v) => {
      const [x1, y1, x2, y2, m, n] = ["x1", "y1", "x2", "y2", "m", "n"].map((k) => num(v[k]));
      if (!ok(x1, y1, x2, y2, m, n) || m < 0 || n < 0 || m + n === 0) return null;
      const p = sectionPoint(x1, y1, x2, y2, m, n, v.kind === "ex");
      if (!p) return { error: "External division needs m ≠ n" };
      return {
        stats: [t("Point P", `(${sci(p.x, 6)}, ${sci(p.y, 6)})`, true, true), t("Midpoint of AB", `(${sci((x1 + x2) / 2, 6)}, ${sci((y1 + y2) / 2, 6)})`), q("Length AB", Math.hypot(x2 - x1, y2 - y1))],
        note: v.kind === "ex" ? "External: P = ((mx₂ − nx₁)/(m − n), (my₂ − ny₁)/(m − n))." : "Internal: P = ((mx₂ + nx₁)/(m + n), (my₂ + ny₁)/(m + n)).",
      };
    },
  },
  "calculators.coordinate-triangle": {
    fields: [numF("x1", "A: x", "0"), numF("y1", "A: y", "0"), numF("x2", "B: x", "4"), numF("y2", "B: y", "0"), numF("x3", "C: x", "0"), numF("y3", "C: y", "3")],
    compute: (v) => {
      const p = ["x1", "y1", "x2", "y2", "x3", "y3"].map((k) => num(v[k]));
      if (!ok(...p)) return null;
      const r = triangleFromPoints([[p[0], p[1]], [p[2], p[3]], [p[4], p[5]]]);
      return {
        stats: [q("Area", r.area, "sq units", true), t("Type", r.kind, true), q("Perimeter", r.perimeter), t("Centroid", `(${sci(r.centroid.x, 6)}, ${sci(r.centroid.y, 6)})`), t("Sides BC, CA, AB", r.sides.map((s) => sci(s, 6)).join(", "))],
        note: "Area = ½|x₁(y₂ − y₃) + x₂(y₃ − y₁) + x₃(y₁ − y₂)|. An area of 0 means the points are collinear.",
      };
    },
  },
  "education.grouped-data": {
    fields: [hinted(area("data", "Class intervals and frequencies", "0-10: 5\n10-20: 8\n20-30: 15\n30-40: 16\n40-50: 6", "0-10: 5", 6), "One class per line, like 0-10: 5. Inclusive classes like 10-19 are made continuous automatically.")],
    compute: (v) => {
      if (!v.data?.trim()) return null;
      const rows = parseClasses(v.data);
      if ("error" in rows) return { error: rows.error };
      const g = groupedStats(rows);
      return {
        stats: [q("Mean", g.mean, undefined, true), q("Median", g.median, undefined, true), t("Mode", Number.isFinite(g.mode) ? sci(g.mode, 6) : "Not defined (equal neighbouring frequencies)", true), q("Standard deviation", g.sd), q("Total frequency (n)", g.n), t("Median class / modal class", `${sci(g.medianClass.lo)}–${sci(g.medianClass.hi)} / ${sci(g.modalClass.lo)}–${sci(g.modalClass.hi)}`)],
        table: { caption: "Working", head: ["Class", "f", "Mid-value x", "f × x", "Cumulative f"], rows: g.table.map((r) => [`${sci(r.lo)}–${sci(r.hi)}`, r.f, sci(r.mid), sci(r.fx), r.cf]) },
        note: `Mean = Σfx ÷ n. Median = l + ((n/2 − cf)/f) × h. Mode = l + ((f₁ − f₀)/(2f₁ − f₀ − f₂)) × h.${g.adjusted ? " Classes were made continuous by moving each limit by half the gap." : ""}`,
      };
    },
  },
  "calculators.probability": {
    fields: [hinted(textF("pa", "P(A)", "1/2"), "Decimal, fraction (1/6) or percent (25%)."), textF("pb", "P(B)", "1/3"), seg("rel", "A and B are", [["independent", "Independent"], ["exclusive", "Mutually exclusive"], ["given", "I know P(A and B)"]]), showIf(textF("pab", "P(A and B)", "1/10"), (v) => v.rel === "given")],
    compute: (v) => {
      const p = (s: string | undefined) => {
        const x = (s ?? "").trim();
        return x.endsWith("%") ? parseNum(x.slice(0, -1)) / 100 : parseNum(x);
      };
      const [pa, pb, pab] = [p(v.pa), p(v.pb), p(v.pab)];
      if (!ok(pa, pb)) return null;
      if ([pa, pb].some((x) => x < 0 || x > 1)) return { error: "Probabilities must be between 0 and 1" };
      const rel = (["independent", "exclusive", "given"].includes(v.rel) ? v.rel : "independent") as "independent" | "exclusive" | "given";
      if (rel === "given" && (!ok(pab) || pab < 0 || pab > Math.min(pa, pb) + 1e-12)) return { error: "P(A and B) must be between 0 and the smaller of P(A) and P(B)" };
      if (rel === "exclusive" && pa + pb > 1 + 1e-12) return { error: "Mutually exclusive events can't have P(A) + P(B) above 1" };
      const r = twoEvents(pa, pb, rel, pab);
      if (r.union > 1 + 1e-12) return { error: "These values are impossible: P(A or B) would exceed 1" };
      const c = (x: number) => (Number.isFinite(x) ? pct(x) : "—");
      return {
        stats: [t("P(A and B)", c(r.inter), true), t("P(A or B)", c(r.union), true), t("P(A | B)", c(r.aGivenB)), t("P(B | A)", c(r.bGivenA)), t("P(not A)", c(r.notA)), t("P(not B)", c(r.notB)), t("P(neither)", c(r.neither)), t("P(exactly one)", c(r.exactlyOne))],
        note: "P(A ∪ B) = P(A) + P(B) − P(A ∩ B). Independent: P(A ∩ B) = P(A)P(B). Conditional: P(A | B) = P(A ∩ B) ÷ P(B).",
      };
    },
  },
  "calculators.dice-probability": {
    fields: [numF("n", "Number of dice", "2", { min: 1, max: 30, step: 1 }), select("sides", "Sides on each die", [["6", "6 (normal die)"], ["4", "4"], ["8", "8"], ["10", "10"], ["12", "12"], ["20", "20"]]), numF("target", "Target total", "7", { step: 1 }), seg("cmp", "Chance of a total", [["eq", "Exactly"], ["ge", "At least"], ["le", "At most"]])],
    compute: (v) => {
      const [n, s, target] = [num(v.n), num(v.sides), num(v.target)];
      if (!pos(n, s) || !isInt(n, s) || !ok(target)) return null;
      if (n > 30) return { error: "Use 30 dice or fewer" };
      const dist = diceDistribution(n, s);
      let total = BigInt(1);
      for (let i = 0; i < n; i++) total *= BigInt(s);
      let ways = BigInt(0);
      for (const [sum, w] of dist) if (v.cmp === "ge" ? sum >= target : v.cmp === "le" ? sum <= target : sum === target) ways += w;
      const prob = Number((ways * BigInt(1_000_000_000_000)) / total) / 1e12;
      const label = v.cmp === "ge" ? "at least" : v.cmp === "le" ? "at most" : "exactly";
      return {
        stats: [t(`P(total ${label} ${target})`, pct(prob), true), t("Odds", prob > 0 ? `1 in ${sci(1 / prob, 4)}` : "Impossible"), t("Favourable / all outcomes", `${big(ways)} / ${big(total)}`), q("Average total", (n * (s + 1)) / 2)],
        ...(n * s <= 120 ? { table: { caption: "Every total", head: ["Total", "Ways", "Probability"], rows: [...dist].map(([sum, w]) => [sum, big(w), pct(Number(w) / Number(total))]) } } : {}),
        note: "Counts every ordered outcome exactly (no simulation).",
      };
    },
  },
  "calculators.set-operations": {
    fields: [textF("a", "Set A", "1, 2, 3, 4", "1, 2, 3"), textF("b", "Set B", "3, 4, 5, 6", "3, 4"), hinted(textF("u", "Universal set U (optional)", "1, 2, 3, 4, 5, 6, 7, 8"), "Needed for the complements A′ and B′.")],
    compute: (v) => {
      const [a, b, u] = [parseSet(v.a ?? ""), parseSet(v.b ?? ""), parseSet(v.u ?? "")];
      if (!a.length && !b.length) return null;
      if ([...a, ...b, ...u].some((x) => x.length > 200)) return { error: "One element is very long. Separate elements with commas." };
      const r = setOps(a, b, u);
      const fmt = (xs: string[]) => (xs.length ? `{${xs.join(", ")}}` : "∅ (empty)");
      if (r.outsideU.length) return { error: `These aren't in U: ${r.outsideU.join(", ")}` };
      return {
        stats: [t("A ∪ B", fmt(r.union), true, true), t("A ∩ B", fmt(r.inter), true, true), t("A − B", fmt(r.aMinusB)), t("B − A", fmt(r.bMinusA)), t("A △ B (symmetric difference)", fmt(r.sym)), ...(u.length ? [t("A′", fmt(r.aComp)), t("B′", fmt(r.bComp))] : []), t("n(A), n(B), n(A ∪ B), n(A ∩ B)", `${a.length}, ${b.length}, ${r.union.length}, ${r.inter.length}`), t("Subsets", r.aSubB ? "A ⊆ B" : r.bSubA ? "B ⊆ A" : "Neither is a subset of the other"), t("Subsets of A (power set)", String(2 ** a.length))],
        note: "n(A ∪ B) = n(A) + n(B) − n(A ∩ B). Repeated elements are counted once.",
      };
    },
  },
  "calculators.vector": {
    fields: [hinted(textF("a", "Vector a", "2i + 3j - k", "2i + 3j - k or (2, 3, -1)"), "Use i, j, k form or (x, y, z). 2D vectors work too."), textF("b", "Vector b", "i - j + 2k")],
    compute: (v) => {
      if (!v.a?.trim() || !v.b?.trim()) return null;
      const a = parseVector(v.a);
      const b = parseVector(v.b);
      if (!a || !b) return { error: "Write vectors like 2i + 3j - k or (2, 3, -1)" };
      const r = vectorInfo(a, b);
      return {
        stats: [q("a · b (dot product)", r.dot, undefined, true), t("a × b (cross product)", vecS(r.cross), true, true), t("Angle between", Number.isFinite(r.angle) ? `${sci(r.angle, 6)}°` : "—"), q("|a|", r.magA), q("|b|", r.magB), q("Projection of a on b", r.projAonB), q("Area of parallelogram", r.parallelogram), q("Area of triangle", r.triangle), t("Unit vector of a", r.unitA ? vecS(r.unitA) : "—"), t("Relation", r.perpendicular ? "Perpendicular (a · b = 0)" : r.parallel ? "Parallel (a × b = 0)" : "Neither parallel nor perpendicular")],
        note: "a · b = |a||b| cos θ. |a × b| = |a||b| sin θ is the parallelogram's area. Projection of a on b = (a · b)/|b|.",
      };
    },
  },
  "calculators.percentage-error": {
    fields: [numF("m", "Measured (experimental) value", "9.6"), numF("a", "True (accepted) value", "9.8")],
    compute: (v) => {
      const [m, a] = [num(v.m), num(v.a)];
      if (!ok(m, a)) return null;
      if (a === 0) return { error: "The true value can't be 0" };
      const e = percentError(m, a);
      return { stats: [t("Percentage error", `${sci(e.pct, 5)}%`, true), q("Absolute error", e.abs), q("Relative error", e.rel), t("Direction", m > a ? "Over-estimate" : m < a ? "Under-estimate" : "Exact")], note: "Percentage error = |measured − true| ÷ |true| × 100." };
    },
  },
  "calculators.scientific-notation": {
    fields: [hinted(textF("x", "Number", "0.0004502", "6.02e23 or 123000"), "Type a plain number or E notation like 6.02e23."), numF("sf", "Round to significant figures (optional)", "3", { min: 1, max: 21, step: 1 })],
    compute: (v) => {
      const raw = (v.x ?? "").replace(/[,\s]/g, "");
      if (!raw) return null;
      const x = Number(raw);
      if (!ok(x)) return { error: "That isn't a number" };
      const sfIn = sigFigs(raw);
      const sf = num(v.sf);
      const e = engineering(x);
      const exp = x === 0 ? 0 : Math.floor(Math.log10(Math.abs(x)));
      const mant = x === 0 ? 0 : clean(x / 10 ** exp, 15);
      return {
        stats: [t("Scientific notation", `${mant} × 10^${exp}`, true, true), t("E notation", x.toExponential().replace("e+", "e"), false, true), t("Engineering notation", `${e.mantissa} × 10^${e.exp}`), t("Significant figures in your number", sfIn === null ? "—" : String(sfIn)), ...(pos(sf) && isInt(sf) ? [t(`Rounded to ${sf} s.f.`, toSigFigs(x, sf).toPrecision(Math.min(sf, 21)), false, true)] : []), t("Plain decimal", x.toLocaleString("en-US", { maximumFractionDigits: 20 }))],
        note: "Zeros between digits always count; leading zeros never count; trailing zeros count only after a decimal point.",
      };
    },
  },
  "calculators.exponent-root": {
    fields: [seg("mode", "Find", [["pow", "Power xⁿ"], ["root", "nth root"]]), numF("x", "Number (x)", "2"), numF("n", "n", "10")],
    compute: (v) => {
      const [x, n] = [num(v.x), num(v.n)];
      if (!ok(x, n)) return null;
      if (v.mode === "root") {
        if (n === 0) return { error: "The 0th root isn't defined" };
        const odd = isInt(n) && Math.abs(n) % 2 === 1;
        if (x < 0 && !odd) return { error: "Even roots of negative numbers aren't real numbers" };
        const r = clean(x < 0 ? -(Math.abs(x) ** (1 / n)) : x ** (1 / n), 15);
        return { stats: [q(`Root ${sci(n)} of ${sci(x)}`, r, undefined, true), t("Whole-number answer?", isInt(clean(r, 12)) ? "Yes" : "No")], note: "ⁿ√x = x^(1/n)." };
      }
      if (isInt(x, n) && n >= 0 && n <= 20000 && n * Math.log10(Math.max(Math.abs(x), 1)) < 3000) {
        let r = BigInt(1);
        for (let i = 0; i < n; i++) r *= BigInt(x);
        const s = r.toString();
        return { stats: [t(`${x}^${n}`, s.length > 80 ? `${s.slice(0, 40)}…${s.slice(-20)}` : big(r), true, true), t("Digits", String(s.replace("-", "").length))] };
      }
      const r = x ** n;
      if (Number.isNaN(r)) return { error: "Negative numbers raised to fractional powers aren't real" };
      if (!Number.isFinite(r)) return { error: "The result is too large to show" };
      return { stats: [q(`${sci(x)}^${sci(n)}`, r, undefined, true)], note: "Fractional powers are roots: x^(1/2) = √x." };
    },
  },
  "calculators.long-division": {
    fields: [textF("a", "Dividend", "7845"), textF("b", "Divisor", "5")],
    compute: (v) => {
      const [a, b] = [(v.a ?? "").replace(/[,\s]/g, ""), (v.b ?? "").replace(/[,\s]/g, "")];
      if (!a || !b) return null;
      if (!/^-?\d+$/.test(a) || !/^-?\d+$/.test(b)) return { error: "Use whole numbers" };
      const r = longDivision(BigInt(a), BigInt(b));
      if (!r) return { error: "Can't divide by zero" };
      return {
        stats: [t("Quotient", r.quotient.toString(), true), t("Remainder", r.remainder.toString(), true), t("Decimal", r.decimal, false, true), t("Check", `${b} × ${r.quotient} + ${r.remainder} = ${a}`)],
        ...(r.steps.length <= 40 ? { table: { caption: "Steps", head: ["Number so far", "÷ divisor", "Subtract", "Remainder"], rows: r.steps.map((s) => [s.part.toString(), s.digit.toString(), s.sub.toString(), s.rem.toString()]) } } : {}),
        note: r.repeating ? "Digits in brackets repeat forever." : "Dividend = divisor × quotient + remainder.",
      };
    },
  },
  "calculators.factorial": {
    fields: [numF("n", "n", "20", { min: 0, max: 20000, step: 1 })],
    compute: (v) => {
      const n = num(v.n);
      if (!ok(n) || !isInt(n) || n < 0) return null;
      if (n > 20000) return { error: "Use n up to 20,000" };
      const s = factorialBig(n).toString();
      return {
        stats: [t(`${n}!`, s.length > 120 ? `${s.slice(0, 50)}…${s.slice(-20)}` : BigInt(s).toLocaleString("en-US"), true, true), t("Digits", s.length.toLocaleString("en-US")), t("Trailing zeros", String(trailingZeros(n))), ...(s.length > 120 ? [t("First 30 digits", s.slice(0, 30))] : [])],
        note: "n! = 1 × 2 × … × n, and 0! = 1. Trailing zeros = ⌊n/5⌋ + ⌊n/25⌋ + ⌊n/125⌋ + …",
      };
    },
  },
};
