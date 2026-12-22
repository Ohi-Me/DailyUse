import { CALC_CONFIGS_2 } from "./calculators-2";
import { CALC_CONFIGS_HOUSEHOLD } from "./household";
import { CALC_CONFIGS_DESIGN } from "./design";
import { CALC_CONFIGS_BUSINESS } from "./business";
import { CALC_CONFIGS_CAREER } from "./career-commerce";
import { CALC_CONFIGS_GAPS, CALC_CONFIGS_N3, CALC_CONFIGS_N6, CALC_CONFIGS_N9 } from "./gap-calcs";
import { CALC_CONFIGS_N11 } from "./gap-calcs-2";
import { CALC_CONFIGS_GRAPHING } from "./graphing";
import { CALC_CONFIGS_CALCULUS } from "./calculus";
import { CALC_CONFIGS_SCIENCE } from "./science";
import { CALC_CONFIGS_MATHS } from "./maths";
import { CALC_CONFIGS_UNIVERSITY } from "./university";
import { CALC_CONFIGS_ENGINEERING } from "./engineering";
import { CALC_CONFIGS_MEDICAL } from "./medical";
import { CALC_CONFIGS_IDENTIFIERS } from "./identifiers";
import { describe, attendance, parseInBase, parseNumberList, toBase } from "@/engines/calc/stats";
import { contrastRatio, formatHsl, formatRgb, parseColor, round, toCmyk, toHex, toHsv, toOklch } from "@/engines/color/color";
import {
  addToDate, addWorkingDays, age, daysBetween, diffYmd, formatInZone, formatLong, offsetLabel, parseHolidays,
  parseYmd, TIME_ZONES, wallTimeToUtc, workingDays, ymd,
} from "@/engines/date/dates";
import { discount, gst, margin, tip } from "@/engines/finance/commerce";
import { cagr, compound, inflation, ppf, rd, simpleInterest, sip, type Growth } from "@/engines/finance/invest";
import { ACTIVITY, bmi, bmr, bodyFatNavy, idealWeight, type Sex } from "@/engines/health/body";
import { num, type FieldDef } from "../parts/fields";
import type { CalcConfig, CalcResult, CalcStat } from "../templates/calc-types";

const ok = (...xs: number[]) => xs.every((x) => Number.isFinite(x));
const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);
const money = (label: string, value: number, big = false): CalcStat => ({ label, value, fmt: "money", big });
const plural = (n: number, word: string) =>
  `${n.toLocaleString("en-IN")} ${word}${n === 1 ? "" : word.endsWith("s") ? "es" : "s"}`;

const rate = (def: string, label = "Interest rate"): FieldDef => ({ id: "rate", label, kind: "number", default: def, suffix: "% a year", min: 0 });
const years = (def: string): FieldDef => ({ id: "years", label: "Time period", kind: "number", default: def, suffix: "years", min: 0 });
const sexField: FieldDef = { id: "sex", label: "Sex", kind: "segmented", options: [{ value: "male", label: "Male" }, { value: "female", label: "Female" }] };

function growthResult(g: Growth, valueLabel: string, investedLabel = "Amount invested", returnsLabel = "Estimated returns"): CalcResult {
  return {
    stats: [money(valueLabel, g.value, true), money(investedLabel, g.invested), money(returnsLabel, g.returns)],
    split: [
      { label: investedLabel, value: g.invested },
      { label: returnsLabel, value: g.returns },
    ],
    table: { caption: "Year by year", head: ["Year", "Invested", "Value"], rows: g.rows.map((r) => [r.year, r.invested, r.value]), fmt: ["int", "money", "money"] },
  };
}

const dateResult = (d: Date): CalcStat[] => [
  { label: "Date", value: formatLong(d), big: true },
  { label: "ISO date", value: ymd(d), copy: true },
];

const WEEKENDS = [
  { value: "0,6", label: "Saturday and Sunday" },
  { value: "0", label: "Sunday only" },
  { value: "5,6", label: "Friday and Saturday" },
  { value: "", label: "No weekend" },
];
const weekendOf = (v: string) => (v ? v.split(",").map(Number) : []);

const zoneOptions = TIME_ZONES.map(([value, label]) => ({ value, label: `${label} (${value})` }));

