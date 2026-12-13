/**
 * School and college maths (10th/12th and first-year): matrices, linear systems, sequences, trigonometry, complex numbers,
 * binomial expansion, cubic equations, coordinate geometry, grouped data, probability, sets, number formatting.
 * Pure functions; no DOM.
 */

const EPS = 1e-10;
/** Rounds away floating noise (0.30000000000000004 → 0.3, −1e-17 → 0). */
export const clean = (x: number, digits = 10) => {
  if (!Number.isFinite(x)) return x;
  const r = Number(x.toPrecision(digits));
  return Math.abs(r) < 1e-12 ? 0 : r;
};

// ---------------------------------------------------------------- matrices

export type Matrix = number[][];

export function parseNum(s: string): number {
  const m = s.trim().match(/^(-?\d*\.?\d+)\/(\d*\.?\d+)$/);
  if (m) return Number(m[1]) / Number(m[2]);
  return s.trim() === "" ? NaN : Number(s);
}

/** Rows on lines; values separated by spaces, commas or semicolons. Fractions like 1/2 allowed. */
export function parseMatrix(text: string): Matrix | { error: string } {
  const rows = text.trim().split(/\n+/).map((l) => l.trim()).filter(Boolean)
    .map((l) => l.replace(/^\[|\]$/g, "").split(/[\s,;]+/).filter(Boolean).map(parseNum));
  if (!rows.length) return { error: "Enter at least one row" };
  if (rows.some((r) => r.some((x) => !Number.isFinite(x)))) return { error: "Use numbers only (fractions like 1/2 are fine)" };
  if (rows.some((r) => r.length !== rows[0].length)) return { error: "Every row needs the same number of values" };
  return rows;
}

export const transpose = (a: Matrix): Matrix => a[0].map((_, j) => a.map((r) => r[j]));
export function multiply(a: Matrix, b: Matrix): Matrix | null {
  if (a[0].length !== b.length) return null;
  return a.map((r) => b[0].map((_, j) => clean(r.reduce((s, x, k) => s + x * b[k][j], 0))));
}
export function addM(a: Matrix, b: Matrix, sign = 1): Matrix | null {
  if (a.length !== b.length || a[0].length !== b[0].length) return null;
  return a.map((r, i) => r.map((x, j) => clean(x + sign * b[i][j])));
}

/** Gaussian elimination with partial pivoting: determinant, rank and reduced row echelon form. */
export function rref(a: Matrix) {
  const m = a.map((r) => [...r]);
  const rows = m.length;
  const cols = m[0].length;
  let det = 1;
  let rank = 0;
  const pivots: number[] = [];
  for (let c = 0; c < cols && rank < rows; c++) {
    let p = rank;
    for (let i = rank + 1; i < rows; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < EPS) continue;
    if (p !== rank) {
      [m[p], m[rank]] = [m[rank], m[p]];
      det = -det;
    }
    const pv = m[rank][c];
    det *= pv;
    m[rank] = m[rank].map((x) => x / pv);
    for (let i = 0; i < rows; i++) {
      if (i === rank || Math.abs(m[i][c]) < EPS) continue;
      const f = m[i][c];
      m[i] = m[i].map((x, j) => x - f * m[rank][j]);
    }
    pivots.push(c);
    rank++;
  }
  if (rank < Math.min(rows, cols)) det = 0;
  return { m: m.map((r) => r.map((x) => clean(x))), rank, pivots, det: rows === cols ? clean(det) : NaN };
}

export const determinant = (a: Matrix) => (a.length === a[0].length ? rref(a).det : NaN);

export function inverse(a: Matrix): Matrix | null {
  const n = a.length;
  if (n !== a[0].length) return null;
  const r = rref(a.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]));
  for (let i = 0; i < n; i++) if (Math.abs(r.m[i][i] - 1) > 1e-8) return null;
  return r.m.map((row) => row.slice(n));
}

// ---------------------------------------------------------------- linear systems

