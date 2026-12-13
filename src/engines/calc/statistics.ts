/**
 * University statistics: t, chi-square and F distributions (via regularized incomplete gamma and beta functions),
 * hypothesis tests, correlation, regression, quartiles, binomial and Poisson; plus grade-point systems.
 * Numerical methods follow Numerical Recipes (Lanczos log-gamma, series and continued fractions).
 */
import { normalCdf } from "./math";

export { normalCdf };

const LANCZOS = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
export function lgamma(x: number): number {
  let y = x;
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let ser = 1.000000000190015;
  for (const c of LANCZOS) ser += c / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

/** Regularized lower incomplete gamma P(a, x). */
export function gammaP(a: number, x: number): number {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let sum = 1 / a;
    let del = sum;
    for (let n = 1; n < 500; n++) {
      del *= x / (a + n);
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-15) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
  }
  // continued fraction for Q(a, x)
  let b = x + 1 - a;
  let c = 1 / 1e-300;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
}

function betacf(a: number, b: number, x: number): number {
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < 1e-300) d = 1e-300;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 500; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = 1 + aa / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = 1 + aa / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return h;
}
/** Regularized incomplete beta I_x(a, b). */
export function betaI(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}

/** P(T ≤ t) for Student's t with df degrees of freedom. */
export function tCdf(t: number, df: number): number {
  const tail = 0.5 * betaI(df / 2, 0.5, df / (df + t * t));
  return t >= 0 ? 1 - tail : tail;
}
export const chiSquareCdf = (x: number, df: number) => (x <= 0 ? 0 : gammaP(df / 2, x / 2));
export const fCdf = (f: number, d1: number, d2: number) => (f <= 0 ? 0 : betaI(d1 / 2, d2 / 2, (d1 * f) / (d1 * f + d2)));

/** Inverts a CDF by bisection on [lo, hi]. */
function invert(cdf: (x: number) => number, p: number, lo: number, hi: number) {
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
export const tInv = (p: number, df: number) => invert((x) => tCdf(x, df), p, -1e3, 1e3);
export const normalInv = (p: number) => invert(normalCdf, p, -40, 40);

// ---------------------------------------------------------------- descriptive helpers

export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export function variance(xs: number[], sample = true) {
  const m = mean(xs);
  return xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - (sample ? 1 : 0));
}
export const sd = (xs: number[]) => Math.sqrt(variance(xs));

/** Quantile by linear interpolation between order statistics (Excel QUARTILE.INC, R type 7). */
export function quantile(sorted: number[], p: number) {
  const h = (sorted.length - 1) * p;
  const lo = Math.floor(h);
  return sorted[lo] + (h - lo) * ((sorted[Math.min(lo + 1, sorted.length - 1)] ?? sorted[lo]) - sorted[lo]);
}
export function fiveNumber(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b);
  const q1 = quantile(s, 0.25), q2 = quantile(s, 0.5), q3 = quantile(s, 0.75);
  const iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
  return { min: s[0], q1, median: q2, q3, max: s[s.length - 1], iqr, outliers: s.filter((x) => x < lo || x > hi), fences: [lo, hi] as [number, number], sorted: s };
}
/** Percentile rank of x: share of values below x plus half of those equal (mid-rank). */
export function percentileRank(xs: number[], x: number) {
  const below = xs.filter((v) => v < x).length;
  const equal = xs.filter((v) => v === x).length;
  return ((below + equal / 2) / xs.length) * 100;
}

// ---------------------------------------------------------------- tests