const WAVE_1: Record<string, CalcConfig> = {
  // ------------------------------------------------------------------ finance
  "finance.sip": {
    money: true,
    fields: [
      { id: "monthly", label: "Monthly investment", kind: "number", default: "10000", min: 0 },
      rate("12", "Expected return"),
      years("10"),
      { id: "stepUp", label: "Yearly step-up (optional)", kind: "number", default: "0", suffix: "%", min: 0, hint: "Raise the SIP amount by this much every year." },
    ],
    compute: (v) => {
      const [p, r, y, s] = [num(v.monthly), num(v.rate), num(v.years), num(v.stepUp) || 0];
      if (!pos(p, y) || !ok(r) || r < 0) return null;
      if (y > 100) return { error: "Enter a period of 100 years or less" };
      return growthResult(sip({ monthly: p, ratePa: r, years: y, stepUpPct: s }), "Total value");
    },
  },
  "finance.compound-interest": {
    money: true,
    fields: [
      { id: "principal", label: "Principal amount", kind: "number", default: "100000", min: 0 },
      rate("8"),
      years("5"),
      {
        id: "n", label: "Compounded", kind: "select", default: "4",
        options: [{ value: "1", label: "Yearly" }, { value: "2", label: "Half-yearly" }, { value: "4", label: "Quarterly" }, { value: "12", label: "Monthly" }, { value: "365", label: "Daily" }],
      },
    ],
    compute: (v) => {
      const [p, r, y, n] = [num(v.principal), num(v.rate), num(v.years), num(v.n)];
      if (!pos(p, y, n) || !ok(r) || r < 0 || y > 200) return null;
      const g = compound({ principal: p, ratePa: r, years: y, perYear: n });
      const res = growthResult(g, "Maturity amount", "Principal", "Interest earned");
      res.stats!.push({ label: "Effective annual rate", value: ((1 + r / 100 / n) ** n - 1) * 100, fmt: "percent" });
      return res;
    },
  },
  "finance.simple-interest": {
    money: true,
    fields: [
      { id: "principal", label: "Principal amount", kind: "number", default: "50000", min: 0 },
      rate("9"),
      { id: "time", label: "Time", kind: "number", default: "3", min: 0 },
      { id: "unit", label: "Time in", kind: "segmented", options: [{ value: "years", label: "Years" }, { value: "months", label: "Months" }] },
    ],
    compute: (v) => {
      const [p, r, t] = [num(v.principal), num(v.rate), num(v.time)];
      if (!pos(p, t) || !ok(r) || r < 0) return null;
      const y = v.unit === "months" ? t / 12 : t;
      const s = simpleInterest({ principal: p, ratePa: r, years: y });
      return {
        stats: [money("Simple interest", s.interest, true), money("Total amount", s.amount, true)],
        split: [{ label: "Principal", value: p }, { label: "Interest", value: s.interest }],
        note: "Simple interest = Principal × Rate × Time ÷ 100.",
      };
    },
  },
  "finance.fd": {
    money: true,
    fields: [
      { id: "principal", label: "Deposit amount", kind: "number", default: "100000", min: 0 },
      rate("7"),
      { id: "time", label: "Tenure", kind: "number", default: "2", min: 0 },
      { id: "unit", label: "Tenure in", kind: "segmented", options: [{ value: "years", label: "Years" }, { value: "months", label: "Months" }] },
      {
        id: "n", label: "Compounded", kind: "select", default: "4",
        options: [{ value: "4", label: "Quarterly (most banks)" }, { value: "12", label: "Monthly" }, { value: "2", label: "Half-yearly" }, { value: "1", label: "Yearly" }],
      },
    ],
    compute: (v) => {
      const [p, r, t, n] = [num(v.principal), num(v.rate), num(v.time), num(v.n)];
      if (!pos(p, t, n) || !ok(r) || r < 0) return null;
      const y = v.unit === "months" ? t / 12 : t;
      const res = growthResult(compound({ principal: p, ratePa: r, years: y, perYear: n }), "Maturity amount", "Deposit", "Interest earned");
      res.note = "An estimate before tax. Banks may pay simple interest on deposits under 6 months, and TDS can apply to the interest.";
      return res;
    },
  },
  "finance.rd": {
    money: true,
    fields: [
      { id: "monthly", label: "Monthly deposit", kind: "number", default: "5000", min: 0 },
      rate("6.5"),
      { id: "months", label: "Tenure", kind: "number", default: "24", suffix: "months", min: 1 },
    ],
    compute: (v) => {
      const [p, r, m] = [num(v.monthly), num(v.rate), Math.round(num(v.months))];
      if (!pos(p, m) || !ok(r) || r < 0 || m > 1200) return null;
      const res = growthResult(rd({ monthly: p, ratePa: r, months: m }), "Maturity amount", "Total deposited", "Interest earned");
      res.note = "Uses quarterly compounding on each instalment, the method Indian banks and post offices use.";
      return res;
    },
  },
  "finance.ppf": {
    money: true,
    fields: [
      { id: "yearly", label: "Yearly deposit", kind: "number", default: "150000", min: 0, hint: "PPF allows ₹500 to ₹1,50,000 a year." },
      rate("7.1"),
      { id: "years", label: "Time period", kind: "number", default: "15", suffix: "years", min: 15, hint: "15 years, extendable in blocks of 5." },
    ],
    compute: (v) => {
      const [d, r, y] = [num(v.yearly), num(v.rate), Math.round(num(v.years))];
      if (!pos(d, y) || !ok(r) || r < 0 || y > 100) return null;
      const res = growthResult(ppf({ yearly: d, ratePa: r, years: y }), "Maturity value", "Total deposited", "Interest earned");
      res.note = d > 150000 ? "Deposits above ₹1,50,000 a year do not earn PPF interest." : "Assumes the deposit is made before the 5th of April each year and the rate stays the same.";
      return res;
    },
  },
  "finance.cagr": {
    money: true,
    fields: [
      { id: "start", label: "Starting value", kind: "number", default: "100000", min: 0 },
      { id: "end", label: "Ending value", kind: "number", default: "200000", min: 0 },
      years("5"),
    ],
    compute: (v) => {
      const [s, e, y] = [num(v.start), num(v.end), num(v.years)];
      if (!pos(s, y) || !ok(e) || e < 0) return null;
      return {
        stats: [
          { label: "CAGR", value: cagr(s, e, y), fmt: "percent", big: true },
          { label: "Absolute return", value: ((e - s) / s) * 100, fmt: "percent" },
          money("Gain", e - s),
        ],
      };
    },
  },
  "finance.inflation": {
    money: true,
    fields: [
      { id: "amount", label: "Amount today", kind: "number", default: "100000", min: 0 },
      rate("6", "Inflation rate"),
      years("10"),
    ],
    compute: (v) => {
      const [a, r, y] = [num(v.amount), num(v.rate), num(v.years)];
      if (!pos(a, y) || !ok(r)) return null;
      const res = inflation(a, r, y);
      return {
        stats: [money(`Cost of the same things in ${y} years`, res.futureCost, true), money(`What ${a.toLocaleString("en-IN")} in ${y} years is worth today`, res.presentValue, true)],
        note: "Prices grow by the inflation rate every year, so money loses buying power over time.",
      };
    },
  },
  "finance.gst": {
    money: true,
    fields: [
      { id: "amount", label: "Amount", kind: "number", default: "1000", min: 0 },
      {
        id: "rate", label: "GST rate", kind: "segmented", default: "18",
        options: ["3", "5", "12", "18", "28", "40"].map((r) => ({ value: r, label: `${r}%` })).concat({ value: "custom", label: "Other" }),
      },
      { id: "custom", label: "Custom rate", kind: "number", default: "0.25", suffix: "%", show: (v) => v.rate === "custom" },
      { id: "mode", label: "The amount", kind: "segmented", options: [{ value: "add", label: "Excludes GST (add GST)" }, { value: "remove", label: "Includes GST (remove GST)" }] },
      { id: "supply", label: "Supply", kind: "segmented", options: [{ value: "intra", label: "Within a state (CGST + SGST)" }, { value: "inter", label: "Between states (IGST)" }] },
    ],
    compute: (v) => {
      const a = num(v.amount);
      const r = v.rate === "custom" ? num(v.custom) : num(v.rate);
      if (!pos(a) || !ok(r) || r < 0) return null;
      const g = gst(a, r, v.mode === "remove" ? "remove" : "add");
      const split: CalcStat[] =
        v.supply === "inter"
          ? [money(`IGST (${r}%)`, g.tax)]
          : [money(`CGST (${r / 2}%)`, g.half), money(`SGST (${r / 2}%)`, g.half)];
      return {
        stats: [money("Price before GST", g.base, true), money("Total with GST", g.total, true), money("GST amount", g.tax), ...split],
        note: "From 22 September 2025 most goods and services use the 5% or 18% slab, with 40% for luxury and sin goods. Older invoices may use 12% or 28%.",
      };
    },
  },
  "calculators.discount": {
    money: true,
    fields: [
      { id: "price", label: "Original price", kind: "number", default: "2499", min: 0 },
      { id: "pct", label: "Discount", kind: "number", default: "20", suffix: "%", min: 0, max: 100 },
      { id: "extra", label: "Extra discount (optional)", kind: "number", default: "0", suffix: "%", min: 0, max: 100, hint: "Applied after the first discount, like “20% + 10% off”." },
    ],
    compute: (v) => {
      const [p, d, e] = [num(v.price), num(v.pct), num(v.extra) || 0];
      if (!pos(p) || !ok(d) || d < 0 || d > 100 || e < 0 || e > 100) return null;
      const r = discount(p, d, e);
      return { stats: [money("You pay", r.final, true), money("You save", r.saved, true), { label: "Total discount", value: r.effectivePct, fmt: "percent" }] };
    },
  },
  "calculators.tip": {
    money: true,
    fields: [
      { id: "bill", label: "Bill amount", kind: "number", default: "2400", min: 0 },
      { id: "pct", label: "Tip", kind: "number", default: "10", suffix: "%", min: 0 },
      { id: "people", label: "Split between", kind: "number", default: "4", suffix: "people", min: 1, step: 1 },
      { id: "round", label: "Round each share up", kind: "toggle" },
    ],
    compute: (v) => {
      const [b, t, n] = [num(v.bill), num(v.pct), Math.round(num(v.people))];
      if (!pos(b, n) || !ok(t) || t < 0) return null;
      const r = tip(b, t, n, v.round === "true");
      return { stats: [money("Each person pays", r.perPerson, true), money("Total with tip", r.total, true), money("Tip", r.tip)] };
    },
  },
  "business.profit-margin": {
    money: true,
    fields: [
      { id: "mode", label: "Find", kind: "segmented", options: [{ value: "margin", label: "Margin from cost and price" }, { value: "price", label: "Price for a target margin" }] },
      { id: "cost", label: "Cost price", kind: "number", default: "800", min: 0 },
      { id: "price", label: "Selling price", kind: "number", default: "1000", min: 0, show: (v) => v.mode !== "price" },
      { id: "target", label: "Target margin", kind: "number", default: "25", suffix: "%", min: 0, max: 99.99, show: (v) => v.mode === "price" },
    ],
    compute: (v) => {
      const c = num(v.cost);
      if (v.mode === "price") {
        const m = num(v.target);
        if (!pos(c) || !ok(m) || m < 0 || m >= 100) return null;
        const price = c / (1 - m / 100);
        return { stats: [money("Selling price", price, true), money("Profit", price - c), { label: "Markup on cost", value: ((price - c) / c) * 100, fmt: "percent" }] };
      }
      const p = num(v.price);
      if (!pos(c, p)) return null;
      const r = margin(c, p);
      return {
        stats: [
          { ...money(r.profit >= 0 ? "Profit" : "Loss", Math.abs(r.profit), true), tone: r.profit >= 0 ? "good" : "bad" },
          { label: "Profit margin", value: r.marginPct, fmt: "percent", big: true },
          { label: "Markup", value: r.markupPct, fmt: "percent" },
        ],
        note: "Margin is profit as a share of the selling price; markup is profit as a share of the cost.",
      };
    },
  },

  // ------------------------------------------------------------------ health
  "health.bmi": {
    fields: [
      { id: "units", label: "Units", kind: "segmented", options: [{ value: "metric", label: "kg and cm" }, { value: "imperial", label: "lb, ft and in" }] },
      { id: "kg", label: "Weight", kind: "number", default: "70", suffix: "kg", min: 0, show: (v) => v.units !== "imperial" },
      { id: "cm", label: "Height", kind: "number", default: "170", suffix: "cm", min: 0, show: (v) => v.units !== "imperial" },
      { id: "lb", label: "Weight", kind: "number", default: "154", suffix: "lb", min: 0, show: (v) => v.units === "imperial" },
      { id: "ft", label: "Height (feet)", kind: "number", default: "5", suffix: "ft", min: 0, show: (v) => v.units === "imperial" },
      { id: "in", label: "Height (inches)", kind: "number", default: "7", suffix: "in", min: 0, show: (v) => v.units === "imperial" },
      { id: "scale", label: "Cut-offs", kind: "select", options: [{ value: "who", label: "WHO (global)" }, { value: "asian", label: "South Asian (India)" }] },
    ],
    compute: (v) => {
      const imperial = v.units === "imperial";
      const kg = imperial ? num(v.lb) * 0.45359237 : num(v.kg);
      const cm = imperial ? (num(v.ft) * 12 + (num(v.in) || 0)) * 2.54 : num(v.cm);
      if (!pos(kg, cm) || cm < 50 || cm > 272) return null;
      const r = bmi(kg, cm, v.scale === "asian" ? "asian" : "who");
      const show = (x: number) => (imperial ? `${round(x / 0.45359237, 1)} lb` : `${round(x, 1)} kg`);
      return {
        stats: [
          { label: "Your BMI", value: round(r.value, 1), big: true },
          { label: "Category", value: r.category, big: true, tone: r.category === "Healthy weight" ? "good" : "warn" },
          { label: "Healthy weight for your height", value: `${show(r.healthyMin)} – ${show(r.healthyMax)}` },
        ],
        note: "BMI is a screening measure for adults. It does not tell muscle from fat; ask a doctor about your health.",
      };
    },
  },
  "health.calories": {
    fields: [
      sexField,
      { id: "age", label: "Age", kind: "number", default: "30", suffix: "years", min: 15, max: 100 },
      { id: "kg", label: "Weight", kind: "number", default: "70", suffix: "kg", min: 0 },
      { id: "cm", label: "Height", kind: "number", default: "170", suffix: "cm", min: 0 },
      { id: "activity", label: "Activity", kind: "select", default: "1.375", options: ACTIVITY },
    ],
    compute: (v) => {
      const [a, kg, cm, f] = [num(v.age), num(v.kg), num(v.cm), num(v.activity)];
      if (!pos(a, kg, cm, f)) return null;
      const base = bmr(v.sex as Sex, kg, cm, a);
      const tdee = base * f;
      const kcal = (label: string, x: number, big = false): CalcStat => ({ label, value: Math.round(x), fmt: "int", unit: "kcal/day", big });
      return {
        stats: [
          kcal("Maintain weight", tdee, true),
          kcal("Resting (BMR)", base, true),
          kcal("Lose about 0.5 kg a week", tdee - 500),
          kcal("Gain about 0.5 kg a week", tdee + 500),
        ],
        note: "Uses the Mifflin–St Jeor equation. Do not go below about 1,200 kcal (women) or 1,500 kcal (men) a day without medical advice.",
      };
    },
  },
  "health.body-fat": {
    fields: [
      sexField,
      { id: "cm", label: "Height", kind: "number", default: "175", suffix: "cm", min: 0 },
      { id: "neck", label: "Neck", kind: "number", default: "38", suffix: "cm", min: 0, hint: "Just below the larynx." },
      { id: "waist", label: "Waist", kind: "number", default: "85", suffix: "cm", min: 0, hint: "Men: at the navel. Women: at the narrowest point." },
      { id: "hip", label: "Hip", kind: "number", default: "95", suffix: "cm", min: 0, show: (v) => v.sex === "female" },
    ],
    compute: (v) => {
      const sex = v.sex as Sex;
      const [cm, neck, waist, hip] = [num(v.cm), num(v.neck), num(v.waist), num(v.hip)];
      if (!pos(cm, neck, waist) || (sex === "female" && !pos(hip))) return null;
      if (waist <= neck) return { error: "Waist must be larger than neck" };
      const bf = bodyFatNavy(sex, cm, neck, waist, hip);
      if (!Number.isFinite(bf) || bf <= 0 || bf > 70) return { error: "These measurements do not give a sensible result. Check them." };
      const [ess, ath, fit, avg] = sex === "male" ? [6, 14, 18, 25] : [14, 21, 25, 32];
      const category = bf < ess ? "Essential fat" : bf < ath ? "Athletic" : bf < fit ? "Fitness" : bf < avg ? "Average" : "Above average";
      return {
        stats: [{ label: "Body fat", value: round(bf, 1), fmt: "percent", big: true }, { label: "Category", value: category, big: true }],
        note: "US Navy tape-measure method; typically within 3–4% of a lab measurement.",
      };
    },
  },
  "health.ideal-weight": {
    fields: [sexField, { id: "cm", label: "Height", kind: "number", default: "170", suffix: "cm", min: 0 }],
    compute: (v) => {
      const cm = num(v.cm);
      if (!pos(cm) || cm < 130 || cm > 230) return cm ? { error: "Enter a height between 130 and 230 cm" } : null;
      const w = idealWeight(v.sex as Sex, cm);
      const m = cm / 100;
      const kg = (label: string, x: number): CalcStat => ({ label, value: round(x, 1), unit: "kg" });
      return {
        stats: [
          { label: "Healthy range (BMI 18.5–24.9)", value: `${round(18.5 * m * m, 1)} – ${round(24.9 * m * m, 1)} kg`, big: true },
          kg("Devine formula", w.devine),
          kg("Robinson formula", w.robinson),
          kg("Miller formula", w.miller),
          kg("Hamwi formula", w.hamwi),
        ],
        note: "Formulas give a rough target only. Frame size, muscle and age matter too.",
      };
    },
  },
  "health.due-date": {
    fields: [
      { id: "lmp", label: "First day of your last period", kind: "date" },
      { id: "cycle", label: "Usual cycle length", kind: "number", default: "28", suffix: "days", min: 20, max: 45 },
    ],
    compute: (v) => {
      const lmp = parseYmd(v.lmp);
      const cycle = num(v.cycle);
      if (!lmp || !pos(cycle) || cycle < 20 || cycle > 45) return null;
      const shift = cycle - 28;
      const due = addToDate(lmp, 280 + shift, "days");
      const conception = addToDate(lmp, 14 + shift, "days");
      const today = parseYmd(ymd(new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)))!;
      const along = daysBetween(lmp, today);
      const stats: CalcStat[] = [{ label: "Estimated due date", value: formatLong(due), big: true }];
      if (along >= 0 && along <= 300) {
        const tri = along < 98 ? "First trimester" : along < 196 ? "Second trimester" : "Third trimester";
        stats.push({ label: "How far along today", value: `${Math.floor(along / 7)} weeks, ${along % 7} days`, big: true }, { label: "Trimester", value: tri });
      }
      stats.push({ label: "Likely conception date", value: formatLong(conception) });
      return { stats, note: "Only about 1 in 25 babies arrive on the due date. Your doctor or midwife will confirm it with a scan." };
    },
  },

  // ------------------------------------------------------------------ date & time
  "date-time.age": {
    fields: [
      { id: "dob", label: "Date of birth", kind: "date" },
      { id: "on", label: "Age on", kind: "date", default: "today" },
    ],
    compute: (v) => {
      const [b, on] = [parseYmd(v.dob), parseYmd(v.on)];
      if (!b || !on) return null;
      if (on < b) return { error: "The date of birth must be before the 'age on' date" };
      const a = age(b, on);
      return {
        stats: [
          { label: "Age", value: `${plural(a.years, "year")}, ${plural(a.months, "month")}, ${plural(a.days, "day")}`, big: true },
          { label: "Next birthday", value: a.nextBirthdayInDays === 0 ? "Today. Happy birthday!" : `In ${plural(a.nextBirthdayInDays, "day")}`, big: true },
          { label: "Total months", value: a.totalMonths, fmt: "int" },
          { label: "Total weeks", value: a.totalWeeks, fmt: "int" },
          { label: "Total days", value: a.totalDays, fmt: "int" },
          { label: "Born on a", value: a.bornOn },
        ],
      };
    },
  },
  "date-time.date-difference": {
    fields: [
      { id: "start", label: "Start date", kind: "date", default: "today" },
      { id: "end", label: "End date", kind: "date" },
      { id: "inclusive", label: "Include the end date", kind: "toggle" },
    ],
    compute: (v) => {
      const [a, b] = [parseYmd(v.start), parseYmd(v.end)];
      if (!a || !b) return null;
      const [s, e] = a <= b ? [a, b] : [b, a];
      const extra = v.inclusive === "true" ? 1 : 0;
      const days = daysBetween(s, e) + extra;
      const d = diffYmd(s, addToDate(e, extra, "days"));
      return {
        stats: [
          { label: "Difference", value: plural(days, "day"), big: true },
          { label: "In years, months and days", value: `${plural(d.years, "year")}, ${plural(d.months, "month")}, ${plural(d.days, "day")}`, big: true },
          { label: "In weeks", value: `${plural(Math.floor(days / 7), "week")}, ${plural(days % 7, "day")}` },
          { label: "Working days (Mon–Fri)", value: workingDays(s, addToDate(e, extra - 1, "days"), [0, 6]).working, fmt: "int" },
          { label: "Hours", value: days * 24, fmt: "int" },
        ],
      };
    },
  },
  "date-time.add-days": {
    fields: [
      { id: "start", label: "Start date", kind: "date", default: "today" },
      { id: "op", label: "Operation", kind: "segmented", options: [{ value: "add", label: "Add" }, { value: "sub", label: "Subtract" }] },
      { id: "n", label: "Amount", kind: "number", default: "30", min: 0, step: 1 },
      {
        id: "unit", label: "Unit", kind: "select",
        options: [{ value: "days", label: "Days" }, { value: "weeks", label: "Weeks" }, { value: "months", label: "Months" }, { value: "years", label: "Years" }, { value: "working", label: "Working days (Mon–Fri)" }],
      },
    ],
    compute: (v) => {
      const d = parseYmd(v.start);
      const n = num(v.n);
      if (!d || !ok(n) || n < 0 || n > 100_000) return null;
      const signed = v.op === "sub" ? -Math.round(n) : Math.round(n);
      const out = v.unit === "working" ? addWorkingDays(d, signed, [0, 6]) : addToDate(d, signed, v.unit as "days" | "weeks" | "months" | "years");
      return { stats: dateResult(out) };
    },
  },
  "date-time.working-days": {
    fields: [
      { id: "start", label: "Start date", kind: "date", default: "today" },
      { id: "end", label: "End date", kind: "date" },
      { id: "weekend", label: "Weekend", kind: "select", options: WEEKENDS },
      { id: "holidays", label: "Holidays to skip (optional)", kind: "textarea", rows: 3, placeholder: "2026-01-26\n2026-08-15", mono: true },
    ],
    compute: (v) => {
      const [a, b] = [parseYmd(v.start), parseYmd(v.end)];
      if (!a || !b) return null;
      const h = parseHolidays(v.holidays ?? "");
      if (h.bad.length) return { error: `Write holidays as YYYY-MM-DD. Could not read: ${h.bad.slice(0, 3).join(", ")}` };
      if (Math.abs(daysBetween(a, b)) > 365 * 200) return { error: "Choose dates less than 200 years apart" };
      const r = workingDays(a, b, weekendOf(v.weekend), h.dates);
      return {
        stats: [
          { label: "Working days", value: r.working, fmt: "int", big: true },
          { label: "Weekend days", value: r.weekendDays, fmt: "int" },
          { label: "Holidays skipped", value: r.holidayDays, fmt: "int" },
          { label: "Total days (both dates included)", value: r.total, fmt: "int" },
        ],
      };
    },
  },
  "date-time.time-zone": {
    fields: [
      { id: "when", label: "Date and time", kind: "datetime", default: "now" },
      { id: "from", label: "From time zone", kind: "select", default: "Asia/Kolkata", options: zoneOptions },
      { id: "to", label: "To time zone", kind: "select", default: "America/New_York", options: zoneOptions },
    ],
    compute: (v) => {
      if (!v.when) return null;
      const utc = wallTimeToUtc(v.when, v.from);
      if (utc === null) return null;
      const diff = (zoneOffsetMinutes(v.to, utc) - zoneOffsetMinutes(v.from, utc)) / 60;
      return {
        stats: [
          { label: `Time in ${label(v.to)}`, value: formatInZone(utc, v.to), big: true },
          { label: `Time in ${label(v.from)}`, value: formatInZone(utc, v.from), big: true },
          { label: "Difference", value: diff === 0 ? "Same time" : `${label(v.to)} is ${Math.abs(diff)} h ${diff > 0 ? "ahead" : "behind"}` },
          { label: "Offsets", value: `${offsetLabel(v.from, utc)} → ${offsetLabel(v.to, utc)}` },
          { label: "UTC", value: new Date(utc).toISOString().replace(".000", ""), copy: true },
        ],
        note: "Daylight-saving time is applied automatically for the date you choose.",
      };
    },
  },
  "developer.unix-timestamp": {
    fields: [
      { id: "mode", label: "Convert", kind: "segmented", options: [{ value: "toDate", label: "Timestamp → date" }, { value: "toTs", label: "Date → timestamp" }] },
      { id: "ts", label: "Unix timestamp", kind: "text", default: "1767225600", mono: true, hint: "Seconds or milliseconds; detected automatically.", show: (v) => v.mode !== "toTs" },
      { id: "when", label: "Date and time (your time zone)", kind: "datetime", default: "now", show: (v) => v.mode === "toTs" },
    ],
    compute: (v) => {
      let ms: number;
      if (v.mode === "toTs") {
        if (!v.when) return null;
        ms = new Date(v.when).getTime();
      } else {
        const t = v.ts.trim();
        if (!/^-?\d{1,16}$/.test(t)) return t ? { error: "A Unix timestamp is a whole number of seconds (or milliseconds)" } : null;
        const n = Number(t);
        ms = Math.abs(n) >= 1e11 ? n : n * 1000;
      }
      if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) return { error: "That date is out of range" };
      const d = new Date(ms);
      const rel = (ms - Date.now()) / 1000;
      return {
        stats: [
          { label: "Unix seconds", value: String(Math.floor(ms / 1000)), copy: true, big: true },
          { label: "Your local time", value: d.toLocaleString("en-GB", { dateStyle: "full", timeStyle: "long" }), big: true },
          { label: "UTC (ISO 8601)", value: d.toISOString(), copy: true },
          { label: "Milliseconds", value: String(ms), copy: true },
          { label: "Relative", value: relative(rel) },
        ],
      };
    },
  },

  // ------------------------------------------------------------------ education & maths
  "education.cgpa": {
    fields: [
      { id: "mode", label: "Convert", kind: "segmented", options: [{ value: "toPct", label: "CGPA → percentage" }, { value: "toCgpa", label: "Percentage → CGPA" }] },
      { id: "cgpa", label: "CGPA", kind: "number", default: "8.4", min: 0, max: 10, show: (v) => v.mode !== "toCgpa" },
      { id: "pct", label: "Percentage", kind: "number", default: "80", suffix: "%", min: 0, max: 100, show: (v) => v.mode === "toCgpa" },
      { id: "factor", label: "Multiplier", kind: "number", default: "9.5", hint: "CBSE and many universities use 9.5. Check your university's rule." },
    ],
    compute: (v) => {
      const f = num(v.factor);
      if (!pos(f)) return null;
      if (v.mode === "toCgpa") {
        const p = num(v.pct);
        if (!ok(p) || p < 0 || p > 100) return null;
        return { stats: [{ label: "CGPA", value: round(p / f, 2), big: true }], note: `CGPA = percentage ÷ ${f}` };
      }
      const c = num(v.cgpa);
      if (!ok(c) || c < 0 || c > 10) return null;
      return { stats: [{ label: "Percentage", value: Math.min(100, round(c * f, 2)), fmt: "percent", big: true }], note: `Percentage = CGPA × ${f}` };
    },
  },
  "education.attendance": {
    fields: [
      { id: "attended", label: "Classes attended", kind: "number", default: "42", min: 0, step: 1 },
      { id: "total", label: "Classes held", kind: "number", default: "60", min: 1, step: 1 },
      { id: "required", label: "Required attendance", kind: "number", default: "75", suffix: "%", min: 1, max: 100 },
    ],
    compute: (v) => {
      const [a, t, r] = [Math.round(num(v.attended)), Math.round(num(v.total)), num(v.required)];
      if (!ok(a, t, r) || t <= 0 || a < 0 || r <= 0 || r > 100) return null;
      if (a > t) return { error: "Classes attended cannot be more than classes held" };
      const res = attendance(a, t, r);
      const short = res.pct < r;
      return {
        stats: [
          { label: "Current attendance", value: round(res.pct, 2), fmt: "percent", big: true, tone: short ? "bad" : "good" },
          short
            ? { label: `Classes in a row needed to reach ${r}%`, value: plural(res.needed, "class"), big: true, tone: "warn" }
            : { label: `Classes you can miss and stay at ${r}% or above`, value: plural(res.canMiss, "class"), big: true, tone: "good" },
        ],
      };
    },
  },
  "calculators.average": {
    fields: [{ id: "list", label: "Numbers", kind: "textarea", default: "12, 15, 18, 15, 20, 9", placeholder: "Separate with commas, spaces or new lines", mono: true }],
    compute: (v) => {
      const { values, bad } = parseNumberList(v.list ?? "");
      if (bad.length) return { error: `Not a number: ${bad.slice(0, 3).join(", ")}` };
      if (!values.length) return null;
      const d = describe(values);
      const n = (label: string, value: number, big = false): CalcStat => ({ label, value, big });
      return {
        stats: [
          n("Average (mean)", d.mean, true),
          n("Median", d.median, true),
          { label: "Mode", value: d.modes.length ? d.modes.join(", ") : "No repeated value" },
          n("Count", d.count),
          n("Sum", d.sum),
          n("Range", d.range),
          n("Smallest", d.min),
          n("Largest", d.max),
          n("Standard deviation (sample)", d.sdSample),
          n("Standard deviation (population)", d.sdPopulation),
        ],
      };
    },
  },
  "developer.number-base": {
    fields: [
      { id: "value", label: "Number", kind: "text", default: "255", mono: true },
      {
        id: "base", label: "Written in", kind: "select", default: "10",
        options: [{ value: "10", label: "Decimal (base 10)" }, { value: "2", label: "Binary (base 2)" }, { value: "8", label: "Octal (base 8)" }, { value: "16", label: "Hexadecimal (base 16)" }, { value: "other", label: "Other base" }],
      },
      { id: "custom", label: "Base (2–36)", kind: "number", default: "36", min: 2, max: 36, step: 1, show: (v) => v.base === "other" },
    ],
    compute: (v) => {
      if (!v.value.trim()) return null;
      const base = v.base === "other" ? Math.round(num(v.custom)) : Number(v.base);
      if (!(base >= 2 && base <= 36)) return { error: "Choose a base between 2 and 36" };
      let n: bigint;
      try {
        n = parseInBase(v.value, base);
      } catch (e) {
        return { error: (e as Error).message };
      }
      const s = (label: string, b: number, big = false): CalcStat => ({ label, value: toBase(n, b), copy: true, big, fmt: "text" });
      const stats = [s("Decimal", 10, true), s("Hexadecimal", 16, true), s("Binary", 2), s("Octal", 8)];
      if (v.base === "other" && ![2, 8, 10, 16].includes(base)) stats.push(s(`Base ${base}`, base));
      return { stats };
    },
  },

  // ------------------------------------------------------------------ colour
  "color-design.color-converter": {
    fields: [{ id: "color", label: "Colour", kind: "color", default: "#e8590c", hint: "Type HEX, rgb() or hsl(), or use the picker." }],
    compute: (v) => {
      const c = parseColor(v.color ?? "");
      if (!c) return v.color?.trim() ? { error: "Enter a colour like #e8590c, rgb(232, 89, 12) or hsl(21, 90%, 48%)" } : null;
      const [h, s, val] = toHsv(c);
      const [cy, m, y, k] = toCmyk(c);
      const [L, C, H] = toOklch(c);
      const t = (label: string, value: string, big = false): CalcStat => ({ label, value, copy: true, big, fmt: "text" });
      return {
        swatches: [{ label: toHex(c), color: toHex(c) }],
        stats: [
          t("HEX", toHex(c), true),
          t("RGB", formatRgb(c), true),
          t("HSL", formatHsl(c)),
          t("HSV / HSB", `hsv(${round(h)}, ${round(s)}%, ${round(val)}%)`),
          t("CMYK (approximate)", `cmyk(${round(cy)}%, ${round(m)}%, ${round(y)}%, ${round(k)}%)`),
          t("OKLCH", `oklch(${round(L, 3)} ${round(C, 3)} ${round(H, 1)})`),
        ],
      };
    },
  },
  "color-design.contrast-checker": {
    fields: [
      { id: "fg", label: "Text colour", kind: "color", default: "#1f2937" },
      { id: "bg", label: "Background colour", kind: "color", default: "#ffffff" },
    ],
    compute: (v) => {
      const [fg, bg] = [parseColor(v.fg ?? ""), parseColor(v.bg ?? "")];
      if (!fg || !bg) return { error: "Enter two colours, for example #1f2937 and #ffffff" };
      const r = contrastRatio(fg, bg);
      const check = (label: string, min: number): CalcStat => ({ label: `${label} (${min}:1)`, value: r >= min ? "Pass" : "Fail", tone: r >= min ? "good" : "bad" });
      return {
        stats: [
          { label: "Contrast ratio", value: `${(Math.floor(r * 100) / 100).toFixed(2)}:1`, big: true, tone: r >= 4.5 ? "good" : r >= 3 ? "warn" : "bad" },
          check("AA normal text", 4.5),
          check("AA large text", 3),
          check("AAA normal text", 7),
          check("AAA large text", 4.5),
          check("UI components and icons", 3),
        ],
        sample: { fg: toHex(fg), bg: toHex(bg) },
        note: "Large text means at least 24 px regular or 18.66 px bold. Ratios follow WCAG 2.2.",
      };
    },
  },
};