/** Parses equations such as "2x + 3y = 8", "x - y/2 = 1", "-z + 4 = 2y" (one per line or separated by ;). */
export function parseLinearSystem(text: string): { vars: string[]; a: Matrix; b: number[] } | { error: string } {
  const lines = text.split(/\n|;/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { error: "Enter one equation per line" };
  const rows: Record<string, number>[] = [];
  const consts: number[] = [];
  for (const line of lines) {
    const sides = line.split("=");
    if (sides.length !== 2) return { error: `"${line}" needs exactly one = sign` };
    const coef: Record<string, number> = {};
    let k = 0;
    for (const [side, sgn] of [[sides[0], 1], [sides[1], -1]] as const) {
      const s = side.replace(/\s+/g, "").replace(/−/g, "-");
      if (!s) return { error: `"${line}" has an empty side` };
      for (const term of s.replace(/(?!^)(?<![*/])-/g, "+-").split("+").filter(Boolean)) {
        const m = term.match(/^(-?)(\d*\.?\d*)(?:\/(\d*\.?\d+))?\*?([a-zA-Z][a-zA-Z0-9_]*)?(?:\/(\d*\.?\d+))?$/);
        if (!m || (!m[2] && !m[4])) return { error: `Couldn't read "${term}" in "${line}"` };
        let c = m[2] ? Number(m[2]) : 1;
        if (m[3]) c /= Number(m[3]);
        if (m[5]) c /= Number(m[5]);
        if (m[1]) c = -c;
        if (m[4]) coef[m[4]] = (coef[m[4]] ?? 0) + sgn * c;
        else k -= sgn * c;
      }
    }
    rows.push(coef);
    consts.push(k);
  }
  const vars = [...new Set(rows.flatMap((r) => Object.keys(r)))].sort();
  if (!vars.length) return { error: "No variables found" };
  return { vars, a: rows.map((r) => vars.map((v) => r[v] ?? 0)), b: consts };
}

export type LinearSolution = { kind: "unique"; x: number[] } | { kind: "none" } | { kind: "infinite"; free: number };
export function solveLinear(a: Matrix, b: number[]): LinearSolution {
  const n = a[0].length;
  const r = rref(a.map((row, i) => [...row, b[i]]));
  const rankA = rref(a).rank;
  if (r.rank > rankA) return { kind: "none" };
  if (rankA < n) return { kind: "infinite", free: n - rankA };
  const x: number[] = Array(n).fill(0);
  r.pivots.forEach((c, i) => (x[c] = r.m[i][n]));
  return { kind: "unique", x: x.map((v) => clean(v)) };
}

// ---------------------------------------------------------------- sequences

export function arithmetic(a: number, d: number, n: number) {
  const nth = a + (n - 1) * d;
  return { nth: clean(nth), sum: clean((n / 2) * (a + nth)), terms: Array.from({ length: Math.min(n, 12) }, (_, k) => clean(a + k * d)) };
}
/** Position of x in the AP a, a + d, … or null if it isn't a term. */
export function apPosition(a: number, d: number, x: number): number | null {
  if (d === 0) return x === a ? 1 : null;
  const k = (x - a) / d + 1;
  return Math.abs(k - Math.round(k)) < 1e-9 && Math.round(k) >= 1 ? Math.round(k) : null;
}
export function geometric(a: number, r: number, n: number) {
  const nth = a * r ** (n - 1);
  const sum = r === 1 ? a * n : (a * (r ** n - 1)) / (r - 1);
  return { nth: clean(nth), sum: clean(sum), infinite: Math.abs(r) < 1 ? clean(a / (1 - r)) : null, terms: Array.from({ length: Math.min(n, 12) }, (_, k) => clean(a * r ** k)) };
}

// ---------------------------------------------------------------- trigonometry

const EXACT: Record<number, [string, string, string]> = {
  0: ["0", "1", "0"], 30: ["1/2", "√3/2", "1/√3"], 45: ["1/√2", "1/√2", "1"], 60: ["√3/2", "1/2", "√3"], 90: ["1", "0", "undefined"],
};
const neg = (s: string) => (s === "0" || s === "undefined" ? s : `−${s}`);
/** Exact sin, cos, tan for whole-degree multiples of 30° and 45°, otherwise null. */
export function exactTrig(deg: number): { sin: string; cos: string; tan: string } | null {
  if (!Number.isInteger(deg)) return null;
  const t = ((deg % 360) + 360) % 360;
  const [ref, ss, cs] = t <= 90 ? [t, 1, 1] : t <= 180 ? [180 - t, 1, -1] : t <= 270 ? [t - 180, -1, -1] : [360 - t, -1, 1];
  const e = EXACT[ref];
  if (!e) return null;
  return { sin: ss < 0 ? neg(e[0]) : e[0], cos: cs < 0 ? neg(e[1]) : e[1], tan: ss * cs < 0 ? neg(e[2]) : e[2] };
}
export function trig(deg: number) {
  const r = (deg * Math.PI) / 180;
  const s = clean(Math.sin(r));
  const c = clean(Math.cos(r));
  const inv = (x: number) => (x === 0 ? Infinity : clean(1 / x));
  return { sin: s, cos: c, tan: c === 0 ? Infinity : clean(s / c), cosec: inv(s), sec: inv(c), cot: s === 0 ? Infinity : clean(c / s), rad: r };
}

// ---------------------------------------------------------------- complex numbers

export interface Complex { re: number; im: number }
/** Reads "3+4i", "-2i", "5", "i", "2.5 - i". */
export function parseComplex(text: string): Complex | null {
  const s = text.replace(/\s+/g, "").replace(/−/g, "-").replace(/j/gi, "i");
  if (!s) return null;
  const pure = s.match(/^([+-]?)(\d*\.?\d*)\*?i$/i);
  if (pure) return { re: 0, im: (pure[1] === "-" ? -1 : 1) * (pure[2] ? Number(pure[2]) : 1) };
  const m = s.match(/^([+-]?\d*\.?\d+)(?:([+-])(\d*\.?\d*)\*?i)?$/i);
  if (!m) return null;
  return { re: Number(m[1]), im: m[2] ? (m[2] === "-" ? -1 : 1) * (m[3] ? Number(m[3]) : 1) : 0 };
}
export const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const cSub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
export const cMul = (a: Complex, b: Complex): Complex => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
export function cDiv(a: Complex, b: Complex): Complex | null {
  const d = b.re * b.re + b.im * b.im;
  return d === 0 ? null : { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
}
export const cAbs = (a: Complex) => Math.hypot(a.re, a.im);
export const cArg = (a: Complex) => Math.atan2(a.im, a.re);
export function cPow(a: Complex, n: number): Complex {
  const r = cAbs(a) ** n;
  const t = cArg(a) * n;
  return { re: r * Math.cos(t), im: r * Math.sin(t) };
}
export function formatComplex(z: Complex, digits = 6): string {
  const re = clean(z.re, digits);
  const im = clean(z.im, digits);
  if (im === 0) return String(re);
  const imS = `${Math.abs(im) === 1 ? "" : Math.abs(im)}i`;
  if (re === 0) return im < 0 ? `−${imS}` : imS;
  return `${re} ${im < 0 ? "−" : "+"} ${imS}`;
}

// ---------------------------------------------------------------- binomial

export function binomialCoefficients(n: number): bigint[] {
  const row: bigint[] = [BigInt(1)];
  for (let k = 1; k <= n; k++) row.push((row[k - 1] * BigInt(n - k + 1)) / BigInt(k));
  return row;
}
/** Terms of (a·x + b·y)^n for whole numbers a, b, as [coefficient, power of x, power of y]. */
export function binomialExpand(a: number, b: number, n: number): [bigint, number, number][] {
  const pow = (x: bigint, e: number) => { let r = BigInt(1); for (let i = 0; i < e; i++) r *= x; return r; };
  return binomialCoefficients(n).map((c, k): [bigint, number, number] => [c * pow(BigInt(a), n - k) * pow(BigInt(b), k), n - k, k]);
}

// ---------------------------------------------------------------- cubic

/** Roots of a x³ + b x² + c x + d = 0 (a ≠ 0): distinct real roots sorted, plus a complex pair if any. */
export function cubic(a: number, b: number, c: number, d: number): { real: number[]; complex: Complex[] } {
  const B = b / a, C = c / a, D = d / a;
  const p = C - (B * B) / 3;
  const q = (2 * B ** 3) / 27 - (B * C) / 3 + D;
  const shift = -B / 3;
  const disc = (q * q) / 4 + p ** 3 / 27;
  const tol = 1e-12 * Math.max(1, Math.abs(q) ** 2, Math.abs(p) ** 3);
  if (Math.abs(p) < 1e-12 && Math.abs(q) < 1e-12) return { real: [clean(shift)], complex: [] };
  if (disc > tol) {
    const u = Math.cbrt(-q / 2 + Math.sqrt(disc));
    const v = Math.cbrt(-q / 2 - Math.sqrt(disc));
    const re = clean(-(u + v) / 2 + shift);
    const im = clean(Math.abs((Math.sqrt(3) / 2) * (u - v)));
    return { real: [clean(u + v + shift)], complex: [{ re, im }, { re, im: -im }] };
  }
  if (disc >= -tol) {
    const u = Math.cbrt(-q / 2);
    return { real: [...new Set([clean(2 * u + shift), clean(-u + shift)])].sort((x, y) => x - y), complex: [] };
  }
  const r = 2 * Math.sqrt(-p / 3);
  const phi = Math.acos(Math.max(-1, Math.min(1, (3 * q) / (p * r))));
  return { real: [0, 1, 2].map((k) => clean(r * Math.cos(phi / 3 - (2 * Math.PI * k) / 3) + shift)).sort((x, y) => x - y), complex: [] };
}

// ---------------------------------------------------------------- coordinate geometry

export function sectionPoint(x1: number, y1: number, x2: number, y2: number, m: number, n: number, external = false) {
  const den = external ? m - n : m + n;
  if (den === 0) return null;
  const k = external ? -1 : 1;
  return { x: clean((m * x2 + k * n * x1) / den), y: clean((m * y2 + k * n * y1) / den) };
}
export function triangleFromPoints(p: [number, number][]) {
  const [[x1, y1], [x2, y2], [x3, y3]] = p;
  const area = Math.abs(x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)) / 2;
  const s = [Math.hypot(x2 - x3, y2 - y3), Math.hypot(x1 - x3, y1 - y3), Math.hypot(x1 - x2, y1 - y2)];
  const sorted = [...s].sort((a, b) => a - b);
  const right = Math.abs(sorted[0] ** 2 + sorted[1] ** 2 - sorted[2] ** 2) < 1e-9 * sorted[2] ** 2;
  const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(a, b);
  const iso = eq(s[0], s[1]) || eq(s[1], s[2]) || eq(s[0], s[2]);
  const kind = area < 1e-12 ? "Collinear (no triangle)" : eq(s[0], s[1]) && eq(s[1], s[2]) ? "Equilateral" : iso ? (right ? "Right isosceles" : "Isosceles") : right ? "Right-angled scalene" : "Scalene";
  return { area: clean(area), perimeter: clean(s[0] + s[1] + s[2]), sides: s.map((x) => clean(x)), centroid: { x: clean((x1 + x2 + x3) / 3), y: clean((y1 + y2 + y3) / 3) }, kind };
}

// ---------------------------------------------------------------- grouped data (class 10 statistics)

export interface ClassRow { lo: number; hi: number; f: number }
/** Lines like "0-10: 5", "10 – 20, 8" or "10-19 6". */
export function parseClasses(text: string): ClassRow[] | { error: string } {
  const rows: ClassRow[] = [];
  for (const line of text.split(/\n/).map((l) => l.trim()).filter(Boolean)) {
    const m = line.replace(/[–—]/g, "-").match(/^(-?\d*\.?\d+)\s*-\s*(-?\d*\.?\d+)\s*[:,=\s]\s*(\d*\.?\d+)$/);
    if (!m) return { error: `Couldn't read "${line}". Use: 0-10: 5` };
    rows.push({ lo: Number(m[1]), hi: Number(m[2]), f: Number(m[3]) });
  }
  if (rows.length < 2) return { error: "Enter at least two classes" };
  if (rows.some((r) => r.hi <= r.lo)) return { error: "Each class needs an upper limit above its lower limit" };
  if (rows.every((r) => r.f === 0)) return { error: "All frequencies are zero" };
  return rows;
}
export function groupedStats(input: ClassRow[]) {
  // make classes continuous: 10-19, 20-29 → 9.5-19.5, 19.5-29.5 (as taught in class 10)
  const gap = input[1].lo - input[0].hi;
  const rows = gap > 0 ? input.map((r) => ({ ...r, lo: r.lo - gap / 2, hi: r.hi + gap / 2 })) : input;
  const n = rows.reduce((a, r) => a + r.f, 0);
  const mids = rows.map((r) => (r.lo + r.hi) / 2);
  const mean = rows.reduce((a, r, i) => a + r.f * mids[i], 0) / n;
  let cf = 0;
  const table = rows.map((r, i) => {
    cf += r.f;
    return { ...r, mid: mids[i], cf, fx: r.f * mids[i] };
  });
  const mi = table.findIndex((r) => r.cf >= n / 2);
  const prevCf = mi > 0 ? table[mi - 1].cf : 0;
  const mr = table[mi];
  const median = mr.lo + ((n / 2 - prevCf) / mr.f) * (mr.hi - mr.lo);
  const k = rows.reduce((best, r, i) => (r.f > rows[best].f ? i : best), 0);
  const f1 = rows[k].f, f0 = k > 0 ? rows[k - 1].f : 0, f2 = k < rows.length - 1 ? rows[k + 1].f : 0;
  const den = 2 * f1 - f0 - f2;
  const mode = den === 0 ? NaN : rows[k].lo + ((f1 - f0) / den) * (rows[k].hi - rows[k].lo);
  const variance = rows.reduce((a, r, i) => a + r.f * (mids[i] - mean) ** 2, 0) / n;
  return { n, mean: clean(mean), median: clean(median), mode: clean(mode), sd: clean(Math.sqrt(variance)), table, adjusted: gap > 0, modalClass: rows[k], medianClass: mr };
}

// ---------------------------------------------------------------- probability

export function twoEvents(pa: number, pb: number, rel: "independent" | "exclusive" | "given", pab = NaN) {
  const inter = rel === "independent" ? pa * pb : rel === "exclusive" ? 0 : pab;
  const union = pa + pb - inter;
  return { inter, union, aGivenB: pb > 0 ? inter / pb : NaN, bGivenA: pa > 0 ? inter / pa : NaN, notA: 1 - pa, notB: 1 - pb, neither: 1 - union, exactlyOne: union - inter };
}
/** Number of ways to roll each total with n dice of `sides` faces. */
export function diceDistribution(n: number, sides: number): Map<number, bigint> {
  let dist = new Map<number, bigint>([[0, BigInt(1)]]);
  for (let i = 0; i < n; i++) {
    const next = new Map<number, bigint>();
    for (const [s, w] of dist) for (let f = 1; f <= sides; f++) next.set(s + f, (next.get(s + f) ?? BigInt(0)) + w);
    dist = next;
  }
  return dist;
}

// ---------------------------------------------------------------- sets

export const parseSet = (text: string) => [...new Set(text.replace(/[{}]/g, "").split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean))];
export function setOps(a: string[], b: string[], u: string[] = []) {
  const A = new Set(a);
  const B = new Set(b);
  const universe = u.length ? u : [...new Set([...a, ...b])];
  return {
    union: [...new Set([...a, ...b])], inter: a.filter((x) => B.has(x)), aMinusB: a.filter((x) => !B.has(x)), bMinusA: b.filter((x) => !A.has(x)),
    sym: [...a.filter((x) => !B.has(x)), ...b.filter((x) => !A.has(x))], aComp: universe.filter((x) => !A.has(x)), bComp: universe.filter((x) => !B.has(x)),
    aSubB: a.every((x) => B.has(x)), bSubA: b.every((x) => A.has(x)), outsideU: u.length ? [...a, ...b].filter((x) => !u.includes(x)) : [],
  };
}