export interface TestResult { t: number; df: number; pTwo: number; pOne: number; diff: number; se: number; ci: [number, number]; d: number }
const finish = (t: number, df: number, diff: number, se: number, d: number, conf = 0.95): TestResult => {
  const tc = tInv(1 - (1 - conf) / 2, df);
  const pOne = 1 - tCdf(Math.abs(t), df);
  return { t, df, pTwo: 2 * pOne, pOne, diff, se, ci: [diff - tc * se, diff + tc * se], d };
};
export function oneSampleT(xs: number[], mu: number, conf = 0.95) {
  const s = sd(xs);
  const se = s / Math.sqrt(xs.length);
  const diff = mean(xs) - mu;
  return finish(diff / se, xs.length - 1, diff, se, diff / s, conf);
}
export function pairedT(a: number[], b: number[], conf = 0.95) {
  return oneSampleT(a.map((x, i) => x - b[i]), 0, conf);
}
/** Independent samples: Welch's test by default, or pooled (Student) when equalVar. */
export function twoSampleT(a: number[], b: number[], equalVar = false, conf = 0.95) {
  const [na, nb] = [a.length, b.length];
  const [va, vb] = [variance(a), variance(b)];
  const diff = mean(a) - mean(b);
  const pooled = Math.sqrt(((na - 1) * va + (nb - 1) * vb) / (na + nb - 2));
  if (equalVar) {
    const se = pooled * Math.sqrt(1 / na + 1 / nb);
    return finish(diff / se, na + nb - 2, diff, se, diff / pooled, conf);
  }
  const se = Math.sqrt(va / na + vb / nb);
  const df = (va / na + vb / nb) ** 2 / ((va / na) ** 2 / (na - 1) + (vb / nb) ** 2 / (nb - 1));
  return finish(diff / se, df, diff, se, diff / pooled, conf);
}

export function chiSquareIndependence(table: number[][]) {
  const rows = table.map((r) => r.reduce((a, b) => a + b, 0));
  const cols = table[0].map((_, j) => table.reduce((a, r) => a + r[j], 0));
  const n = rows.reduce((a, b) => a + b, 0);
  const expected = table.map((_, i) => cols.map((c) => (rows[i] * c) / n));
  let chi = 0;
  table.forEach((r, i) => r.forEach((o, j) => (chi += (o - expected[i][j]) ** 2 / expected[i][j])));
  const df = (table.length - 1) * (table[0].length - 1);
  const k = Math.min(table.length, table[0].length);
  return { chi, df, p: 1 - chiSquareCdf(chi, df), expected, n, cramersV: Math.sqrt(chi / (n * (k - 1))), lowExpected: expected.flat().filter((e) => e < 5).length };
}
export function chiSquareGoodness(observed: number[], expected: number[]) {
  const totalO = observed.reduce((a, b) => a + b, 0);
  const totalE = expected.reduce((a, b) => a + b, 0);
  const exp = expected.map((e) => (e * totalO) / totalE); // scale expected counts or proportions to the observed total
  const chi = observed.reduce((a, o, i) => a + (o - exp[i]) ** 2 / exp[i], 0);
  const df = observed.length - 1;
  return { chi, df, p: 1 - chiSquareCdf(chi, df), expected: exp };
}

export function oneWayAnova(groups: number[][]) {
  const all = groups.flat();
  const grand = mean(all);
  const ssb = groups.reduce((a, g) => a + g.length * (mean(g) - grand) ** 2, 0);
  const ssw = groups.reduce((a, g) => a + g.reduce((s, x) => s + (x - mean(g)) ** 2, 0), 0);
  const dfb = groups.length - 1;
  const dfw = all.length - groups.length;
  const f = ssb / dfb / (ssw / dfw);
  return { f, dfb, dfw, ssb, ssw, msb: ssb / dfb, msw: ssw / dfw, p: 1 - fCdf(f, dfb, dfw), eta2: ssb / (ssb + ssw), means: groups.map(mean) };
}

const ranks = (xs: number[]) => {
  const idx = xs.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const r: number[] = Array(xs.length);
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
};
export function pearson(x: number[], y: number[]) {
  const mx = mean(x), my = mean(y);
  let sxy = 0, sxx = 0, syy = 0;
  x.forEach((xi, i) => {
    sxy += (xi - mx) * (y[i] - my);
    sxx += (xi - mx) ** 2;
    syy += (y[i] - my) ** 2;
  });
  return sxy / Math.sqrt(sxx * syy);
}
export function correlation(x: number[], y: number[]) {
  const n = x.length;
  const r = pearson(x, y);
  const t = (r * Math.sqrt(n - 2)) / Math.sqrt(Math.max(1e-300, 1 - r * r));
  const p = Math.abs(r) >= 1 ? 0 : 2 * (1 - tCdf(Math.abs(t), n - 2));
  const cov = x.reduce((a, xi, i) => a + (xi - mean(x)) * (y[i] - mean(y)), 0) / (n - 1);
  return { r, r2: r * r, spearman: pearson(ranks(x), ranks(y)), p, t, cov, n };
}
export function regression(x: number[], y: number[]) {
  const n = x.length;
  const mx = mean(x), my = mean(y);
  const sxx = x.reduce((a, xi) => a + (xi - mx) ** 2, 0);
  const slope = x.reduce((a, xi, i) => a + (xi - mx) * (y[i] - my), 0) / sxx;
  const intercept = my - slope * mx;
  const sse = x.reduce((a, xi, i) => a + (y[i] - (intercept + slope * xi)) ** 2, 0);
  const sst = y.reduce((a, yi) => a + (yi - my) ** 2, 0);
  const se = Math.sqrt(sse / (n - 2));
  const seSlope = se / Math.sqrt(sxx);
  const tSlope = slope / seSlope;
  return { slope, intercept, r2: 1 - sse / sst, se, seSlope, p: n > 2 ? 2 * (1 - tCdf(Math.abs(tSlope), n - 2)) : NaN, n, mx, sxx };
}