function label(zone: string): string {
  return TIME_ZONES.find(([z]) => z === zone)?.[1] ?? zone;
}

function zoneOffsetMinutes(zone: string, at: number): number {
  const m = /UTC([+−])(\d{2}):(\d{2})/.exec(offsetLabel(zone, at));
  if (!m) return 0;
  return (m[1] === "−" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

function relative(seconds: number): string {
  const abs = Math.abs(seconds);
  const units: [number, string][] = [[31_556_952, "year"], [2_629_746, "month"], [86_400, "day"], [3600, "hour"], [60, "minute"]];
  for (const [size, name] of units) {
    if (abs >= size) {
      const n = Math.floor(abs / size);
      return seconds < 0 ? `${plural(n, name)} ago` : `in ${plural(n, name)}`;
    }
  }
  return "now";
}

/** Every calculator config, by tool id. */
export const CALC_CONFIGS: Record<string, CalcConfig> = { ...WAVE_1, ...CALC_CONFIGS_2, ...CALC_CONFIGS_SCIENCE, ...CALC_CONFIGS_MATHS, ...CALC_CONFIGS_UNIVERSITY, ...CALC_CONFIGS_ENGINEERING, ...CALC_CONFIGS_MEDICAL, ...CALC_CONFIGS_IDENTIFIERS, ...CALC_CONFIGS_HOUSEHOLD, ...CALC_CONFIGS_DESIGN, ...CALC_CONFIGS_BUSINESS, ...CALC_CONFIGS_GRAPHING, ...CALC_CONFIGS_CALCULUS, ...CALC_CONFIGS_CAREER, ...CALC_CONFIGS_GAPS, ...CALC_CONFIGS_N3, ...CALC_CONFIGS_N6, ...CALC_CONFIGS_N9, ...CALC_CONFIGS_N11 };