// ---------------------------------------------------------------- numbers

/** Significant figures as typed, by school rules (trailing zeros count only after a decimal point). */
export function sigFigs(s: string): number | null {
  const t = s.trim().replace(/^[+-]/, "").replace(/,/g, "");
  const m = t.match(/^(\d*)(?:\.(\d*))?(?:e[+-]?\d+)?$/i);
  if (!m || (!m[1] && !m[2])) return null;
  const int = m[1] ?? "";
  if (m[2] !== undefined) return (int + m[2]).replace(/^0+/, "").length || 1;
  return int.replace(/^0+/, "").replace(/0+$/, "").length || 1;
}
export const toSigFigs = (x: number, n: number) => Number(x.toPrecision(Math.min(Math.max(1, Math.round(n)), 21)));
export function engineering(x: number) {
  if (x === 0) return { mantissa: 0, exp: 0 };
  const e = Math.floor(Math.log10(Math.abs(x)) / 3) * 3;
  return { mantissa: clean(x / 10 ** e), exp: e };
}

/** a ÷ b for whole numbers: quotient, remainder, decimal with the repeating block in brackets, and schoolbook steps. */
export function longDivision(a: bigint, b: bigint) {
  const Z = BigInt(0);
  const TEN = BigInt(10);
  if (b === Z) return null;
  const negative = a < Z !== b < Z;
  const A = a < Z ? -a : a;
  const B = b < Z ? -b : b;
  const q = A / B;
  const r = A % B;
  const steps: { part: bigint; digit: bigint; sub: bigint; rem: bigint }[] = [];
  let cur = Z;
  for (const ch of A.toString()) {
    cur = cur * TEN + BigInt(ch);
    const digit = cur / B;
    const sub = digit * B;
    if (steps.length || digit > Z) steps.push({ part: cur, digit, sub, rem: cur - sub });
    cur -= sub;
  }
  const seen = new Map<string, number>();
  let rem = r;
  let digits = "";
  let repeatAt = -1;
  while (rem !== Z && digits.length < 200) {
    const key = rem.toString();
    if (seen.has(key)) {
      repeatAt = seen.get(key)!;
      break;
    }
    seen.set(key, digits.length);
    rem *= TEN;
    digits += (rem / B).toString();
    rem %= B;
  }
  const body = !digits ? q.toString() : repeatAt >= 0 ? `${q}.${digits.slice(0, repeatAt)}(${digits.slice(repeatAt)})` : `${q}.${digits}${rem !== Z ? "…" : ""}`;
  return { quotient: negative ? -q : q, remainder: r, decimal: (negative && A !== Z ? "−" : "") + body, steps, repeating: repeatAt >= 0 };
}

