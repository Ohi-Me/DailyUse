/**
 * Wave 2 calculators: maths, home and energy, planning, fitness, clock and grades.
 * Merged into CALC_CONFIGS by ./calculators.ts.
 */
import {
  applianceEnergy, acTonnage, formatDuration, inverterBackup, ohm, paint, parseNamedNumbers, parseSlabs, rentSplit,
  screenPpi, slabCharge, solarSize, tiles, transferSeconds, tripCost, unitPrices,
} from "@/engines/calc/everyday";
import {
  AREA_SHAPES, circleFrom, divisorCount, FACTOR_LIMIT, formatFraction, fractionOp, fractionValue, gcdLcm, isPrime, mixedNumber,
  neighbourPrimes, parseFraction, parseIntList, parsePairs, permComb, primeFactors, quadratic, sampleSize, simplifyRatio,
  solveProportion, triangleASA, triangleSAS, triangleSSS, twoPoints, VOLUME_SHAPES, weightedAverage, Z_FOR_CONFIDENCE, zScore,
  type Triangle,
} from "@/engines/calc/math";
import { cookingConvert, INGREDIENTS, KITCHEN_UNITS } from "@/engines/convert/units";
import { clockSpan, dayOfYear, hms, hoursFromHm, isLeapYear, isoWeek, isoWeeksInYear, isoWeekStart, parseClock, parseShifts } from "@/engines/date/clock";
import { formatLong, parseYmd, WEEKDAYS } from "@/engines/date/dates";
import {
  averagePrice, cardPayoff, epf, fire, flatVsReducing, goalSip, gratuity, hraExemption, incomeTax, inHandSalary, nps, nsc,
  parseHoldings, prepayment, retirement, roi, ssy, STANDARD_DEDUCTION, swp, type Regime,
} from "@/engines/finance/planning";
import { ACTIVITIES, DIETS, heartZones, leanBodyMass, macros, metCalories, oneRepMax, ovulation, riegel, waistHip, waterIntake } from "@/engines/health/fitness";
import type { Sex } from "@/engines/health/body";
import { num, type FieldDef, type Values } from "../parts/fields";
import type { CalcConfig, CalcResult, CalcStat } from "../templates/calc-types";

const ok = (...xs: number[]) => xs.every((x) => Number.isFinite(x));
const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);
const money = (label: string, value: number, big = false): CalcStat => ({ label, value, fmt: "money", big });
const n = (label: string, value: number, unit?: string, big = false): CalcStat => ({ label, value, unit, big });
const text = (label: string, value: string, big = false, copy = false): CalcStat => ({ label, value, big, copy });
type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, ...extra });
const toggle = (id: string, label: string, def = "false", hint?: string): FieldDef => ({ id, label, kind: "toggle", default: def, hint });
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const sexField: FieldDef = seg("sex", "Sex", [["male", "Male"], ["female", "Female"]]);
const r2 = (x: number, d = 2) => Number(x.toFixed(d)).toLocaleString("en-IN", { maximumFractionDigits: d });
const big = (b: bigint) => {
  const s = b.toLocaleString("en-IN");
  return s.length > 48 ? `${b.toString().slice(0, 12)}… (${b.toString().length} digits)` : s;
};
const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const clock = (sec: number) => {
  const s = (((Math.round(sec / 60) * 60) % 86_400) + 86_400) % 86_400;
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  return `${String(h).padStart(2, "0")}:${mm} (${h % 12 || 12}:${mm} ${h < 12 ? "am" : "pm"})`;
};
const SUP: Record<string, string> = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = (k: number) => (k === 1 ? "" : String(k).replace(/\d/g, (d) => SUP[d]));
const yearsMonths = (m: number) => `${Math.floor(m / 12)} years ${m % 12} months`;

/** Fields for shapes whose dimensions differ: one set per shape, shown only for that shape. */
function shapeFields(shapes: Record<string, { label: string; dims: string[] }>, def: string): FieldDef[] {
  const fields: FieldDef[] = [select("shape", "Shape", Object.entries(shapes).map(([k, s]) => [k, s.label]), def)];
  for (const [key, s] of Object.entries(shapes)) {
    s.dims.forEach((label, k) => fields.push({ ...numF(`${key}${k}`, label, k === 0 ? "10" : "5", { min: 0 }), show: (v: Values) => v.shape === key }));
  }
  return fields;
}
const dims = (v: Values, key: string, count: number) => Array.from({ length: count }, (_, k) => num(v[`${key}${k}`]));

function triangleResult(t: Triangle | null): CalcResult {
  if (!t) return { error: "These values can't form a triangle" };
  return {
    stats: [n("Area", t.area, undefined, true), n("Perimeter", t.perimeter), text("Type", t.kind)],
    table: {
      caption: "Sides and angles", head: ["Side", "Length", "Opposite angle"],
      rows: [["a", r2(t.a, 4), `${r2(t.A, 4)}°`], ["b", r2(t.b, 4), `${r2(t.B, 4)}°`], ["c", r2(t.c, 4), `${r2(t.C, 4)}°`]],
    },
  };
}

const DATA_UNITS: [string, string, number][] = [
  ["KB", "KB", 1e3], ["MB", "MB", 1e6], ["GB", "GB", 1e9], ["TB", "TB", 1e12], ["MiB", "MiB", 2 ** 20], ["GiB", "GiB", 2 ** 30],
];
const SPEED_UNITS: [string, string, number][] = [["kbps", "Kbps", 1e3], ["mbps", "Mbps", 1e6], ["gbps", "Gbps", 1e9], ["MBps", "MB/s", 8e6]];

const TILE_SIZES: [string, string][] = [
  ["60x60", "60 × 60 cm (2 × 2 ft)"], ["80x80", "80 × 80 cm"], ["60x120", "60 × 120 cm"], ["30x30", "30 × 30 cm"], ["30x60", "30 × 60 cm"],
  ["120x120", "120 × 120 cm"], ["custom", "Custom size"],
];

const RACES: [string, number][] = [["5 km", 5], ["10 km", 10], ["Half marathon", 21.0975], ["Marathon", 42.195]];