// ---------------------------------------------------------------- discrete distributions

const lchoose = (n: number, k: number) => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);
export const binomialPmf = (n: number, p: number, k: number) =>
  k < 0 || k > n ? 0 : p === 0 ? (k === 0 ? 1 : 0) : p === 1 ? (k === n ? 1 : 0) : Math.exp(lchoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
export const poissonPmf = (lambda: number, k: number) => (k < 0 ? 0 : Math.exp(k * Math.log(lambda) - lambda - lgamma(k + 1)));
export function discreteProb(pmf: (k: number) => number, k: number, cmp: "eq" | "le" | "ge" | "lt" | "gt", max: number) {
  let s = 0;
  const from = cmp === "eq" ? k : cmp === "ge" ? k : cmp === "gt" ? k + 1 : 0;
  const to = cmp === "eq" ? k : cmp === "le" ? k : cmp === "lt" ? k - 1 : max;
  for (let i = Math.max(0, from); i <= to; i++) s += pmf(i);
  return Math.min(1, s);
}

// ---------------------------------------------------------------- grade systems

/** US 4.0 scale (most colleges): A/A+ 4.0, A− 3.7, B+ 3.3 … F 0. */
export const US_GRADE: Record<string, number> = { "A+": 4, A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, "D-": 0.7, F: 0 };
/** Indian 10-point grade letters (UGC CBCS): O 10, A+ 9, A 8, B+ 7, B 6, C 5, P 4, F 0. */
export const INDIA_GRADE: Record<string, number> = { O: 10, "A+": 9, A: 8, "B+": 7, B: 6, C: 5, P: 4, F: 0, AB: 0 };

/** Lines like "A, 3", "Maths B+ 4", "8.5 4" → [points, credits]. Grade can be a letter from `scale` or a number. */
export function parseGradeLines(text: string, scale: Record<string, number>) {
  const rows: { label: string; points: number; credits: number }[] = [];
  for (const raw of text.split(/\n/).map((l) => l.trim()).filter(Boolean)) {
    const tokens = raw.split(/[\s,;:|\t]+/).filter(Boolean);
    if (tokens.length < 2) return { error: `"${raw}" needs a grade and credits` };
    const credits = Number(tokens[tokens.length - 1]);
    const g = tokens[tokens.length - 2].toUpperCase().replace("−", "-");
    const points = g in scale ? scale[g] : Number(g);
    if (!Number.isFinite(credits) || credits <= 0 || !Number.isFinite(points)) return { error: `Couldn't read "${raw}". Use: grade credits` };
    rows.push({ label: tokens.slice(0, -2).join(" ") || g, points, credits });
  }
  if (!rows.length) return { error: "Add at least one course" };
  const credits = rows.reduce((a, r) => a + r.credits, 0);
  return { rows, credits, gpa: rows.reduce((a, r) => a + r.points * r.credits, 0) / credits };
}

export function ukClass(mark: number) {
  return mark >= 70 ? "First-class honours (1st)" : mark >= 60 ? "Upper second (2:1)" : mark >= 50 ? "Lower second (2:2)" : mark >= 40 ? "Third-class honours" : "Below honours pass mark";
}
/** Modified Bavarian formula used by German universities (KMK): 1 + 3 × (max − yours) / (max − min pass), clamped 1.0–5.0. */
export function bavarian(yours: number, best: number, minPass: number) {
  const n = 1 + (3 * (best - yours)) / (best - minPass);
  return Math.min(5, Math.max(1, n));
}