export function factorialBig(n: number): bigint {
  let f = BigInt(1);
  for (let i = 2; i <= n; i++) f *= BigInt(i);
  return f;
}
export function trailingZeros(n: number) {
  let z = 0;
  for (let p = 5; p <= n; p *= 5) z += Math.floor(n / p);
  return z;
}

// ---------------------------------------------------------------- vectors (class 12)

export type Vec3 = [number, number, number];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export function vectorInfo(a: Vec3, b: Vec3) {
  const d = dot(a, b);
  const na = norm(a);
  const nb = norm(b);
  const c = cross(a, b);
  const cos = na && nb ? Math.max(-1, Math.min(1, d / (na * nb))) : NaN;
  return {
    dot: clean(d), cross: c.map((x) => clean(x)) as Vec3, magA: clean(na), magB: clean(nb), angle: clean((Math.acos(cos) * 180) / Math.PI),
    projAonB: nb ? clean(d / nb) : NaN, parallelogram: clean(norm(c)), triangle: clean(norm(c) / 2),
    unitA: na ? (a.map((x) => clean(x / na)) as Vec3) : null, perpendicular: Math.abs(d) < 1e-12, parallel: norm(c) < 1e-12 && na > 0 && nb > 0,
  };
}
/** Parses "2i + 3j - k", "(2, 3, -1)" or "2 3 -1". */
export function parseVector(text: string): Vec3 | null {
  const s = text.replace(/\s+/g, "").replace(/−/g, "-");
  if (!s) return null;
  if (/[ijk]/i.test(s)) {
    const v: Vec3 = [0, 0, 0];
    const terms = s.replace(/(?!^)-/g, "+-").split("+").filter(Boolean);
    for (const t of terms) {
      const m = t.match(/^(-?)(\d*\.?\d*)\*?([ijk])$/i);
      if (!m) return null;
      const k = "ijk".indexOf(m[3].toLowerCase());
      v[k] += (m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : 1);
    }
    return v;
  }
  const parts = s.replace(/[()[\]<>]/g, "").split(/,/).filter((x) => x !== "");
  const nums = (parts.length > 1 ? parts : text.trim().split(/\s+/)).map(Number);
  if (nums.length < 2 || nums.length > 3 || nums.some((x) => !Number.isFinite(x))) return null;
  return [nums[0], nums[1], nums[2] ?? 0];
}
export function percentError(measured: number, actual: number) {
  const abs = Math.abs(measured - actual);
  return { abs, rel: abs / Math.abs(actual), pct: (abs / Math.abs(actual)) * 100 };
}