export const CALC_CONFIGS_2: Record<string, CalcConfig> = {
  // ================================================================== maths
  "calculators.fraction": {
    fields: [
      { id: "a", label: "First fraction", kind: "text", default: "3/4", placeholder: "3/4, 1 1/2 or 0.75" },
      select("op", "Operation", [["+", "Add (+)"], ["-", "Subtract (−)"], ["*", "Multiply (×)"], ["/", "Divide (÷)"]]),
      { id: "b", label: "Second fraction", kind: "text", default: "2/3", placeholder: "2/3" },
    ],
    compute: (v) => {
      if (!v.a?.trim() || !v.b?.trim()) return null;
      const a = parseFraction(v.a);
      const b = parseFraction(v.b);
      if (!a || !b) return { error: "Write fractions like 3/4, 1 1/2 or 0.75" };
      if (v.op === "/" && b.n === BigInt(0)) return { error: "You can't divide by zero" };
      const r = fractionOp(a, b, v.op as "+" | "-" | "*" | "/");
      const sym = v.op === "*" ? "×" : v.op === "/" ? "÷" : v.op === "-" ? "−" : "+";
      return {
        stats: [text("Result", formatFraction(r), true, true), text("Mixed number", mixedNumber(r)), n("Decimal", fractionValue(r))],
        note: `${formatFraction(a)} ${sym} ${formatFraction(b)} = ${formatFraction(r)}, in lowest terms.`,
      };
    },
  },
  "calculators.ratio": {
    fields: [
      seg("mode", "I want to", [["solve", "Find the missing value"], ["simplify", "Simplify a ratio"]]),
      numF("a", "A", "4"), numF("b", "B", "6"),
      { ...numF("c", "C", "10"), hint: "Solves A : B = C : x", show: (v) => v.mode === "solve" },
    ],
    compute: (v) => {
      const [a, b, c] = [num(v.a), num(v.b), num(v.c)];
      if (!pos(a, b)) return null;
      const simple = simplifyRatio([a, b]);
      const stats: CalcStat[] = [];
      if (v.mode === "solve") {
        if (!ok(c)) return null;
        const x = solveProportion(a, b, c);
        stats.push(n("x", x, undefined, true), text("Proportion", `${a} : ${b} = ${c} : ${r2(x, 6)}`));
      }
      stats.push(text("Simplest form", `${simple[0]} : ${simple[1]}`, v.mode === "simplify", true), n("As a decimal (A ÷ B)", a / b));
      return { stats };
    },
  },
  "calculators.weighted-average": {
    fields: [{ id: "pairs", label: "Value and weight, one pair per line", kind: "textarea", default: "85, 30\n72, 30\n90, 40", rows: 6, width: "full", mono: true }],
    compute: (v) => {
      const { pairs, bad } = parsePairs(v.pairs ?? "");
      if (bad.length) return { error: `Can't read: ${bad.slice(0, 3).join(" · ")}` };
      if (!pairs.length) return null;
      const w = weightedAverage(pairs);
      if (w.totalWeight === 0) return { error: "The weights add up to zero" };
      const plain = pairs.reduce((s, [x]) => s + x, 0) / pairs.length;
      return {
        stats: [n("Weighted average", w.average, undefined, true), n("Total weight", w.totalWeight), n("Plain average (unweighted)", plain)],
        table: { caption: "Contribution of each value", head: ["Value", "Weight", "Value × weight"], rows: pairs.map(([x, wt]) => [x, wt, x * wt]), fmt: ["number", "number", "number"] },
      };
    },
  },
  "calculators.lcm-gcd": {
    fields: [{ id: "list", label: "Whole numbers", kind: "text", default: "12, 18, 30", placeholder: "12, 18, 30", width: "full" }],
    compute: (v) => {
      const { values, bad } = parseIntList(v.list ?? "");
      if (bad.length) return { error: `Only whole numbers, please: ${bad.slice(0, 3).join(", ")}` };
      if (values.length < 2) return null;
      if (values.length > 100) return { error: "Enter 100 numbers or fewer" };
      const r = gcdLcm(values);
      return {
        stats: [text("GCD (HCF)", big(r.gcd), true, true), text("LCM", big(r.lcm), true, true)],
        note: r.gcd === BigInt(1) ? "The GCD is 1, so these numbers are co-prime." : undefined,
      };
    },
  },
  "calculators.prime-factors": {
    fields: [numF("n", "Number", "360", { min: 2, step: 1 })],
    compute: (v) => {
      const x = num(v.n);
      if (!ok(x)) return null;
      if (!Number.isInteger(x) || x < 2) return { error: "Enter a whole number of 2 or more" };
      if (x > FACTOR_LIMIT) return { error: "Enter a number up to 1,000,000,000,000,000" };
      const f = primeFactors(x);
      const prime = isPrime(x);
      const stats: CalcStat[] = [
        { label: "Prime?", value: prime ? "Yes, it's prime" : "No, it's composite", big: true, tone: prime ? "good" : undefined },
        text("Prime factorisation", f.map(([p, k]) => `${p.toLocaleString("en-IN")}${sup(k)}`).join(" × "), true, true),
        n("Number of divisors", divisorCount(f)),
      ];
      if (x <= 1e12) {
        const nb = neighbourPrimes(x);
        stats.push(text("Nearest primes", `${nb.below?.toLocaleString("en-IN") ?? "none"} and ${nb.above?.toLocaleString("en-IN") ?? "—"}`));
      }
      return { stats };
    },
  },
  "calculators.quadratic": {
    fields: [numF("a", "a (x²)", "1"), numF("b", "b (x)", "-3"), numF("c", "c", "2")],
    compute: (v) => {
      const [a, b, c] = [num(v.a), num(v.b), num(v.c)];
      if (!ok(a, b, c)) return null;
      const q = quadratic(a, b, c);
      const eq = `${a}x² ${b < 0 ? "−" : "+"} ${Math.abs(b)}x ${c < 0 ? "−" : "+"} ${Math.abs(c)} = 0`;
      switch (q.kind) {
        case "two":
          return { stats: [text("Roots", `x = ${r2(q.x1, 6)} and x = ${r2(q.x2, 6)}`, true, true), n("Discriminant (b² − 4ac)", q.disc), text("Vertex", `(${r2(-b / (2 * a), 6)}, ${r2(c - (b * b) / (4 * a), 6)})`)], note: `${eq}: two real roots.` };
        case "one":
          return { stats: [text("Root", `x = ${r2(q.x, 6)}`, true, true), n("Discriminant", 0)], note: `${eq}: one repeated root.` };
        case "complex":
          return { stats: [text("Roots", `x = ${r2(q.re, 6)} ± ${r2(q.im, 6)}i`, true, true), n("Discriminant", q.disc)], note: `${eq}: no real roots, two complex roots.` };
        case "linear":
          return { stats: [text("Root", `x = ${r2(q.x, 6)}`, true, true)], note: "a is 0, so this is a linear equation." };
        default:
          return { error: q.kind === "all" ? "0 = 0 is true for every x" : "No value of x works" };
      }
    },
  },
  "calculators.permutation-combination": {
    fields: [numF("n", "Total items (n)", "10", { min: 0, step: 1 }), numF("r", "Chosen (r)", "3", { min: 0, step: 1 }), toggle("rep", "Repetition allowed")],
    compute: (v) => {
      const [N, R] = [num(v.n), num(v.r)];
      if (!ok(N, R)) return null;
      if (!Number.isInteger(N) || !Number.isInteger(R) || N < 0 || R < 0) return { error: "Enter whole numbers of 0 or more" };
      if (N > 2000 || R > 2000) return { error: "Enter n and r up to 2,000" };
      const rep = v.rep === "true";
      if (!rep && R > N) return { error: "r can't be bigger than n without repetition" };
      const p = permComb(N, R, rep);
      return {
        stats: [text("Permutations (order matters)", big(p.permutations), true, true), text("Combinations (order doesn't)", big(p.combinations), true, true)],
        note: rep ? "With repetition: nʳ arrangements and C(n + r − 1, r) selections." : "nPr = n! ÷ (n − r)!  ·  nCr = n! ÷ (r! (n − r)!)",
      };
    },
  },
  "calculators.triangle": {
    fields: [
      seg("mode", "I know", [["sss", "3 sides"], ["sas", "2 sides + angle"], ["asa", "2 angles + side"]]),
      { ...numF("a", "Side a", "3", { min: 0 }), show: (v) => v.mode === "sss" || v.mode === "asa" },
      { ...numF("b", "Side b", "4", { min: 0 }), show: (v) => v.mode !== "asa" },
      { ...numF("c", "Side c", "5", { min: 0 }), show: (v) => v.mode !== "asa" },
      { ...numF("A", "Angle A (between b and c)", "60", { suffix: "°" }), show: (v) => v.mode === "sas" },
      { ...numF("B", "Angle B", "50", { suffix: "°" }), show: (v) => v.mode === "asa" },
      { ...numF("C", "Angle C", "60", { suffix: "°" }), show: (v) => v.mode === "asa" },
    ],
    compute: (v) => {
      const g = (k: string) => num(v[k]);
      if (v.mode === "sas") return ok(g("b"), g("c"), g("A")) ? triangleResult(triangleSAS(g("b"), g("c"), g("A"))) : null;
      if (v.mode === "asa") return ok(g("B"), g("C"), g("a")) ? triangleResult(triangleASA(g("B"), g("C"), g("a"))) : null;
      return ok(g("a"), g("b"), g("c")) ? triangleResult(triangleSSS(g("a"), g("b"), g("c"))) : null;
    },
  },
  "calculators.circle": {
    fields: [select("known", "I know the", [["radius", "Radius"], ["diameter", "Diameter"], ["circumference", "Circumference"], ["area", "Area"]]), numF("value", "Value", "7", { min: 0 })],
    compute: (v) => {
      const x = num(v.value);
      if (!pos(x)) return null;
      const c = circleFrom(v.known as "radius", x);
      return { stats: [n("Radius", c.radius), n("Diameter", c.diameter), n("Circumference", c.circumference, undefined, true), n("Area", c.area, "sq units", true)], note: "Uses π to full precision, not 22/7." };
    },
  },
  "calculators.area": {
    fields: shapeFields(AREA_SHAPES, "rectangle"),
    compute: (v) => {
      const s = AREA_SHAPES[v.shape];
      if (!s) return null;
      const d = dims(v, v.shape, s.dims.length);
      if (!pos(...d)) return null;
      const stats = [n("Area", s.area(d), "sq units", true)];
      if (s.perimeter) stats.push(n("Perimeter", s.perimeter(d), "units"));
      return { stats, note: "Use the same unit for every length; the area comes out in that unit squared." };
    },
  },
  "calculators.volume": {
    fields: shapeFields(VOLUME_SHAPES, "cylinder"),
    compute: (v) => {
      const s = VOLUME_SHAPES[v.shape];
      if (!s) return null;
      const d = dims(v, v.shape, s.dims.length);
      if (!pos(...d)) return null;
      const vol = s.volume(d);
      return { stats: [n("Volume", vol, "cubic units", true), n("Surface area", s.surface(d), "sq units"), n("Litres, if lengths are in cm", vol / 1000)] };
    },
  },
  "calculators.slope-distance": {
    fields: [numF("x1", "x₁", "1"), numF("y1", "y₁", "2"), numF("x2", "x₂", "4"), numF("y2", "y₂", "6")],
    compute: (v) => {
      const [x1, y1, x2, y2] = ["x1", "y1", "x2", "y2"].map((k) => num(v[k]));
      if (!ok(x1, y1, x2, y2)) return null;
      const t = twoPoints(x1, y1, x2, y2);
      const line = t.slope === null || t.intercept === null ? `x = ${x1}` : `y = ${r2(t.slope, 6)}x ${t.intercept < 0 ? "−" : "+"} ${r2(Math.abs(t.intercept), 6)}`;
      return {
        stats: [
          n("Distance", t.distance, undefined, true), text("Slope", t.slope === null ? "Undefined (vertical line)" : r2(t.slope, 6), true),
          text("Midpoint", `(${r2(t.midpoint[0], 6)}, ${r2(t.midpoint[1], 6)})`), text("Line equation", line, false, true), n("Angle with the x-axis", t.angle, "°"),
        ],
      };
    },
  },
  "calculators.z-score": {
    fields: [numF("x", "Value (x)", "85"), numF("mean", "Mean (μ)", "70"), numF("sd", "Standard deviation (σ)", "10", { min: 0 })],
    compute: (v) => {
      const [x, m, sd] = [num(v.x), num(v.mean), num(v.sd)];
      if (!ok(x, m) || !pos(sd)) return null;
      const z = zScore(x, m, sd);
      return {
        stats: [
          n("z-score", z.z, undefined, true), { label: "Percentile (below x)", value: z.below * 100, fmt: "percent", big: true },
          { label: "Above x", value: z.above * 100, fmt: "percent" }, { label: `Within ±${r2(Math.abs(z.z))}σ of the mean`, value: z.within * 100, fmt: "percent" },
        ],
        note: "Percentiles assume the data follows a normal (bell-curve) distribution.",
      };
    },
  },
  "calculators.sample-size": {
    fields: [
      select("conf", "Confidence level", Object.keys(Z_FOR_CONFIDENCE).map((k) => [k, `${k}%`]), "95"),
      numF("margin", "Margin of error", "5", { suffix: "%", min: 0 }),
      numF("p", "Expected proportion", "50", { suffix: "%", hint: "Use 50% if you don't know; it gives the safest (largest) size." } as Partial<NumberField>),
      numF("pop", "Population size (optional)", "", { min: 0, placeholder: "Leave empty if very large" }),
    ],
    compute: (v) => {
      const [e, p, pop] = [num(v.margin), num(v.p), num(v.pop)];
      if (!pos(e) || !ok(p) || p <= 0 || p >= 100) return null;
      const s = sampleSize(v.conf, e, p, pos(pop) ? pop : undefined);
      return {
        stats: [n("Sample size needed", s.n, "responses", true), n("For an unlimited population", Math.ceil(s.n0 - 1e-9))],
        note: "Cochran's formula n₀ = z²·p(1 − p) ÷ e², with the finite-population correction n = n₀ ÷ (1 + (n₀ − 1) ÷ N) when you give a population.",
      };
    },
  },

  // ================================================================== everyday, home and energy
  "calculators.unit-price": {
    fields: [
      numF("p1", "Pack A price", "120", { min: 0 }), numF("q1", "Pack A quantity", "500", { min: 0 }),
      numF("p2", "Pack B price", "210", { min: 0 }), numF("q2", "Pack B quantity", "1000", { min: 0 }),
      numF("p3", "Pack C price (optional)", "", { min: 0 }), numF("q3", "Pack C quantity", "", { min: 0 }),
      { id: "unit", label: "Quantity unit", kind: "text", default: "g", placeholder: "g, ml, pieces" },
    ],
    compute: (v) => {
      const items = [1, 2, 3].map((k) => ({ name: "ABC"[k - 1], price: num(v[`p${k}`]), qty: num(v[`q${k}`]) })).filter((i) => pos(i.price, i.qty));
      if (items.length < 2) return null;
      const u = v.unit?.trim() || "unit";
      const r = unitPrices(items);
      return {
        stats: [text("Best value", `Pack ${items[r.best].name}`, true), ...items.map((it, k) => n(`Pack ${it.name}, per 100 ${u}`, r.per[k] * 100))],
        table: { caption: "Compared with the best value", head: ["Pack", `Price per ${u}`, "Costs more by"], rows: items.map((it, k) => [it.name, r2(r.per[k], 4), k === r.best ? "—" : `${r2(((r.per[k] - r.per[r.best]) / r.per[r.best]) * 100)}%`]) },
      };
    },
  },
  "calculators.fuel-cost": {
    money: true,
    fields: [numF("km", "Distance", "350", { suffix: "km", min: 0 }), numF("kmpl", "Mileage", "15", { suffix: "km/l", min: 0 }), numF("price", "Fuel price", "103", { suffix: "per litre", min: 0 }), numF("people", "People sharing", "1", { min: 1, step: 1 }), toggle("round", "Return trip")],
    compute: (v) => {
      const [km, kmpl, price, people] = [num(v.km), num(v.kmpl), num(v.price), num(v.people)];
      if (!pos(km, kmpl, price)) return null;
      const t = tripCost({ km, kmPerL: kmpl, pricePerL: price, people: pos(people) ? Math.round(people) : 1, roundTrip: v.round === "true" });
      return { stats: [money("Fuel cost", t.cost, true), n("Fuel needed", t.litres, "litres"), money("Per person", t.perPerson), money("Cost per km", t.perKm), n("Total distance", t.km, "km")] };
    },
  },
  "calculators.electricity-bill": {
    money: true,
    fields: [
      numF("units", "Units used (kWh)", "350", { min: 0 }),
      { id: "slabs", label: "Tariff slabs (units: rate per unit)", kind: "textarea", default: "100: 3.5\n100: 5\n200: 6.5\n*: 8", rows: 5, mono: true, hint: "Each line covers that many units; * covers the rest. Copy them from your bill or your state's tariff." },
      numF("fixed", "Fixed charge", "100", { min: 0 }),
      numF("duty", "Electricity duty / tax", "5", { suffix: "%", min: 0 }),
    ],
    compute: (v) => {
      const units = num(v.units);
      if (!ok(units) || units < 0) return null;
      const { slabs, bad } = parseSlabs(v.slabs ?? "");
      if (bad.length) return { error: `Can't read slab: ${bad[0]}` };
      if (!slabs.length) return null;
      const c = slabCharge(units, slabs);
      const fixed = num(v.fixed) || 0;
      const duty = ((c.energy + fixed) * (num(v.duty) || 0)) / 100;
      const total = c.energy + fixed + duty;
      return {
        stats: [money("Estimated bill", total, true), money("Energy charge", c.energy), money("Fixed charge", fixed), money("Duty / tax", duty), money("Average per unit", units ? total / units : 0)],
        table: { caption: "Slab by slab", head: ["Units", "Rate", "Amount"], rows: c.rows.map((r) => [`${r.from}–${r.to}`, r.rate, r.amount]), fmt: ["text", "number", "money"] },
        note: "Tariffs differ by state and connection type, and some boards bill all units at a higher slab once you cross a limit. Check your board's tariff order.",
      };
    },
  },
  "calculators.paint": {
    fields: [
      seg("unit", "Measure in", [["m", "Metres"], ["ft", "Feet"]]),
      numF("l", "Room length", "4", { min: 0 }), numF("w", "Room width", "3.5", { min: 0 }), numF("h", "Wall height", "3", { min: 0 }),
      numF("doors", "Doors", "1", { min: 0, step: 1 }), numF("windows", "Windows", "2", { min: 0, step: 1 }),
      numF("coats", "Coats", "2", { min: 1, step: 1 }), { ...numF("coverage", "Coverage per coat", "10", { suffix: "m² per litre" }), hint: "About 9–12 m² per litre for interior emulsion; check the tin." },
      toggle("ceiling", "Paint the ceiling too"),
    ],
    compute: (v) => {
      const f = v.unit === "ft" ? 0.3048 : 1;
      const [l, w, h, cov] = [num(v.l) * f, num(v.w) * f, num(v.h) * f, num(v.coverage)];
      if (!pos(l, w, h, cov)) return null;
      const p = paint({ length: l, width: w, height: h, doors: Math.max(0, num(v.doors) || 0), windows: Math.max(0, num(v.windows) || 0), ceiling: v.ceiling === "true", coats: Math.max(1, num(v.coats) || 1), coverage: cov });
      return {
        stats: [n("Paint needed", p.litres, "litres", true), n("With 10% extra", p.litres * 1.1, "litres"), n("Area to paint", p.area, "m²"), n("Area to paint", p.areaSqft, "sq ft")],
        note: "Subtracts 1.9 m² per door and 1.44 m² per window. Primer and putty are separate.",
      };
    },
  },
  "calculators.tiles": {
    fields: [
      seg("unit", "Room measured in", [["ft", "Feet"], ["m", "Metres"]]),
      numF("l", "Room length", "12", { min: 0 }), numF("w", "Room width", "10", { min: 0 }),
      select("tile", "Tile size", TILE_SIZES),
      { ...numF("tw", "Tile width", "60", { suffix: "cm", min: 0 }), show: (v) => v.tile === "custom" },
      { ...numF("th", "Tile length", "60", { suffix: "cm", min: 0 }), show: (v) => v.tile === "custom" },
      numF("waste", "Extra for cuts and breakage", "10", { suffix: "%", min: 0 }),
      numF("box", "Tiles per box (optional)", "4", { min: 0, step: 1 }),
    ],
    compute: (v) => {
      const f = v.unit === "ft" ? 0.3048 : 1;
      const [l, w] = [num(v.l) * f, num(v.w) * f];
      const [tw, th] = v.tile === "custom" ? [num(v.tw), num(v.th)] : (v.tile ?? "").split("x").map(Number);
      if (!pos(l, w, tw, th)) return null;
      const t = tiles({ areaSqm: l * w, tileW: tw, tileH: th, wastePct: num(v.waste) || 0, perBox: num(v.box) || 0 });
      const stats: CalcStat[] = [n("Tiles to buy", t.count, "tiles", true), n("Floor area", l * w, "m²"), n("Floor area", l * w * 10.763910416709722, "sq ft"), n("Tiles without extra", Math.ceil(t.exact - 1e-9))];
      if (t.boxes) stats.splice(1, 0, n("Boxes", t.boxes, undefined, true));
      return { stats };
    },
  },
  "calculators.ac-tonnage": {
    fields: [
      { ...numF("area", "Room area", "150", { suffix: "sq ft", min: 0 }), hint: "Length × width, e.g. 12 ft × 12.5 ft = 150 sq ft." },
      numF("height", "Ceiling height", "10", { suffix: "ft", min: 0 }),
      numF("people", "People usually in the room", "2", { min: 0, step: 1 }),
      toggle("sunny", "Gets direct afternoon sun"), toggle("top", "Top floor (roof above)"), toggle("kitchen", "Kitchen or open kitchen"),
    ],
    compute: (v) => {
      const [a, h, p] = [num(v.area), num(v.height), num(v.people) || 0];
      if (!pos(a, h)) return null;
      const r = acTonnage({ areaSqft: a, heightFt: h, people: p, sunny: v.sunny === "true", topFloor: v.top === "true", kitchen: v.kitchen === "true" });
      return {
        stats: [text("Suggested AC", r.pick ? `${r.pick} ton` : "More than 3 ton: use two units", true), n("Cooling load", r.tons, "ton"), n("Cooling load", r.btu, "BTU/h")],
        note: "A rule of thumb for Indian summers (about 1 ton per 150 sq ft). Poor insulation, big windows or many appliances need more; ask an installer for a heat-load survey for large rooms.",
      };
    },
  },
  "calculators.solar": {
    fields: [
      numF("kwh", "Monthly electricity use", "300", { suffix: "units (kWh)", min: 0 }),
      { ...numF("sun", "Peak sun hours a day", "5", { min: 0 }), hint: "Most of India gets 4.5–5.5." },
      { ...numF("loss", "System losses", "20", { suffix: "%", min: 0 }), hint: "Inverter, wiring, heat and dust." },
      numF("panel", "Panel size", "540", { suffix: "W", min: 0 }),
    ],
    compute: (v) => {
      const [kwh, sun, loss, panel] = [num(v.kwh), num(v.sun), num(v.loss), num(v.panel)];
      if (!pos(kwh, sun, panel) || !ok(loss) || loss < 0 || loss >= 90) return null;
      const s = solarSize({ monthlyKwh: kwh, sunHours: sun, lossPct: loss, panelW: panel });
      return {
        stats: [n("System size needed", s.kw, "kW", true), n("Panels", s.panels, `× ${panel} W`, true), n("Installed capacity", s.installedKw, "kW"), n("Roof area, about", s.roofSqm, "m²"), n("Yearly generation, about", s.yearlyKwh, "kWh")],
        note: "Roof area assumes about 10 m² (≈ 100 sq ft) of shade-free roof per kW.",
      };
    },
  },
  "calculators.inverter-backup": {
    fields: [
      numF("ah", "Battery capacity", "150", { suffix: "Ah", min: 0 }), numF("volts", "Battery voltage", "12", { suffix: "V", min: 0 }),
      numF("count", "Number of batteries", "1", { min: 1, step: 1 }), { ...numF("load", "Running load", "300", { suffix: "W", min: 0 }), hint: "Fan ≈ 75 W, LED bulb ≈ 9 W, TV ≈ 100 W, Wi-Fi router ≈ 10 W." },
      numF("eff", "Inverter efficiency", "85", { suffix: "%", min: 1 }), numF("dod", "Usable depth of discharge", "80", { suffix: "%", min: 1 }),
    ],
    compute: (v) => {
      const [ah, volts, count, load, eff, dod] = ["ah", "volts", "count", "load", "eff", "dod"].map((k) => num(v[k]));
      if (!pos(ah, volts, count, load, eff, dod)) return null;
      const r = inverterBackup({ ah, volts, batteries: count, loadW: load, efficiencyPct: Math.min(eff, 100), dodPct: Math.min(dod, 100) });
      return {
        stats: [text("Backup time", formatDuration(r.hours * 3600), true), n("Stored energy", r.wh, "Wh"), n("Usable energy", r.usable, "Wh"), n("Inverter rating needed", r.inverterVa, "VA")],
        note: "Tubular lead-acid batteries last longer if you use only about half their capacity; lithium batteries can use 80–90%.",
      };
    },
  },
  "calculators.speed-distance-time": {
    fields: [
      seg("find", "Find", [["time", "Time"], ["speed", "Speed"], ["distance", "Distance"]]),
      { ...numF("speed", "Speed", "60", { suffix: "km/h", min: 0 }), show: (v) => v.find !== "speed" },
      { ...numF("distance", "Distance", "150", { suffix: "km", min: 0 }), show: (v) => v.find !== "distance" },
      { ...numF("h", "Hours", "2", { min: 0 }), show: (v) => v.find !== "time" },
      { ...numF("m", "Minutes", "30", { min: 0 }), show: (v) => v.find !== "time" },
    ],
    compute: (v) => {
      const [s, d] = [num(v.speed), num(v.distance)];
      const t = (num(v.h) || 0) + (num(v.m) || 0) / 60;
      if (v.find === "time") return pos(s, d) ? { stats: [text("Time", formatDuration((d / s) * 3600), true), n("In hours", d / s, "h")] } : null;
      if (v.find === "speed") return pos(d, t) ? { stats: [n("Speed", d / t, "km/h", true), n("Speed", d / t / 3.6, "m/s"), n("Speed", d / t / 1.609344, "mph")] } : null;
      return pos(s, t) ? { stats: [n("Distance", s * t, "km", true), n("Distance", (s * t) / 1.609344, "miles")] } : null;
    },
  },
  "calculators.rent-split": {
    money: true,
    fields: [
      numF("rent", "Total rent", "36000", { min: 0 }),
      { id: "rooms", label: "Each person and their room size", kind: "textarea", default: "Asha 140\nRavi 120\nMeera 100", rows: 5, hint: "One per line: name and room area in any unit." },
      numF("shared", "Part split equally (shared areas)", "30", { suffix: "%", min: 0, max: 100 }),
    ],
    compute: (v) => {
      const total = num(v.rent);
      const sh = num(v.shared) || 0;
      if (!pos(total)) return null;
      const { rows, bad } = parseNamedNumbers(v.rooms ?? "");
      if (bad.length) return { error: `Can't read: ${bad[0]}` };
      if (rows.length < 2) return null;
      if (sh < 0 || sh > 100) return { error: "The shared part must be 0–100%" };
      const r = rentSplit(total, rows, sh);
      return {
        stats: r.map((p) => money(p.name, p.amount)),
        split: r.map((p) => ({ label: p.name, value: p.amount })),
        note: `${sh}% is split equally for the kitchen, hall and bathrooms; the rest follows room size.`,
      };
    },
  },
  "calculators.ohms-law": {
    fields: [
      numF("v", "Voltage (V)", "12", { suffix: "volts" }), numF("i", "Current (I)", "", { suffix: "amps" }),
      numF("r", "Resistance (R)", "6", { suffix: "ohms" }), numF("p", "Power (P)", "", { suffix: "watts" }),
    ],
    compute: (v) => {
      const known: Partial<Record<"v" | "i" | "r" | "p", number>> = {};
      for (const k of ["v", "i", "r", "p"] as const) if (ok(num(v[k]))) known[k] = num(v[k]);
      const count = Object.keys(known).length;
      if (count < 2) return null;
      if (count > 2) return { error: "Fill in exactly two values and leave the other two empty" };
      const o = ohm(known);
      if (!o || !ok(o.v, o.i, o.r, o.p)) return { error: "These values don't work together (check for zeros)" };
      return { stats: [n("Voltage", o.v, "V", true), n("Current", o.i, "A", true), n("Resistance", o.r, "Ω", true), n("Power", o.p, "W", true)], note: "V = I × R and P = V × I." };
    },
  },
  "calculators.appliance-energy": {
    money: true,
    fields: [
      { ...numF("w", "Power rating", "1500", { suffix: "watts", min: 0 }), hint: "On the label: 1.5-ton AC ≈ 1500 W, geyser ≈ 2000 W, fridge ≈ 150 W." },
      numF("h", "Hours used a day", "6", { min: 0, max: 24 }), numF("days", "Days", "30", { min: 1 }), numF("qty", "How many", "1", { min: 1, step: 1 }),
      numF("rate", "Electricity rate", "7", { suffix: "per unit", min: 0 }),
    ],
    compute: (v) => {
      const [w, h, d, q, rate] = ["w", "h", "days", "qty", "rate"].map((k) => num(v[k]));
      if (!pos(w, h, d, q) || !ok(rate)) return null;
      const e = applianceEnergy({ watts: w, hours: h, days: d, qty: q, rate });
      return {
        stats: [money("Cost", e.cost, true), n("Energy", e.kwh, "units (kWh)", true), n("Per day", e.perDayKwh, "kWh"), money("Per year at this use", (e.cost / d) * 365)],
        note: "1 unit = 1 kWh = 1,000 watts for one hour. ACs and fridges cycle on and off, so real use is often lower than the label.",
      };
    },
  },
  "calculators.screen-ppi": {
    fields: [numF("w", "Horizontal pixels", "1920", { min: 1, step: 1 }), numF("h", "Vertical pixels", "1080", { min: 1, step: 1 }), numF("d", "Diagonal", "15.6", { suffix: "inches", min: 0 })],
    compute: (v) => {
      const [w, h, d] = [num(v.w), num(v.h), num(v.d)];
      if (!pos(w, h, d)) return null;
      const s = screenPpi(w, h, d);
      const [a, b] = simplifyRatio([w, h]);
      return {
        stats: [n("Pixel density", s.ppi, "PPI", true), n("Dot pitch", s.dotPitchMm, "mm"), text("Screen size", `${r2(s.widthIn)} × ${r2(s.heightIn)} in (${r2(s.widthIn * 2.54)} × ${r2(s.heightIn * 2.54)} cm)`), text("Aspect ratio", `${a}:${b}`), n("Megapixels", s.megapixels)],
      };
    },
  },
  "calculators.aspect-ratio": {
    fields: [numF("w", "Original width", "1920", { min: 0 }), numF("h", "Original height", "1080", { min: 0 }), { ...numF("nw", "New width", "1280", { min: 0 }), hint: "Fill in a new width or a new height." }, numF("nh", "New height", "", { min: 0 })],
    compute: (v) => {
      const [w, h, nw, nh] = [num(v.w), num(v.h), num(v.nw), num(v.nh)];
      if (!pos(w, h)) return null;
      const [a, b] = simplifyRatio([w, h]);
      const stats: CalcStat[] = [text("Aspect ratio", `${a}:${b}`, true, true), n("As a decimal", w / h)];
      if (pos(nw)) stats.unshift(text("New size", `${r2(nw)} × ${r2((nw * h) / w)}`, true, true));
      else if (pos(nh)) stats.unshift(text("New size", `${r2((nh * w) / h)} × ${r2(nh)}`, true, true));
      return { stats };
    },
  },
  "calculators.download-time": {
    fields: [
      numF("size", "File size", "4.5", { min: 0 }), select("su", "Size unit", DATA_UNITS.map(([k, l]) => [k, l]), "GB"),
      numF("speed", "Connection speed", "100", { min: 0 }), select("spu", "Speed unit", SPEED_UNITS.map(([k, l]) => [k, l]), "mbps"),
      numF("overhead", "Overhead allowance", "10", { suffix: "%", min: 0, max: 90 }),
    ],
    compute: (v) => {
      const [size, speed, oh] = [num(v.size), num(v.speed), num(v.overhead) || 0];
      const su = DATA_UNITS.find(([k]) => k === v.su);
      const sp = SPEED_UNITS.find(([k]) => k === v.spu);
      if (!pos(size, speed) || oh < 0 || oh >= 90 || !su || !sp) return null;
      const s = transferSeconds(size * su[2], speed * sp[2], oh);
      return { stats: [text("Download time", formatDuration(s), true), n("Effective speed", (speed * sp[2] * (1 - oh / 100)) / 8e6, "MB/s")], note: "Internet speeds are quoted in bits (Mbps); file sizes in bytes. 1 byte = 8 bits." };
    },
  },

  // ================================================================== finance and planning
  "finance.roi": {
    money: true,
    fields: [numF("in", "Amount invested", "100000", { min: 0 }), numF("out", "Amount returned (final value)", "145000", { min: 0 }), numF("years", "Holding period (optional)", "3", { suffix: "years", min: 0 })],
    compute: (v) => {
      const [i, o, y] = [num(v.in), num(v.out), num(v.years)];
      if (!pos(i) || !ok(o) || o < 0) return null;
      const r = roi(i, o, pos(y) ? y : 0);
      const stats: CalcStat[] = [{ label: "Return on investment", value: r.roiPct, fmt: "percent", big: true, tone: r.gain >= 0 ? "good" : "bad" }, money(r.gain >= 0 ? "Gain" : "Loss", Math.abs(r.gain))];
      if (r.annualisedPct !== null) stats.push({ label: "Annualised return (CAGR)", value: r.annualisedPct, fmt: "percent", big: true });
      return { stats };
    },
  },
  "finance.swp": {
    money: true,
    fields: [numF("corpus", "Total investment", "1000000", { min: 0 }), numF("monthly", "Monthly withdrawal", "8000", { min: 0 }), numF("rate", "Expected return", "8", { suffix: "% a year", min: 0 }), numF("years", "Period", "10", { suffix: "years", min: 0 })],
    compute: (v) => {
      const [c, w, r, y] = [num(v.corpus), num(v.monthly), num(v.rate), num(v.years)];
      if (!pos(c, w, y) || !ok(r) || r < 0 || y > 60) return null;
      const s = swp({ corpus: c, monthly: w, ratePa: r, years: y });
      return {
        stats: [money("Balance at the end", s.finalBalance, true), money("Total withdrawn", s.withdrawn), text("Money lasts", s.monthsLasted ? yearsMonths(s.monthsLasted) : `The full ${y} years`)],
        table: { caption: "Year by year", head: ["Year", "Withdrawn so far", "Balance"], rows: s.rows.map((r) => [r.year, r.withdrawn, r.balance]), fmt: ["int", "money", "money"] },
        note: "Returns are not guaranteed; withdrawals from equity or debt funds may be taxed as capital gains.",
      };
    },
  },
  "finance.goal-sip": {
    money: true,
    fields: [numF("goal", "Goal amount (today's cost)", "2500000", { min: 0 }), numF("years", "Years to goal", "10", { min: 0 }), numF("rate", "Expected return", "12", { suffix: "% a year", min: 0 }), { ...numF("inflation", "Inflation", "6", { suffix: "% a year", min: 0 }), hint: "Set 0 if the goal amount is already the future cost." }],
    compute: (v) => {
      const [g, y, r, inf] = [num(v.goal), num(v.years), num(v.rate), num(v.inflation) || 0];
      if (!pos(g, y) || !ok(r) || r < 0 || y > 60) return null;
      const future = g * (1 + inf / 100) ** y;
      const m = goalSip(future, r, y);
      const invested = m * Math.round(y * 12);
      return { stats: [money("Monthly SIP needed", m, true), money("Goal in future money", future), money("Total invested", invested), money("Growth from returns", future - invested)], split: [{ label: "Invested", value: invested }, { label: "Returns", value: future - invested }] };
    },
  },
  "finance.epf": {
    money: true,
    fields: [
      numF("basic", "Monthly basic + DA", "30000", { min: 0 }), numF("age", "Current age", "28", { min: 15 }), numF("retire", "Retirement age", "58", { min: 16 }),
      numF("balance", "Current EPF balance", "0", { min: 0 }), numF("hike", "Yearly salary increase", "5", { suffix: "%", min: 0 }), numF("rate", "EPF interest rate", "8.25", { suffix: "% a year", min: 0 }),
    ],
    compute: (v) => {
      const [b, a, ret, bal, hike, rate] = ["basic", "age", "retire", "balance", "hike", "rate"].map((k) => num(v[k]));
      if (!pos(b, a, ret) || ret <= a || ret - a > 50 || !ok(rate)) return null;
      const e = epf({ basic: b, age: a, retireAge: ret, ratePa: rate, hikePct: hike || 0, balance: bal || 0 });
      return {
        stats: [money("EPF at retirement", e.balance, true), money("Your contribution", e.employeeTotal), money("Employer's EPF share", e.employerTotal), money("Interest earned", e.interest)],
        split: [{ label: "You", value: e.employeeTotal + (bal || 0) }, { label: "Employer", value: e.employerTotal }, { label: "Interest", value: e.interest }],
        table: { caption: "Year by year", head: ["Year", "Contributed", "Balance"], rows: e.rows.map((r) => [r.year, r.invested, r.value]), fmt: ["int", "money", "money"] },
        note: "8.33% of wages up to ₹15,000 (₹1,250 a month) of the employer's 12% goes to the pension scheme (EPS), not EPF. 8.25% is the rate EPFO declared for FY 2024-25; it is set each year.",
      };
    },
  },
  "finance.nps": {
    money: true,
    fields: [
      numF("monthly", "Monthly contribution", "5000", { min: 0 }), numF("age", "Current age", "30", { min: 18 }), numF("retire", "Exit age", "60", { min: 19 }),
      numF("rate", "Expected return", "10", { suffix: "% a year", min: 0 }), { ...numF("annuity", "Corpus used for annuity", "40", { suffix: "%", min: 40, max: 100 }), hint: "At least 40% must buy an annuity at 60." },
      numF("annuityRate", "Annuity rate", "6", { suffix: "% a year", min: 0 }),
    ],
    compute: (v) => {
      const [m, a, ret, r, ap, ar] = ["monthly", "age", "retire", "rate", "annuity", "annuityRate"].map((k) => num(v[k]));
      if (!pos(m, a, ret) || ret <= a || !ok(r, ap, ar)) return null;
      if (ap < 40 || ap > 100) return { error: "The annuity share must be between 40% and 100%" };
      const x = nps({ monthly: m, ratePa: r, age: a, retireAge: ret, annuityPct: ap, annuityRatePa: ar });
      return {
        stats: [money("Total corpus", x.value, true), money("Monthly pension", x.pension, true), money("Lump sum you can withdraw", x.lumpSum), money("Used for annuity", x.annuity), money("Total contributed", x.invested)],
        split: [{ label: "Contributed", value: x.invested }, { label: "Returns", value: x.returns }],
      };
    },
  },
  "finance.sukanya": {
    money: true,
    fields: [{ ...numF("yearly", "Yearly deposit", "150000", { min: 250, max: 150000 }), hint: "₹250 to ₹1,50,000 a year, for 15 years." }, numF("rate", "Interest rate", "8.2", { suffix: "% a year", min: 0 }), numF("age", "Girl's age now", "2", { min: 0, max: 10 })],
    compute: (v) => {
      const [y, r, age] = [num(v.yearly), num(v.rate), num(v.age)];
      if (!pos(y) || !ok(r)) return null;
      if (y < 250 || y > 150000) return { error: "Deposits must be ₹250 to ₹1,50,000 a year" };
      const s = ssy({ yearly: y, ratePa: r });
      const stats: CalcStat[] = [money("Maturity value", s.value, true), money("Total deposited", s.invested), money("Interest earned", s.returns)];
      if (ok(age)) stats.push(text("Matures when she is", `${age + 21} years old`));
      return {
        stats, split: [{ label: "Deposited", value: s.invested }, { label: "Interest", value: s.returns }],
        table: { caption: "Year by year", head: ["Year", "Deposited", "Balance"], rows: s.rows.map((r) => [r.year, r.invested, r.value]), fmt: ["int", "money", "money"] },
        note: "Deposits run for 15 years and the account matures 21 years after opening. The government revises the rate every quarter; change it if it has moved.",
      };
    },
  },
  "finance.nsc": {
    money: true,
    fields: [numF("p", "Investment", "100000", { min: 1000 }), numF("rate", "Interest rate", "7.7", { suffix: "% a year", min: 0 })],
    compute: (v) => {
      const [p, r] = [num(v.p), num(v.rate)];
      if (!pos(p) || !ok(r)) return null;
      const x = nsc(p, r);
      return {
        stats: [money("Maturity value (5 years)", x.value, true), money("Total interest", x.interest)],
        table: { caption: "Interest each year (the first 4 years count as reinvested under 80C)", head: ["Year", "Interest", "Value"], rows: x.rows.map((r) => [r.year, r.interest, r.value]), fmt: ["int", "money", "money"] },
        note: "NSC VIII issue compounds yearly and pays everything at maturity. Check India Post for the current rate.",
      };
    },
  },
  "finance.hra": {
    money: true,
    fields: [
      numF("basic", "Basic salary + DA (yearly)", "600000", { min: 0 }), numF("hra", "HRA received (yearly)", "240000", { min: 0 }),
      numF("rent", "Rent paid (yearly)", "216000", { min: 0 }), seg("metro", "City", [["true", "Metro"], ["false", "Non-metro"]]),
    ],
    compute: (v) => {
      const [b, h, rent] = [num(v.basic), num(v.hra), num(v.rent)];
      if (!pos(b) || !ok(h, rent)) return null;
      const x = hraExemption({ basic: b, hra: h, rent, metro: v.metro === "true" });
      return {
        stats: [money("HRA exempt from tax", x.exempt, true), money("Taxable HRA", x.taxable, true)],
        table: { caption: "The exemption is the least of these", head: ["Rule", "Amount"], rows: [["HRA actually received", x.actual], ["Rent paid − 10% of basic", x.rentMinus10], [`${v.metro === "true" ? "50" : "40"}% of basic`, x.pctOfBasic]], fmt: ["text", "money"] },
        note: "Metro means Delhi, Mumbai, Kolkata or Chennai. HRA exemption is available only under the old tax regime.",
      };
    },
  },
  "finance.gratuity": {
    money: true,
    fields: [numF("salary", "Last monthly basic + DA", "50000", { min: 0 }), numF("years", "Years of service", "7", { min: 0, step: 1 }), numF("months", "Extra months", "8", { min: 0, max: 11, step: 1 }), seg("covered", "Employer covered by the Gratuity Act?", [["true", "Yes"], ["false", "No"]])],
    compute: (v) => {
      const [s, y, m] = [num(v.salary), num(v.years), num(v.months) || 0];
      if (!pos(s) || !ok(y) || y < 0) return null;
      const g = gratuity({ salary: s, years: Math.floor(y), months: m, covered: v.covered === "true" });
      return {
        stats: [money("Gratuity", g.amount, true), n("Years counted", g.countedYears), { label: "Eligible", value: g.eligible ? "Yes (5+ years)" : "Usually not: needs 5 years", tone: g.eligible ? "good" : "warn" }],
        note: v.covered === "true" ? "15 × salary × years ÷ 26; a final part-year of more than 6 months counts as a full year. The Act caps it at ₹20 lakh." : "15 × salary × completed years ÷ 30.",
      };
    },
  },
  "finance.income-tax": {
    money: true,
    fields: [
      numF("income", "Gross salary and other income (yearly)", "1500000", { min: 0 }),
      { ...numF("ded", "Old-regime deductions (80C, 80D, HRA…)", "200000", { min: 0 }), hint: "Only the old regime uses these. The standard deduction is added automatically." },
      toggle("salaried", "Salaried (apply the standard deduction)", "true"),
    ],
    compute: (v) => {
      const [inc, ded] = [num(v.income), num(v.ded) || 0];
      if (!ok(inc) || inc < 0) return null;
      const sd = (r: Regime) => (v.salaried === "true" ? STANDARD_DEDUCTION[r] : 0);
      const tNew = incomeTax(inc - sd("new"), "new");
      const tOld = incomeTax(inc - sd("old") - ded, "old");
      return {
        stats: [text("Pays less tax", tNew.total <= tOld.total ? "New regime" : "Old regime", true), money("Tax, new regime", tNew.total, true), money("Tax, old regime", tOld.total, true), money("Difference", Math.abs(tNew.total - tOld.total))],
        table: { caption: "Side by side", head: ["", "New regime", "Old regime"], rows: [["Taxable income", Math.max(0, inc - sd("new")), Math.max(0, inc - sd("old") - ded)], ["Income tax", tNew.tax, tOld.tax], ["Cess (4%)", tNew.cess, tOld.cess], ["Total", tNew.total, tOld.total]], fmt: ["text", "money", "money"] },
        note: "FY 2025-26 slabs for residents under 60, with the 87A rebate (no tax up to ₹12 lakh taxable in the new regime). Surcharge above ₹50 lakh is not included. Check for changes in later budgets.",
      };
    },
  },
  "finance.salary": {
    money: true,
    fields: [
      numF("ctc", "Yearly CTC", "1200000", { min: 0 }), numF("basic", "Basic as % of CTC", "40", { suffix: "%", min: 1, max: 100 }),
      select("pf", "Provident fund", [["capped", "12% of basic, capped at ₹15,000"], ["full", "12% of full basic"], ["none", "No PF"]]),
      toggle("gratuity", "CTC includes gratuity (4.81% of basic)", "true"), numF("pt", "Professional tax (yearly)", "2400", { min: 0 }),
      seg("regime", "Tax regime", [["new", "New"], ["old", "Old"]]),
      { ...numF("ded", "Old-regime deductions", "150000", { min: 0 }), show: (v) => v.regime === "old" },
    ],
    compute: (v) => {
      const [ctc, b, pt, ded] = [num(v.ctc), num(v.basic), num(v.pt) || 0, num(v.ded) || 0];
      if (!pos(ctc, b) || b > 100) return null;
      const s = inHandSalary({ ctc, basicPct: b, pf: v.pf as "full" | "capped" | "none", gratuityInCtc: v.gratuity === "true", professionalTax: pt, regime: v.regime as Regime, deductions: ded });
      return {
        stats: [money("Monthly in-hand", s.monthly, true), money("Yearly in-hand", s.inHand), money("Income tax (yearly)", s.tax), money("Your PF (yearly)", s.pf)],
        split: [{ label: "In hand", value: Math.max(0, s.inHand) }, { label: "Tax", value: s.tax }, { label: "PF (you + employer)", value: s.pf * 2 }, { label: "Gratuity + prof. tax", value: s.gratuity + pt }],
        table: { caption: "Breakdown (yearly)", head: ["Item", "Amount"], rows: [["CTC", ctc], ["Employer PF", -s.pf], ["Gratuity", -s.gratuity], ["Gross salary", s.gross], ["Your PF", -s.pf], ["Professional tax", -pt], ["Income tax", -s.tax], ["In hand", s.inHand]], fmt: ["text", "money"] },
        note: "An estimate using FY 2025-26 slabs. Bonuses, meal cards, NPS and reimbursements change the real figure.",
      };
    },
  },
  "finance.retirement": {
    money: true,
    fields: [
      numF("age", "Current age", "30", { min: 15 }), numF("retire", "Retirement age", "60"), numF("life", "Plan until age", "85"),
      numF("expense", "Monthly expenses today", "50000", { min: 0 }), numF("inflation", "Inflation", "6", { suffix: "%" }),
      numF("pre", "Return before retirement", "11", { suffix: "%" }), numF("post", "Return after retirement", "7", { suffix: "%" }),
      numF("savings", "Savings already invested", "500000", { min: 0 }),
    ],
    compute: (v) => {
      const [a, ret, life, e, inf, pre, post, sav] = ["age", "retire", "life", "expense", "inflation", "pre", "post", "savings"].map((k) => num(v[k]));
      if (!pos(a, ret, life, e) || !ok(inf, pre, post)) return null;
      if (!(a < ret && ret < life)) return { error: "Ages must go current < retirement < plan-until" };
      const r = retirement({ age: a, retireAge: ret, lifeExpectancy: life, monthlyExpense: e, inflationPct: inf, preReturnPct: pre, postReturnPct: post, savings: sav || 0 });
      return {
        stats: [money("Corpus needed at retirement", r.corpus, true), money("Monthly SIP needed", r.monthlySip, true), money("Monthly expenses at retirement", r.firstYearExpense / 12), money("Your savings will grow to", r.savingsLater)],
        note: "Assumes expenses keep rising with inflation after retirement and the corpus earns the post-retirement return.",
      };
    },
  },
  "finance.fire": {
    money: true,
    fields: [
      numF("expense", "Yearly expenses", "900000", { min: 0 }), { ...numF("swr", "Safe withdrawal rate", "4", { suffix: "%", min: 0.5 }), hint: "3–3.5% is safer for early retirees in India." },
      numF("savings", "Invested so far", "1500000", { min: 0 }), numF("monthly", "Monthly investment", "60000", { min: 0 }),
      numF("ret", "Expected return", "11", { suffix: "%" }), numF("inflation", "Inflation", "6", { suffix: "%" }),
    ],
    compute: (v) => {
      const [e, w, s, m, r, inf] = ["expense", "swr", "savings", "monthly", "ret", "inflation"].map((k) => num(v[k]));
      if (!pos(e, w) || !ok(r, inf)) return null;
      const f = fire({ yearlyExpense: e, withdrawalPct: w, savings: s || 0, monthly: m || 0, returnPct: r, inflationPct: inf });
      return {
        stats: [money("FIRE number (today's money)", f.target, true), text("Time to reach it", f.months === null ? "Not within 100 years at this rate" : yearsMonths(f.months), true), money("FIRE number then (after inflation)", f.targetThen), n("Multiple of yearly expenses", 100 / w, "×")],
      };
    },
  },
  "finance.emergency-fund": {
    money: true,
    fields: [
      { ...numF("essentials", "Monthly essential expenses", "40000", { min: 0 }), hint: "Rent, EMIs, groceries, bills, insurance, school fees." },
      select("months", "Months to cover", [["3", "3 months"], ["6", "6 months (recommended)"], ["9", "9 months"], ["12", "12 months"]], "6"),
      numF("saved", "Already set aside", "60000", { min: 0 }), numF("monthly", "You can save each month", "15000", { min: 0 }),
    ],
    compute: (v) => {
      const [e, mo, saved, m] = [num(v.essentials), num(v.months), num(v.saved) || 0, num(v.monthly) || 0];
      if (!pos(e, mo)) return null;
      const target = e * mo;
      const gap = Math.max(0, target - saved);
      return {
        stats: [money("Emergency fund target", target, true), money("Still to save", gap), text("Time to build it", gap === 0 ? "Done!" : m > 0 ? `${Math.ceil(gap / m)} months` : "Add a monthly saving")],
        split: [{ label: "Saved", value: Math.min(saved, target) }, { label: "To go", value: gap }],
        note: "Keep it in a savings account, sweep-in FD or liquid fund you can reach within a day.",
      };
    },
  },
  "finance.budget-50-30-20": {
    money: true,
    fields: [numF("income", "Monthly take-home income", "80000", { min: 0 }), numF("needs", "Needs", "50", { suffix: "%" }), numF("wants", "Wants", "30", { suffix: "%" }), numF("save", "Savings", "20", { suffix: "%" })],
    compute: (v) => {
      const [i, a, b, c] = [num(v.income), num(v.needs), num(v.wants), num(v.save)];
      if (!pos(i) || !ok(a, b, c)) return null;
      if (Math.abs(a + b + c - 100) > 0.01) return { error: `The three parts add up to ${a + b + c}%, not 100%` };
      return {
        stats: [money("Needs", (i * a) / 100, true), money("Wants", (i * b) / 100, true), money("Savings and debt payoff", (i * c) / 100, true)],
        split: [{ label: "Needs", value: (i * a) / 100 }, { label: "Wants", value: (i * b) / 100 }, { label: "Savings", value: (i * c) / 100 }],
        note: "Needs: rent, groceries, EMIs, bills. Wants: eating out, shopping, trips. Savings: SIPs, emergency fund, extra loan payments.",
      };
    },
  },
  "finance.stock-average": {
    money: true,
    fields: [
      { id: "buys", label: "Your buys: quantity @ price, one per line", kind: "textarea", default: "10 @ 2450\n5 @ 2210\n8 @ 2005", rows: 5, mono: true },
      numF("price", "Current price (optional)", "1900", { min: 0 }), numF("target", "Target average (optional)", "2100", { min: 0 }),
    ],
    compute: (v) => {
      const { rows, bad } = parseHoldings(v.buys ?? "");
      if (bad.length) return { error: `Can't read: ${bad[0]} (write it as 10 @ 2450)` };
      if (!rows.length) return null;
      const [p, t] = [num(v.price), num(v.target)];
      const a = averagePrice(rows, pos(p) ? p : undefined, pos(t) ? t : undefined);
      const stats: CalcStat[] = [money("Average price", a.avg, true), n("Total shares", a.qty), money("Total invested", a.cost)];
      if (pos(p)) {
        const pl = (p - a.avg) * a.qty;
        stats.push({ label: pl >= 0 ? "Unrealised profit" : "Unrealised loss", value: Math.abs(pl), fmt: "money", tone: pl >= 0 ? "good" : "bad" });
      }
      if (pos(p, t)) stats.push(text("To reach the target average", a.needed === null ? "Not possible: the target must lie between the current price and your average" : `Buy ${a.needed.toLocaleString("en-IN")} more at ${p}`, true));
      return { stats };
    },
  },
  "finance.loan-prepayment": {
    money: true,
    fields: [
      numF("p", "Loan amount", "3000000", { min: 0 }), numF("rate", "Interest rate", "8.5", { suffix: "% a year", min: 0 }), numF("years", "Tenure", "20", { suffix: "years", min: 1 }),
      numF("amount", "Prepayment", "300000", { min: 0 }), numF("after", "Paid after EMI number", "24", { min: 0, step: 1 }),
      seg("mode", "After prepaying, keep", [["tenure", "Same EMI (finish sooner)"], ["emi", "Same tenure (lower EMI)"]]),
    ],
    compute: (v) => {
      const [p, r, y, amt, after] = ["p", "rate", "years", "amount", "after"].map((k) => num(v[k]));
      if (!pos(p, y) || !ok(r, amt, after) || r < 0 || r > 100 || y > 40 || amt < 0 || after < 0) return null;
      const months = Math.round(y * 12);
      if (after >= months) return { error: "The prepayment must come before the loan ends" };
      const x = prepayment({ principal: p, ratePa: r, months, amount: amt, afterMonth: Math.round(after), mode: v.mode === "emi" ? "emi" : "tenure" });
      return {
        stats: [money("Interest saved", x.saved, true), v.mode === "emi" ? money("New EMI", x.newEmi, true) : text("Loan ends sooner by", yearsMonths(x.monthsSaved), true), money("Original EMI", x.baseEmi), money("Total interest now", x.newInterest), money("Total interest before", x.baseInterest)],
        note: "RBI rules bar prepayment penalties on floating-rate loans taken by individuals; fixed-rate loans may charge one.",
      };
    },
  },
  "finance.flat-vs-reducing": {
    money: true,
    fields: [numF("p", "Loan amount", "500000", { min: 0 }), numF("flat", "Flat interest rate", "8", { suffix: "% a year", min: 0 }), numF("months", "Tenure", "36", { suffix: "months", min: 1, step: 1 })],
    compute: (v) => {
      const [p, f, m] = [num(v.p), num(v.flat), num(v.months)];
      if (!pos(p, m) || !ok(f) || f < 0 || f > 100 || m > 600) return null;
      const x = flatVsReducing(p, f, Math.round(m));
      return {
        stats: [{ label: "Real (reducing) rate", value: x.reducingPa, fmt: "percent", big: true, tone: "warn" }, money("EMI", x.emi, true), money("Total interest", x.interest), money("Total payable", x.total)],
        note: "A flat rate charges interest on the full loan for the whole tenure, even as you repay it, so the true rate is almost double. Compare loans by the reducing rate.",
      };
    },
  },
  "finance.credit-card": {
    money: true,
    fields: [
      numF("bal", "Outstanding balance", "100000", { min: 0 }), { ...numF("rate", "Monthly interest", "3.6", { suffix: "% a month", min: 0 }), hint: "Most Indian cards charge 3–3.75% a month (36–45% a year)." },
      numF("minpct", "Minimum due", "5", { suffix: "% of balance", min: 0 }), numF("minamt", "Minimum due at least", "200", { min: 0 }),
      numF("fixed", "Or pay a fixed amount each month", "", { min: 0 }), toggle("gst", "Add 18% GST on interest", "true"),
    ],
    compute: (v) => {
      const [b, r, mp, ma, fx] = ["bal", "rate", "minpct", "minamt", "fixed"].map((k) => num(v[k]));
      if (!pos(b) || !ok(r, mp) || r < 0 || mp < 0) return null;
      const x = cardPayoff({ balance: b, monthlyRatePct: r, minPct: mp, minAmount: ma || 0, fixed: pos(fx) ? fx : undefined, gst: v.gst === "true" });
      return {
        stats: [text("Time to clear the debt", x.months === null ? "Never: the payment doesn't cover the interest" : yearsMonths(x.months), true), money("Interest and GST paid", x.interest, true), money("Total paid", x.paid)],
        note: "Interest also applies to new purchases while a balance is carried, so the real cost is often higher. Paying the full bill avoids interest entirely.",
      };
    },
  },

  // ================================================================== health and fitness
  "health.macros": {
    fields: [
      { ...numF("kcal", "Daily calories", "2000", { min: 0 }), hint: "Use the calorie calculator to find your target." },
      select("diet", "Diet style", [...Object.entries(DIETS).map(([k, d]): [string, string] => [k, d.label]), ["custom", "Custom split"]]),
      { ...numF("p", "Protein", "30", { suffix: "%" }), show: (v) => v.diet === "custom" },
      { ...numF("c", "Carbs", "40", { suffix: "%" }), show: (v) => v.diet === "custom" },
      { ...numF("f", "Fat", "30", { suffix: "%" }), show: (v) => v.diet === "custom" },
      numF("meals", "Meals a day", "3", { min: 1, step: 1 }),
    ],
    compute: (v) => {
      const kcal = num(v.kcal);
      if (!pos(kcal)) return null;
      const d = v.diet === "custom" ? { p: num(v.p), c: num(v.c), f: num(v.f) } : DIETS[v.diet as keyof typeof DIETS];
      if (!d || !ok(d.p, d.c, d.f)) return null;
      if (Math.abs(d.p + d.c + d.f - 100) > 0.01) return { error: `Protein, carbs and fat add up to ${d.p + d.c + d.f}%, not 100%` };
      const m = macros(kcal, d.p, d.c, d.f);
      const meals = Math.max(1, Math.round(num(v.meals) || 3));
      return {
        stats: [n("Protein", m.protein, "g / day", true), n("Carbs", m.carbs, "g / day", true), n("Fat", m.fat, "g / day", true)],
        split: [{ label: "Protein", value: m.protein * 4 }, { label: "Carbs", value: m.carbs * 4 }, { label: "Fat", value: m.fat * 9 }],
        table: { caption: `Per meal (${meals} meals)`, head: ["Macro", "Grams per meal"], rows: [["Protein", m.protein / meals], ["Carbs", m.carbs / meals], ["Fat", m.fat / meals]], fmt: ["text", "int"] },
      };
    },
  },
  "health.lean-body-mass": {
    fields: [sexField, numF("kg", "Weight", "72", { suffix: "kg", min: 0 }), numF("cm", "Height", "175", { suffix: "cm", min: 0 })],
    compute: (v) => {
      const [kg, cm] = [num(v.kg), num(v.cm)];
      if (!pos(kg, cm) || cm < 100 || cm > 250) return null;
      const l = leanBodyMass(v.sex as Sex, kg, cm);
      return {
        stats: [n("Lean body mass (Boer)", l.boer, "kg", true), n("Body fat implied", (1 - l.boer / kg) * 100, "%"), n("James formula", l.james, "kg"), n("Hume formula", l.hume, "kg")],
        note: "Estimates from height and weight only. The Boer formula is the most used for adults; a DEXA scan is far more accurate.",
      };
    },
  },
  "health.waist-hip": {
    fields: [sexField, numF("waist", "Waist (at the narrowest point)", "84", { min: 0 }), numF("hip", "Hips (at the widest point)", "98", { min: 0 })],
    compute: (v) => {
      const [w, h] = [num(v.waist), num(v.hip)];
      if (!pos(w, h)) return null;
      const r = waistHip(v.sex as Sex, w, h);
      return {
        stats: [n("Waist-to-hip ratio", r.ratio, undefined, true), { label: "Health risk (WHO)", value: r.high ? "Increased" : "Low", big: true, tone: r.high ? "warn" : "good" }, n("WHO cut-off", r.cut)],
        note: "Use the same unit for both. The WHO links a ratio of 0.90 or more in men and 0.85 or more in women with higher heart and diabetes risk.",
      };
    },
  },
  "health.heart-rate-zones": {
    fields: [numF("age", "Age", "30", { min: 5, max: 110 }), { ...numF("rest", "Resting heart rate (optional)", "62", { suffix: "bpm", min: 0 }), hint: "Adds the Karvonen method, which fits fitter people better." }, seg("formula", "Max HR formula", [["fox", "220 − age"], ["tanaka", "Tanaka"]])],
    compute: (v) => {
      const [a, rest] = [num(v.age), num(v.rest)];
      if (!pos(a)) return null;
      const z = heartZones(a, v.formula === "tanaka" ? "tanaka" : "fox", pos(rest) ? rest : undefined);
      return {
        stats: [n("Maximum heart rate", z.max, "bpm", true)],
        table: { caption: pos(rest) ? "Zones (Karvonen, heart-rate reserve)" : "Zones (% of max heart rate)", head: ["Zone", "% effort", "Heart rate (bpm)"], rows: z.zones.map((x) => [x.name, `${x.lo}–${x.hi}%`, `${x.from}–${x.to}`]) },
      };
    },
  },
  "health.pace": {
    fields: [
      numF("dist", "Distance", "10", { min: 0 }), seg("unit", "Unit", [["km", "km"], ["mi", "miles"]]),
      numF("h", "Hours", "0", { min: 0 }), numF("m", "Minutes", "55", { min: 0 }), numF("s", "Seconds", "0", { min: 0 }),
    ],
    compute: (v) => {
      const km = num(v.dist) * (v.unit === "mi" ? 1.609344 : 1);
      const sec = (num(v.h) || 0) * 3600 + (num(v.m) || 0) * 60 + (num(v.s) || 0);
      if (!pos(km, sec)) return null;
      return {
        stats: [text("Pace per km", `${hms(sec / km)} min/km`, true), text("Pace per mile", `${hms((sec / km) * 1.609344)} min/mile`), n("Speed", km / (sec / 3600), "km/h")],
        table: { caption: "Race-time predictions (Riegel)", head: ["Race", "Predicted time"], rows: RACES.map(([name, d]) => [name, hms(riegel(sec, km, d))]) },
      };
    },
  },
  "health.one-rep-max": {
    fields: [numF("w", "Weight lifted", "80", { suffix: "kg or lb", min: 0 }), numF("reps", "Reps done", "6", { min: 1, max: 20, step: 1 })],
    compute: (v) => {
      const [w, r] = [num(v.w), num(v.reps)];
      if (!pos(w, r) || !Number.isInteger(r)) return null;
      if (r > 20) return { error: "Use a set of 20 reps or fewer" };
      const x = oneRepMax(w, r);
      return {
        stats: [n("Estimated 1RM", x.average, undefined, true), n("Epley", x.epley), n("Brzycki", x.brzycki), n("Lombardi", x.lombardi)],
        table: { caption: "Training loads", head: ["% of 1RM", "Weight", "Typical reps"], rows: [[100, x.average, 1], [95, x.average * 0.95, 2], [90, x.average * 0.9, 4], [85, x.average * 0.85, 6], [80, x.average * 0.8, 8], [75, x.average * 0.75, 10], [70, x.average * 0.7, 12], [60, x.average * 0.6, 15]], fmt: ["int", "number", "int"] },
        note: r > 10 ? "Estimates get less reliable above 10 reps." : "Warm up well and use a spotter before testing a true one-rep max.",
      };
    },
  },
  "health.calories-burned": {
    fields: [select("act", "Activity", ACTIVITIES.map((a) => [a.value, a.label]), "walk"), numF("kg", "Body weight", "70", { suffix: "kg", min: 0 }), numF("min", "Duration", "45", { suffix: "minutes", min: 0 })],
    compute: (v) => {
      const [kg, min] = [num(v.kg), num(v.min)];
      const a = ACTIVITIES.find((x) => x.value === v.act);
      if (!pos(kg, min) || !a) return null;
      const kcal = metCalories(a.met, kg, min);
      return {
        stats: [n("Calories burned", kcal, "kcal", true), n("Per hour", (kcal / min) * 60, "kcal"), n("MET value", a.met)],
        note: "MET × 3.5 × weight (kg) ÷ 200 per minute, with values from the Compendium of Physical Activities. Fitness and terrain change the real figure.",
      };
    },
  },
  "health.water-intake": {
    fields: [numF("kg", "Body weight", "65", { suffix: "kg", min: 0 }), numF("ex", "Exercise a day", "30", { suffix: "minutes", min: 0 }), toggle("hot", "Hot or humid weather")],
    compute: (v) => {
      const [kg, ex] = [num(v.kg), num(v.ex) || 0];
      if (!pos(kg)) return null;
      const w = waterIntake(kg, Math.max(0, ex), v.hot === "true");
      return { stats: [n("Water a day", w.ml / 1000, "litres", true), n("Glasses (250 ml)", Math.round(w.glasses))], note: "A general guide (35 ml per kg). Food provides some water too. People with kidney or heart conditions should follow their doctor's advice." };
    },
  },
  "health.sleep-cycle": {
    fields: [seg("mode", "I want to", [["wake", "Wake up at"], ["bed", "Go to bed at"]]), { id: "time", label: "Time", kind: "time", default: "06:30" }, numF("fall", "Minutes to fall asleep", "15", { min: 0 })],
    compute: (v) => {
      const t = parseClock(v.time ?? "");
      const fall = Math.max(0, num(v.fall) || 0) * 60;
      if (t === null) return null;
      const at = (c: number) => (v.mode === "bed" ? t + fall + c * 5400 : t - c * 5400 - fall);
      return {
        stats: [text(v.mode === "bed" ? "Best wake-up time" : "Best bedtime", clock(at(6)), true), text("Or, for 7.5 hours", clock(at(5)))],
        table: { caption: v.mode === "bed" ? "Wake up at" : "Go to bed at", head: ["Sleep", "Hours", "Time"], rows: [6, 5, 4, 3].map((c) => [`${c} cycles`, `${c * 1.5} h`, clock(at(c))]) },
        note: "Sleep runs in cycles of about 90 minutes; waking between cycles feels less groggy. Adults need 7–9 hours.",
      };
    },
  },
  "health.ovulation": {
    fields: [{ id: "lmp", label: "First day of your last period", kind: "date", default: "today" }, numF("cycle", "Usual cycle length", "28", { suffix: "days", min: 21, max: 45 })],
    compute: (v) => {
      const lmp = parseYmd(v.lmp);
      const c = num(v.cycle);
      if (!lmp || !pos(c)) return null;
      if (c < 21 || c > 45) return { error: "Enter a cycle length between 21 and 45 days" };
      const cy = ovulation(lmp, Math.round(c));
      return {
        stats: [text("Next ovulation, about", formatLong(cy[0].ovulation), true), text("Fertile window", `${shortDate(cy[0].fertileFrom)} – ${shortDate(cy[0].fertileTo)}`, true), text("Next period", formatLong(cy[0].nextPeriod))],
        table: { caption: "Next three cycles", head: ["Period starts", "Fertile window", "Ovulation"], rows: cy.map((x) => [shortDate(x.period), `${shortDate(x.fertileFrom)} – ${shortDate(x.fertileTo)}`, shortDate(x.ovulation)]) },
        note: "An estimate for regular cycles. Don't rely on it for contraception; ovulation tests or a doctor give a firmer answer.",
      };
    },
  },

  // ================================================================== date and time
  "date-time.day-of-week": {
    fields: [{ id: "date", label: "Date", kind: "date", default: "today" }],
    compute: (v) => {
      const d = parseYmd(v.date);
      if (!d) return null;
      const w = isoWeek(d);
      const y = d.getUTCFullYear();
      return {
        stats: [text("Day of the week", WEEKDAYS[d.getUTCDay()], true), text("Date", formatLong(d)), n("Day of the year", dayOfYear(d), `of ${isLeapYear(y) ? 366 : 365}`), text("ISO week", `Week ${w.week} of ${w.year}`), text("Leap year?", isLeapYear(y) ? "Yes" : "No")],
      };
    },
  },
  "date-time.week-number": {
    fields: [{ id: "date", label: "Date", kind: "date", default: "today" }],
    compute: (v) => {
      const d = parseYmd(v.date);
      if (!d) return null;
      const w = isoWeek(d);
      const start = isoWeekStart(w.year, w.week);
      const end = new Date(start.getTime() + 6 * 86_400_000);
      return {
        stats: [n("ISO week number", w.week, undefined, true), text("Week runs", `${shortDate(start)} – ${shortDate(end)}`), n(`Weeks in ${w.year}`, isoWeeksInYear(w.year)), text("ISO code", `${w.year}-W${String(w.week).padStart(2, "0")}`, false, true)],
        note: "ISO 8601 weeks start on Monday, and week 1 is the week with the year's first Thursday, so early January can belong to the previous year's last week.",
      };
    },
  },
  "date-time.time-duration": {
    fields: [{ id: "start", label: "Start time", kind: "time", default: "09:15" }, { id: "end", label: "End time", kind: "time", default: "17:45" }],
    compute: (v) => {
      const [a, b] = [parseClock(v.start ?? ""), parseClock(v.end ?? "")];
      if (a === null || b === null) return null;
      const s = clockSpan(a, b);
      return {
        stats: [text("Duration", `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`, true), n("Decimal hours", s / 3600, "h"), n("Minutes", s / 60, "min")],
        note: b < a ? "The end is earlier than the start, so it's counted as the next day." : undefined,
      };
    },
  },
  "date-time.hours-worked": {
    money: true,
    fields: [
      { id: "shifts", label: "One shift per line: start - end, then break minutes", kind: "textarea", default: "09:00 - 17:30 30\n09:15 - 18:00 45\n10:00 - 19:00 60\n9am - 1pm\n22:00 - 06:00 30", rows: 7, mono: true, width: "full" },
      numF("rate", "Hourly rate (optional)", "250", { min: 0 }),
    ],
    compute: (v) => {
      const { shifts, bad } = parseShifts(v.shifts ?? "");
      if (bad.length) return { error: `Can't read: ${bad[0]} (try 09:00 - 17:30 30)` };
      if (!shifts.length) return null;
      const total = shifts.reduce((s, x) => s + x.worked, 0);
      const rate = num(v.rate);
      const stats: CalcStat[] = [text("Total worked", `${Math.floor(total / 3600)} h ${Math.round((total % 3600) / 60)} min`, true), n("Decimal hours", total / 3600, "h")];
      if (pos(rate)) stats.push(money("Pay", (total / 3600) * rate, true));
      return { stats, table: { caption: "Shifts", head: ["Shift", "Break", "Worked"], rows: shifts.map((x) => [x.line, `${x.breakMin} min`, hms(x.worked)]) } };
    },
  },
  "date-time.leap-year": {
    fields: [numF("year", "Year", "2028", { step: 1 })],
    compute: (v) => {
      const y = num(v.year);
      if (!ok(y) || !Number.isInteger(y) || y < 1 || y > 99999) return null;
      const leap = isLeapYear(y);
      const why = y % 400 === 0 ? "divisible by 400" : y % 100 === 0 ? "divisible by 100 but not by 400" : y % 4 === 0 ? "divisible by 4 and not by 100" : "not divisible by 4";
      let prev = y - 1;
      while (prev > 0 && !isLeapYear(prev)) prev--;
      let next = y + 1;
      while (!isLeapYear(next)) next++;
      return {
        stats: [{ label: `Is ${y} a leap year?`, value: leap ? "Yes" : "No", big: true, tone: leap ? "good" : undefined }, text("Why", `${y} is ${why}`), n("Days", leap ? 366 : 365), text("Previous and next leap years", `${prev > 0 ? prev : "—"} and ${next}`)],
        note: "Gregorian rule: every 4 years, except century years, unless the century is divisible by 400.",
      };
    },
  },
  "date-time.decimal-hours": {
    fields: [seg("mode", "Convert", [["hm", "Hours:minutes → decimal"], ["dec", "Decimal → hours:minutes"]]), { id: "value", label: "Time", kind: "text", default: "7:45", placeholder: "7:45 or 7.75" }],
    compute: (v) => {
      const s = (v.value ?? "").trim();
      if (!s) return null;
      if (v.mode !== "dec") {
        const h = hoursFromHm(s);
        if (h === null) return { error: "Write the time as h:mm, e.g. 7:45" };
        return { stats: [n("Decimal hours", h, "h", true), n("Minutes", h * 60, "min")] };
      }
      const d = Number(s.replace(",", "."));
      if (!Number.isFinite(d)) return { error: "Enter a number like 7.75" };
      const mins = Math.round(Math.abs(d) * 60);
      return { stats: [text("Hours and minutes", hms(d * 3600), true, true), text("In words", `${d < 0 ? "minus " : ""}${Math.floor(mins / 60)} hours ${mins % 60} minutes`)] };
    },
  },

  // ================================================================== converters
  "converters.cooking": {
    fields: [
      numF("amount", "Amount", "1", { min: 0 }),
      select("from", "Unit", KITCHEN_UNITS.map((k) => [k.id, k.name]), "cup"),
      select("ing", "Ingredient", INGREDIENTS.map((i) => [i.id, i.name]), "maida"),
    ],
    compute: (v) => {
      const a = num(v.amount);
      if (!pos(a)) return null;
      const r = cookingConvert(a, v.from, v.ing);
      if (!r) return null;
      const ing = INGREDIENTS.find((i) => i.id === v.ing)!;
      return {
        stats: [n("Weight", r.grams, "g", true), n("Volume", r.ml, "mL", true), n("US cups", r.ml / 236.5882365)],
        table: { caption: `${ing.name}: every unit`, head: ["Unit", "Amount"], rows: r.all.map((k) => [k.name, r2(k.value, 3)]) },
        note: "Dry ingredients vary with how they are packed: these are for spooned and levelled cups. Weigh flour and sugar for baking that has to be exact.",
      };
    },
  },

  // ================================================================== education
  "education.marks-percentage": {
    fields: [{ id: "marks", label: "Marks per subject (obtained / out of)", kind: "textarea", default: "English 78/100\nMaths 92/100\nScience 85/100\nHindi 71/100\nSocial Science 88/100", rows: 7, width: "full" }],
    compute: (v) => {
      const rows: [string, number, number][] = [];
      for (const line of (v.marks ?? "").split("\n").map((l) => l.trim()).filter(Boolean)) {
        const m = /^(.*?)\s*(\d+(?:\.\d+)?)\s*(?:\/|out of|of)\s*(\d+(?:\.\d+)?)$/i.exec(line);
        if (!m || Number(m[3]) <= 0) return { error: `Can't read: ${line} (write it as Maths 92/100)` };
        if (Number(m[2]) > Number(m[3])) return { error: `${line}: marks are more than the maximum` };
        rows.push([m[1] || `Subject ${rows.length + 1}`, Number(m[2]), Number(m[3])]);
      }
      if (!rows.length) return null;
      const got = rows.reduce((s, r) => s + r[1], 0);
      const max = rows.reduce((s, r) => s + r[2], 0);
      return {
        stats: [{ label: "Percentage", value: (got / max) * 100, fmt: "percent", big: true }, text("Total", `${got} / ${max}`)],
        table: { caption: "By subject", head: ["Subject", "Marks", "Percentage"], rows: rows.map(([s, g, m]) => [s, `${g}/${m}`, `${r2((g / m) * 100)}%`]) },
      };
    },
  },
  "education.weighted-grade": {
    fields: [
      { id: "items", label: "Score and weight for each completed part", kind: "textarea", default: "88, 20\n76, 15\n92, 25", rows: 5, mono: true, hint: "Score % and weight %, e.g. 88, 20 for an assignment worth 20%." },
      numF("final", "Final exam weight", "40", { suffix: "%", min: 0, max: 100 }), numF("target", "Grade you want overall", "85", { suffix: "%", min: 0 }),
    ],
    compute: (v) => {
      const { pairs, bad } = parsePairs(v.items ?? "");
      if (bad.length) return { error: `Can't read: ${bad[0]}` };
      if (!pairs.length) return null;
      const w = weightedAverage(pairs);
      if (w.totalWeight <= 0) return { error: "The weights add up to zero" };
      const [fw, target] = [num(v.final) || 0, num(v.target)];
      const stats: CalcStat[] = [{ label: "Current grade", value: w.average, fmt: "percent", big: true }, n("Weight completed", w.totalWeight, "%")];
      if (fw > 0 && ok(target)) {
        const need = (target * (w.totalWeight + fw) - w.sum) / fw;
        stats.push({ label: "Needed on the final", value: need, fmt: "percent", big: true, tone: need > 100 ? "bad" : need <= 0 ? "good" : undefined });
        if (Math.abs(w.totalWeight + fw - 100) > 0.01) stats.push(text("Heads-up", `Completed + final weights are ${w.totalWeight + fw}%, not 100%`));
      }
      return { stats };
    },
  },
};
