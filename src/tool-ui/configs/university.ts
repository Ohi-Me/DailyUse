/**
 * Wave 3 university tools: statistics tests, distributions, regression, quartiles and grade-point systems.
 * Merged into CALC_CONFIGS by ./calculators.ts. Engine: src/engines/calc/statistics.ts.
 */
import { parseNumberList } from "@/engines/calc/stats";
import {
  bavarian, binomialPmf, chiSquareGoodness, chiSquareIndependence, correlation, discreteProb, fiveNumber, INDIA_GRADE, mean,
  normalCdf, normalInv, oneSampleT, oneWayAnova, pairedT, parseGradeLines, percentileRank, poissonPmf, quantile, regression, sd,
  tInv, twoSampleT, ukClass, US_GRADE, type TestResult,
} from "@/engines/calc/statistics";
import { num, type FieldDef, type Values } from "../parts/fields";
import type { CalcConfig, CalcStat } from "../templates/calc-types";
import { sci } from "./science";

const ok = (...xs: number[]) => xs.every((x) => Number.isFinite(x));
const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);
type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, step: "any", ...extra });
const hinted = (f: FieldDef, hint: string): FieldDef => ({ ...f, hint });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const area = (id: string, label: string, def: string, placeholder?: string, rows = 3): FieldDef => ({ id, label, kind: "textarea", default: def, placeholder, rows, mono: true });
const showIf = (f: FieldDef, when: (v: Values) => boolean): FieldDef => ({ ...f, show: when });

const q = (label: string, value: number, unit?: string, big = false): CalcStat => ({ label, value: sci(value, 5), unit, big });
const t = (label: string, value: string, big = false): CalcStat => ({ label, value, big });
const pct = (x: number) => `${sci(x * 100, 5)}%`;
const pFmt = (p: number) => (p < 0.0001 ? "< 0.0001" : sci(p, 4));
const verdict = (p: number, alpha: number): CalcStat => ({ label: `At α = ${alpha}`, value: p < alpha ? "Significant: reject H₀" : "Not significant: can't reject H₀", tone: p < alpha ? "good" : "warn" });
const CONF: [string, string][] = [["0.95", "95%"], ["0.9", "90%"], ["0.99", "99%"]];
const ALPHA: [string, string][] = [["0.05", "0.05"], ["0.01", "0.01"], ["0.1", "0.10"]];

function list(text: string | undefined, label: string, min = 2): number[] | { error: string } {
  const { values, bad } = parseNumberList(text ?? "");
  if (bad.length) return { error: `${label}: couldn't read ${bad.slice(0, 3).join(", ")}` };
  if (values.length < min) return { error: `${label} needs at least ${min} numbers` };
  return values;
}
const isErr = (x: unknown): x is { error: string } => typeof x === "object" && x !== null && "error" in x;

function testStats(r: TestResult, alpha: number, conf: number, unitDiff: string): CalcStat[] {
  return [
    q("t statistic", r.t, undefined, true), t("p-value (two-tailed)", pFmt(r.pTwo), true), verdict(r.pTwo, alpha),
    t("p-value (one-tailed)", pFmt(r.pOne)), q("Degrees of freedom", r.df), q(unitDiff, r.diff), q("Standard error", r.se),
    t(`${conf * 100}% confidence interval`, `${sci(r.ci[0], 5)} to ${sci(r.ci[1], 5)}`), q("Effect size (Cohen's d)", r.d),
  ];
}

export const CALC_CONFIGS_UNIVERSITY: Record<string, CalcConfig> = {
  "calculators.t-test": {
    fields: [
      seg("kind", "Test", [["two", "Two independent samples"], ["paired", "Paired samples"], ["one", "One sample"]]),
      hinted(area("a", "Sample A", "23, 25, 28, 30, 32, 27, 26"), "Numbers separated by commas, spaces or new lines."),
      showIf(area("b", "Sample B", "20, 22, 21, 25, 24, 23, 22"), (v) => v.kind !== "one"),
      showIf(numF("mu", "Hypothesised mean (μ₀)", "25"), (v) => v.kind === "one"),
      showIf(seg("eq", "Variances", [["welch", "Unequal (Welch)"], ["pooled", "Equal (Student)"]]), (v) => v.kind === "two"),
      select("alpha", "Significance level", ALPHA), select("conf", "Confidence", CONF),
    ],
    compute: (v) => {
      const a = list(v.a, "Sample A");
      if (isErr(a)) return a;
      const alpha = Number(v.alpha), conf = Number(v.conf);
      if (v.kind === "one") {
        const mu = num(v.mu);
        if (!ok(mu)) return null;
        if (sd(a) === 0) return { error: "All values are identical, so the test can't be run" };
        return { stats: [...testStats(oneSampleT(a, mu, conf), alpha, conf, "Mean − μ₀"), q("Sample mean", mean(a)), q("Sample SD", sd(a))], note: "t = (x̄ − μ₀) ÷ (s/√n), df = n − 1." };
      }
      const b = list(v.b, "Sample B");
      if (isErr(b)) return b;
      if (v.kind === "paired") {
        if (a.length !== b.length) return { error: `Paired samples need the same count (A has ${a.length}, B has ${b.length})` };
        if (sd(a.map((x, i) => x - b[i])) === 0) return { error: "Every difference is identical, so the test can't be run" };
        return { stats: testStats(pairedT(a, b, conf), alpha, conf, "Mean difference (A − B)"), note: "Tests whether the mean of the paired differences is zero; df = n − 1." };
      }
      if (sd(a) === 0 && sd(b) === 0) return { error: "Both samples have no spread" };
      const r = twoSampleT(a, b, v.eq === "pooled", conf);
      return {
        stats: [...testStats(r, alpha, conf, "Difference in means (A − B)"), q("Mean A", mean(a)), q("Mean B", mean(b)), q("SD A", sd(a)), q("SD B", sd(b))],
        note: v.eq === "pooled" ? "Student's t-test assumes equal variances; df = n₁ + n₂ − 2." : "Welch's t-test doesn't assume equal variances (Welch–Satterthwaite df). It's the safer default.",
      };
    },
  },
  "calculators.chi-square": {
    fields: [
      seg("kind", "Test", [["ind", "Independence (contingency table)"], ["gof", "Goodness of fit"]]),
      showIf(hinted(area("table", "Observed counts", "20 30\n25 25\n15 35", "", 4), "One row per line, columns separated by spaces or commas."), (v) => v.kind !== "gof"),
      showIf(area("obs", "Observed counts", "50, 30, 20"), (v) => v.kind === "gof"),
      showIf(hinted(area("exp", "Expected counts or proportions", "1, 1, 1"), "Leave as 1, 1, 1 for 'all equal'. Proportions are scaled to the observed total."), (v) => v.kind === "gof"),
      select("alpha", "Significance level", ALPHA),
    ],
    compute: (v) => {
      const alpha = Number(v.alpha);
      if (v.kind === "gof") {
        const o = list(v.obs, "Observed");
        const e = list(v.exp, "Expected");
        if (isErr(o)) return o;
        if (isErr(e)) return e;
        if (o.length !== e.length) return { error: "Observed and expected need the same number of categories" };
        if (e.some((x) => x <= 0)) return { error: "Expected values must be positive" };
        const r = chiSquareGoodness(o, e);
        return { stats: [q("χ² statistic", r.chi, undefined, true), t("p-value", pFmt(r.p), true), verdict(r.p, alpha), q("Degrees of freedom", r.df)], table: { caption: "Observed vs expected", head: ["Category", "Observed", "Expected"], rows: o.map((x, i) => [i + 1, x, sci(r.expected[i], 5)]) }, note: "χ² = Σ (O − E)² / E, df = categories − 1." };
      }
      const rows = (v.table ?? "").trim().split(/\n+/).map((l) => l.trim().split(/[\s,;]+/).filter(Boolean).map(Number));
      if (rows.length < 2 || rows[0].length < 2) return { error: "Enter at least a 2 × 2 table" };
      if (rows.some((r) => r.length !== rows[0].length || r.some((x) => !Number.isFinite(x) || x < 0))) return { error: "Every row needs the same number of non-negative counts" };
      const r = chiSquareIndependence(rows);
      if (!Number.isFinite(r.chi)) return { error: "A whole row or column is zero; remove it" };
      return {
        stats: [q("χ² statistic", r.chi, undefined, true), t("p-value", pFmt(r.p), true), verdict(r.p, alpha), q("Degrees of freedom", r.df), q("Cramér's V (effect size)", r.cramersV), q("Total (n)", r.n)],
        table: { caption: "Expected counts", head: ["Row", ...rows[0].map((_, j) => `Col ${j + 1}`)], rows: r.expected.map((e, i) => [i + 1, ...e.map((x) => sci(x, 4))]) },
        note: `df = (rows − 1)(columns − 1).${r.lowExpected ? ` ${r.lowExpected} expected count(s) are below 5, so the result may be unreliable; consider Fisher's exact test.` : ""}`,
      };
    },
  },
  "calculators.anova": {
    fields: [hinted(area("groups", "Groups (one per line)", "85, 86, 88, 75, 78\n91, 92, 93, 85, 87\n79, 78, 88, 94, 92", "", 4), "Each line is one group; values separated by commas or spaces."), select("alpha", "Significance level", ALPHA)],
    compute: (v) => {
      const lines = (v.groups ?? "").split(/\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) return lines.length ? { error: "Enter at least two groups" } : null;
      const groups: number[][] = [];
      for (const [i, l] of lines.entries()) {
        const g = list(l, `Group ${i + 1}`);
        if (isErr(g)) return g;
        groups.push(g);
      }
      const r = oneWayAnova(groups);
      if (!Number.isFinite(r.f)) return { error: "There's no variation within the groups" };
      return {
        stats: [q("F statistic", r.f, undefined, true), t("p-value", pFmt(r.p), true), verdict(r.p, Number(v.alpha)), q("η² (effect size)", r.eta2)],
        table: { caption: "ANOVA table", head: ["Source", "SS", "df", "MS", "F"], rows: [["Between groups", sci(r.ssb, 5), r.dfb, sci(r.msb, 5), sci(r.f, 5)], ["Within groups", sci(r.ssw, 5), r.dfw, sci(r.msw, 5), ""], ["Total", sci(r.ssb + r.ssw, 5), r.dfb + r.dfw, "", ""]] },
        note: `Group means: ${r.means.map((m) => sci(m, 4)).join(", ")}. A significant F says at least one mean differs; a post-hoc test (e.g. Tukey) says which.`,
      };
    },
  },
  "calculators.correlation": {
    fields: [area("x", "X values", "1, 2, 3, 4, 5, 6, 7, 8"), area("y", "Y values", "2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1")],
    compute: (v) => {
      const x = list(v.x, "X", 3), y = list(v.y, "Y", 3);
      if (isErr(x)) return x;
      if (isErr(y)) return y;
      if (x.length !== y.length) return { error: `X has ${x.length} values and Y has ${y.length}; they must match` };
      if (sd(x) === 0 || sd(y) === 0) return { error: "One of the lists has no variation" };
      const r = correlation(x, y);
      const a = Math.abs(r.r);
      const strength = a >= 0.8 ? "Very strong" : a >= 0.6 ? "Strong" : a >= 0.4 ? "Moderate" : a >= 0.2 ? "Weak" : "Very weak or none";
      return {
        stats: [q("Pearson r", r.r, undefined, true), q("r² (shared variance)", r.r2), q("Spearman ρ (rank)", r.spearman), t("Strength", `${strength} ${r.r > 0 ? "positive" : r.r < 0 ? "negative" : ""}`.trim()), t("p-value (r ≠ 0)", pFmt(r.p)), q("Covariance", r.cov), q("Pairs (n)", r.n)],
        note: "Pearson measures straight-line relationships; Spearman measures any steady (monotonic) one. Correlation isn't causation.",
      };
    },
  },
  "calculators.linear-regression": {
    fields: [area("x", "X values", "1, 2, 3, 4, 5"), area("y", "Y values", "2, 4, 5, 4, 5"), hinted(numF("x0", "Predict Y at X =", "6"), "Optional.")],
    compute: (v) => {
      const x = list(v.x, "X", 3), y = list(v.y, "Y", 3);
      if (isErr(x)) return x;
      if (isErr(y)) return y;
      if (x.length !== y.length) return { error: `X has ${x.length} values and Y has ${y.length}; they must match` };
      if (sd(x) === 0) return { error: "All X values are identical" };
      const r = regression(x, y);
      const x0 = num(v.x0);
      const pred = ok(x0) ? r.intercept + r.slope * x0 : NaN;
      const tc = tInv(0.975, r.n - 2);
      const sePred = ok(x0) ? r.se * Math.sqrt(1 + 1 / r.n + (x0 - r.mx) ** 2 / r.sxx) : NaN;
      return {
        stats: [t("Equation", `y = ${sci(r.slope, 5)}x ${r.intercept < 0 ? "−" : "+"} ${sci(Math.abs(r.intercept), 5)}`, true), q("Slope (b)", r.slope), q("Intercept (a)", r.intercept), q("R²", r.r2), q("Standard error of estimate", r.se), t("p-value (slope ≠ 0)", pFmt(r.p)), ...(ok(pred) ? [q(`Predicted Y at X = ${sci(x0)}`, pred, undefined, true), t("95% prediction interval", `${sci(pred - tc * sePred, 5)} to ${sci(pred + tc * sePred, 5)}`)] : [])],
        note: "Least squares: b = Σ(x − x̄)(y − ȳ)/Σ(x − x̄)², a = ȳ − b·x̄. Predictions far outside your X range are unreliable.",
      };
    },
  },
  "calculators.confidence-interval": {
    fields: [
      seg("kind", "For a", [["mean", "Mean"], ["prop", "Proportion"]]),
      showIf(numF("m", "Sample mean", "72.5"), (v) => v.kind !== "prop"), showIf(numF("s", "Standard deviation", "8.2", { min: 0 }), (v) => v.kind !== "prop"),
      showIf(numF("x", "Successes", "54", { min: 0, step: 1 }), (v) => v.kind === "prop"),
      numF("n", "Sample size (n)", "40", { min: 2, step: 1 }), select("conf", "Confidence", CONF),
    ],
    compute: (v) => {
      const n = num(v.n), conf = Number(v.conf);
      if (!pos(n) || n < 2) return null;
      if (v.kind === "prop") {
        const x = num(v.x);
        if (!ok(x) || x < 0 || x > n) return x > n ? { error: "Successes can't exceed the sample size" } : null;
        const p = x / n;
        const z = normalInv(1 - (1 - conf) / 2);
        const me = z * Math.sqrt((p * (1 - p)) / n);
        const den = 1 + (z * z) / n;
        const centre = (p + (z * z) / (2 * n)) / den;
        const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
        return { stats: [t(`${conf * 100}% interval (Wilson)`, `${pct(centre - half)} to ${pct(centre + half)}`, true), t("Sample proportion", pct(p)), t("Normal (Wald) interval", `${pct(Math.max(0, p - me))} to ${pct(Math.min(1, p + me))}`), t("Margin of error (Wald)", `± ${pct(me)}`)], note: "The Wilson interval stays accurate for small samples and proportions near 0% or 100%." };
      }
      const [m, s] = [num(v.m), num(v.s)];
      if (!ok(m) || !pos(s)) return null;
      const tc = tInv(1 - (1 - conf) / 2, n - 1);
      const me = (tc * s) / Math.sqrt(n);
      return { stats: [t(`${conf * 100}% confidence interval`, `${sci(m - me, 6)} to ${sci(m + me, 6)}`, true), t("Margin of error", `± ${sci(me, 5)}`), q("Standard error", s / Math.sqrt(n)), q(`Critical t (df = ${n - 1})`, tc)], note: "CI = x̄ ± t × s/√n, using the t distribution because the population SD is unknown." };
    },
  },
  "calculators.normal-distribution": {
    fields: [
      numF("mu", "Mean (μ)", "100"), numF("sigma", "Standard deviation (σ)", "15", { min: 0 }),
      seg("mode", "Find", [["below", "P(X < a)"], ["above", "P(X > a)"], ["between", "P(a < X < b)"], ["inv", "Value at a percentile"]]),
      showIf(numF("a", "a", "115"), (v) => v.mode !== "inv"), showIf(numF("b", "b", "130"), (v) => v.mode === "between"),
      showIf(numF("p", "Percentile", "95", { min: 0, max: 100 }), (v) => v.mode === "inv"),
    ],
    compute: (v) => {
      const [mu, s] = [num(v.mu), num(v.sigma)];
      if (!ok(mu) || !pos(s)) return null;
      if (v.mode === "inv") {
        const p = num(v.p);
        if (!ok(p) || p <= 0 || p >= 100) return null;
        const z = normalInv(p / 100);
        return { stats: [q(`Value at the ${sci(p)}th percentile`, mu + z * s, undefined, true), q("z-score", z)], note: "x = μ + zσ." };
      }
      const a = num(v.a);
      if (!ok(a)) return null;
      const za = (a - mu) / s;
      if (v.mode === "between") {
        const b = num(v.b);
        if (!ok(b)) return null;
        const zb = (b - mu) / s;
        const pr = Math.abs(normalCdf(zb) - normalCdf(za));
        return { stats: [t(`P(${sci(Math.min(a, b))} < X < ${sci(Math.max(a, b))})`, pct(pr), true), q("z for a", za), q("z for b", zb)], note: "Area under the normal curve between the two z-scores." };
      }
      const below = normalCdf(za);
      return { stats: [t(v.mode === "above" ? `P(X > ${sci(a)})` : `P(X < ${sci(a)})`, pct(v.mode === "above" ? 1 - below : below), true), q("z-score", za), t("Percentile of a", `${sci(below * 100, 4)}th`)], note: "z = (x − μ)/σ. About 68%, 95% and 99.7% of values lie within 1, 2 and 3 σ of the mean." };
    },
  },
  "calculators.binomial-distribution": {
    fields: [numF("n", "Trials (n)", "10", { min: 1, step: 1 }), numF("p", "Probability of success (p)", "0.5", { min: 0, max: 1 }), numF("k", "Successes (k)", "5", { min: 0, step: 1 }), seg("cmp", "P(X …)", [["eq", "= k"], ["le", "≤ k"], ["ge", "≥ k"], ["lt", "< k"], ["gt", "> k"]])],
    compute: (v) => {
      const [n, p, k] = [num(v.n), num(v.p), num(v.k)];
      if (!pos(n) || !Number.isInteger(n) || !ok(p, k) || p < 0 || p > 1 || !Number.isInteger(k) || k < 0) return null;
      if (n > 100000) return { error: "Use up to 100,000 trials" };
      const cmp = (["eq", "le", "ge", "lt", "gt"].includes(v.cmp) ? v.cmp : "eq") as "eq" | "le" | "ge" | "lt" | "gt";
      const pr = discreteProb((i) => binomialPmf(n, p, i), k, cmp, n);
      const sym = { eq: "=", le: "≤", ge: "≥", lt: "<", gt: ">" }[cmp];
      return {
        stats: [t(`P(X ${sym} ${k})`, pct(pr), true), q("Mean (np)", n * p), q("Variance (np(1 − p))", n * p * (1 - p)), q("Standard deviation", Math.sqrt(n * p * (1 - p)))],
        ...(n <= 30 ? { table: { caption: "Distribution", head: ["k", "P(X = k)", "P(X ≤ k)"], rows: Array.from({ length: n + 1 }, (_, i) => [i, pct(binomialPmf(n, p, i)), pct(discreteProb((j) => binomialPmf(n, p, j), i, "le", n))]) } } : {}),
        note: "P(X = k) = C(n, k) pᵏ (1 − p)ⁿ⁻ᵏ.",
      };
    },
  },
  "calculators.poisson-distribution": {
    fields: [numF("lambda", "Average rate (λ)", "3", { min: 0 }), numF("k", "Number of events (k)", "2", { min: 0, step: 1 }), seg("cmp", "P(X …)", [["eq", "= k"], ["le", "≤ k"], ["ge", "≥ k"], ["lt", "< k"], ["gt", "> k"]])],
    compute: (v) => {
      const [l, k] = [num(v.lambda), num(v.k)];
      if (!pos(l) || !ok(k) || !Number.isInteger(k) || k < 0) return null;
      const cmp = (["eq", "le", "ge", "lt", "gt"].includes(v.cmp) ? v.cmp : "eq") as "eq" | "le" | "ge" | "lt" | "gt";
      const max = Math.ceil(l + 12 * Math.sqrt(l) + 30);
      const pr = cmp === "ge" || cmp === "gt" ? 1 - discreteProb((i) => poissonPmf(l, i), cmp === "ge" ? k - 1 : k, "le", max) : discreteProb((i) => poissonPmf(l, i), k, cmp, max);
      const sym = { eq: "=", le: "≤", ge: "≥", lt: "<", gt: ">" }[cmp];
      return {
        stats: [t(`P(X ${sym} ${k})`, pct(Math.max(0, pr)), true), q("Mean and variance (λ)", l), q("Standard deviation", Math.sqrt(l))],
        table: { caption: "Distribution", head: ["k", "P(X = k)"], rows: Array.from({ length: Math.min(max, 25) }, (_, i) => [i, pct(poissonPmf(l, i))]) },
        note: "P(X = k) = λᵏ e^(−λ) / k!. Use for counts of events in a fixed time or space, such as calls per hour.",
      };
    },
  },
  "calculators.quartiles": {
    fields: [area("data", "Data", "12, 15, 17, 19, 21, 22, 25, 28, 30, 45, 95"), hinted(numF("x", "Percentile rank of (optional)", "25"), "Where a single value sits within the data."), hinted(numF("p", "Value at percentile (optional)", "90", { min: 0, max: 100 }), "For example 90 for the 90th percentile.")],
    compute: (v) => {
      const d = list(v.data, "Data", 2);
      if (isErr(d)) return d;
      const f = fiveNumber(d);
      const x = num(v.x), p = num(v.p);
      return {
        stats: [q("Q1 (25th percentile)", f.q1, undefined, true), q("Median (Q2)", f.median, undefined, true), q("Q3 (75th percentile)", f.q3, undefined, true), q("Interquartile range (IQR)", f.iqr), t("Minimum / maximum", `${sci(f.min)} / ${sci(f.max)}`), t("Outliers (1.5 × IQR rule)", f.outliers.length ? f.outliers.map((o) => sci(o)).join(", ") : "None"), ...(ok(x) ? [t(`Percentile rank of ${sci(x)}`, `${sci(percentileRank(d, x), 4)}th`)] : []), ...(ok(p) && p >= 0 && p <= 100 ? [q(`${sci(p)}th percentile`, quantile(f.sorted, p / 100))] : [])],
        note: `Fences: below ${sci(f.fences[0])} or above ${sci(f.fences[1])} count as outliers. Quartiles use linear interpolation (the same as Excel's QUARTILE.INC); textbooks with other methods can differ slightly.`,
      };
    },
  },
  "education.gpa-calculator": {
    fields: [hinted(area("c", "Courses: grade and credits", "Calculus A 4\nPhysics B+ 4\nWriting A- 3\nHistory B 3", "", 5), "One course per line: optional name, letter grade (A, B+, …) or grade points, then credits."), hinted(numF("prev", "Previous cumulative GPA (optional)", ""), "Leave blank for a single term."), showIf(numF("prevc", "Credits behind that GPA", "30", { min: 0 }), (v) => ok(num(v.prev)))],
    compute: (v) => {
      if (!v.c?.trim()) return null;
      const g = parseGradeLines(v.c, US_GRADE);
      if ("error" in g) return { error: g.error };
      const prev = num(v.prev), pc = num(v.prevc);
      const cum = ok(prev) && pos(pc) ? (prev * pc + g.gpa * g.credits) / (pc + g.credits) : NaN;
      return {
        stats: [q("Term GPA", g.gpa, "/ 4.0", true), ...(ok(cum) ? [q("New cumulative GPA", cum, "/ 4.0", true)] : []), q("Credits", g.credits), q("Quality points", g.gpa * g.credits)],
        table: { caption: "Courses", head: ["Course", "Grade points", "Credits", "Quality points"], rows: g.rows.map((r) => [r.label, r.points, r.credits, sci(r.points * r.credits)]) },
        note: "Standard US 4.0 scale: A 4.0, A− 3.7, B+ 3.3, B 3.0 … D 1.0, F 0. Some colleges count A+ as 4.3; type 4.3 directly if yours does.",
      };
    },
  },
  "education.sgpa-cgpa": {
    fields: [
      seg("mode", "Calculate", [["sgpa", "SGPA (one semester)"], ["cgpa", "CGPA (all semesters)"]]),
      showIf(hinted(area("c", "Subjects: grade and credits", "Maths O 4\nPhysics A+ 4\nChemistry A 3\nLab B+ 2", "", 5), "Grade letters O, A+, A, B+, B, C, P, F or grade points (e.g. 8), then credits."), (v) => v.mode !== "cgpa"),
      showIf(hinted(area("s", "Semesters: SGPA and credits", "8.2 22\n7.9 24\n8.6 23", "", 4), "One semester per line: SGPA then total credits."), (v) => v.mode === "cgpa"),
    ],
    compute: (v) => {
      const text = v.mode === "cgpa" ? v.s : v.c;
      if (!text?.trim()) return null;
      const g = parseGradeLines(text, INDIA_GRADE);
      if ("error" in g) return { error: g.error };
      if (g.rows.some((r) => r.points > 10)) return { error: "Grade points go up to 10" };
      return {
        stats: [q(v.mode === "cgpa" ? "CGPA" : "SGPA", g.gpa, "/ 10", true), q("Total credits", g.credits), q("Percentage (× 9.5, CBSE-style rule)", g.gpa * 9.5, "%"), q("Percentage (× 10)", g.gpa * 10, "%")],
        table: { caption: v.mode === "cgpa" ? "Semesters" : "Subjects", head: [v.mode === "cgpa" ? "Semester" : "Subject", v.mode === "cgpa" ? "SGPA" : "Grade point", "Credits", "Credit points"], rows: g.rows.map((r, i) => [v.mode === "cgpa" ? `Sem ${i + 1}` : r.label, r.points, r.credits, sci(r.points * r.credits)]) },
        note: "SGPA = Σ(credits × grade points) ÷ Σcredits (UGC CBCS). CGPA weights each semester by its credits. Your university's percentage formula may differ; check its ordinance.",
      };
    },
  },
  "education.uk-degree-classification": {
    fields: [numF("y2", "Year 2 average", "62", { suffix: "%", min: 0, max: 100 }), numF("y3", "Final-year average", "68", { suffix: "%", min: 0, max: 100 }), select("w", "Weighting (year 2 : final year)", [["0.25", "25 : 75"], ["0.333333", "33 : 67 (1 : 2)"], ["0.4", "40 : 60"], ["0.5", "50 : 50"], ["0", "Final year only"]], "0.333333")],
    compute: (v) => {
      const [a, b, w] = [num(v.y2), num(v.y3), num(v.w)];
      if (!ok(a, b, w)) return null;
      const avg = a * w + b * (1 - w);
      const next = avg >= 70 ? null : avg >= 60 ? 70 : avg >= 50 ? 60 : avg >= 40 ? 50 : 40;
      const needed = next === null || w === 1 ? NaN : (next - a * w) / (1 - w);
      return {
        stats: [q("Weighted average", avg, "%", true), t("Classification", ukClass(avg), true), ...(next !== null ? [t(`Final-year average needed for ${ukClass(next)}`, needed > 100 ? "Not reachable" : `${sci(Math.max(needed, 0), 4)}%`)] : [])],
        note: "Typical UK bands: First 70+, 2:1 60–69, 2:2 50–59, Third 40–49. Many universities also round up borderline marks (e.g. 68–69) using rules such as most credits in the higher band.",
      };
    },
  },
  "education.german-grade": {
    fields: [numF("yours", "Your grade", "8.5"), numF("best", "Best possible grade in your system", "10"), numF("min", "Minimum passing grade", "4")],
    compute: (v) => {
      const [y, b, m] = [num(v.yours), num(v.best), num(v.min)];
      if (!ok(y, b, m)) return null;
      if (b === m) return { error: "Best and minimum passing grades can't be equal" };
      const g = bavarian(y, b, m);
      const label = g <= 1.5 ? "sehr gut (very good)" : g <= 2.5 ? "gut (good)" : g <= 3.5 ? "befriedigend (satisfactory)" : g <= 4 ? "ausreichend (sufficient)" : "nicht ausreichend (fail)";
      return { stats: [t("German grade", sci(Math.round(g * 10) / 10, 2), true), t("Meaning", label), q("Unrounded", g)], note: "Modified Bavarian formula: 1 + 3 × (best − yours) ÷ (best − minimum pass). 1.0 is the best German grade and 4.0 the lowest pass. Universities may use their own conversion; check with uni-assist or the admissions office." };
    },
  },
};
