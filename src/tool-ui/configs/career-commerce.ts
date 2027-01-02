/** Students, careers and commerce/CA calculators (batch M3/M4, 2026-12-21). Merged by ./calculators.ts. */
import { num, type FieldDef } from "../parts/fields";
import type { CalcConfig, CalcStat } from "../templates/calc-types";

type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, ...extra });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({ id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })) });
const area = (id: string, label: string, def: string): FieldDef => ({ id, label, kind: "textarea", default: def, rows: 5 });
const dateF = (id: string, label: string, def = ""): FieldDef => ({ id, label, kind: "date", default: def });
const money = (label: string, value: number, big = false, tone?: CalcStat["tone"]): CalcStat => ({ label, value, fmt: "money", big, tone });
const pct = (label: string, value: number, big = false, tone?: CalcStat["tone"]): CalcStat => ({ label, value, fmt: "percent", big, tone });
const fin = (x: number) => Number.isFinite(x);

/** Net present value of cash flows c[0] (now), c[1] (end of year 1)… at rate r. */
export const npv = (r: number, c: number[]) => c.reduce((s, x, t) => s + x / (1 + r) ** t, 0);
/** IRR by bisection on [-99%, 1000%]; null when the flows don't change sign. */
export function irr(c: number[]): number | null {
  if (!(c.some((x) => x < 0) && c.some((x) => x > 0))) return null;
  let lo = -0.99, hi = 10, flo = npv(lo, c);
  if (flo * npv(hi, c) > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = npv(mid, c);
    if (Math.abs(fm) < 1e-9) return mid;
    if (flo * fm < 0) hi = mid; else { lo = mid; flo = fm; }
  }
  return (lo + hi) / 2;
}
/** Years until cumulative (optionally discounted) cash flow turns non-negative, interpolated within the year. */
export function payback(c: number[], r = 0): number | null {
  let cum = 0;
  for (let t = 0; t < c.length; t++) {
    const x = c[t] / (1 + r) ** t;
    if (cum < 0 && cum + x >= 0) return t - 1 + -cum / x;
    cum += x;
  }
  return cum >= 0 && c[0] >= 0 ? 0 : null;
}

/** Depreciation schedule: straight line (SLM) or written-down value (WDV). */
export function depreciation(cost: number, salvage: number, years: number, method: "slm" | "wdv", ratePct?: number) {
  const rows: [number, number, number, number][] = [];
  let book = cost;
  const slm = (cost - salvage) / years;
  const rate = method === "wdv" ? (ratePct && ratePct > 0 ? ratePct / 100 : 1 - (Math.max(salvage, 1) / cost) ** (1 / years)) : 0;
  for (let y = 1; y <= years; y++) {
    let d = method === "slm" ? slm : book * rate;
    if (method === "slm" && y === years) d = book - salvage;
    d = Math.min(d, Math.max(0, book - (method === "slm" ? salvage : 0)));
    rows.push([y, book, d, book - d]);
    book -= d;
  }
  return { rows, ratePct: method === "wdv" ? rate * 100 : (slm / cost) * 100, closing: book };
}

const addDays = (d: Date, n: number) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; };
const fmtD = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const CALC_CONFIGS_CAREER: Record<string, CalcConfig> = {
  "education.percentile-to-rank": {
    fields: [
      select("mode", "I have my", [["percentile", "Percentile → estimate rank"], ["rank", "Rank → percentile"]]),
      numF("value", "Percentile (or rank)", "97.5", { min: 0, step: "any" }),
      numF("total", "Total candidates in the exam/session", "1200000", { min: 1, step: 1 }),
      numF("seats", "Category quota share (optional, for a rough category rank)", "", { min: 0, max: 100, suffix: "%", step: "any" }),
    ],
    compute: (v) => {
      const total = num(v.total), x = num(v.value);
      if (!(total > 0) || !fin(x) || x < 0) return null;
      if (v.mode === "rank") {
        if (x < 1 || x > total) return { error: "Rank must be between 1 and the number of candidates." };
        const p = (100 * (total - x)) / total;
        return { stats: [{ label: "Percentile (approx.)", value: p.toFixed(4), big: true }, { label: "Candidates ahead of you", value: Math.round(x - 1), fmt: "int" }], note: "Percentile = share of candidates scoring at or below you. Official percentiles are calculated per session from raw scores and normalised, so treat this as a rough guide." };
      }
      if (x > 100) return { error: "Percentile can't be more than 100." };
      const rank = Math.max(1, Math.round(((100 - x) / 100) * total) + 1);
      const share = num(v.seats);
      const stats: CalcStat[] = [{ label: "Estimated rank (all candidates)", value: rank, fmt: "int", big: true }, { label: "Candidates ahead of you", value: rank - 1, fmt: "int" }];
      if (share > 0 && share <= 100) stats.push({ label: `Rough rank within a ${share}% group`, value: Math.max(1, Math.round((rank * share) / 100)), fmt: "int" });
      return { stats, note: "Rank ≈ (100 − percentile) × total candidates ÷ 100 + 1. Actual ranks depend on ties, normalisation across sessions and the final merit list, so check official results and cut-offs." };
    },
  },
  "business.salary-hike": {
    money: true,
    fields: [
      numF("current", "Current salary (CTC or monthly)", "800000", { min: 0 }),
      select("mode", "I know the", [["pct", "Hike percentage"], ["new", "New salary"]]),
      numF("hike", "Hike %", "15", { min: -100, suffix: "%", step: "any" }),
      numF("newSalary", "New salary (if known)", "950000", { min: 0 }),
      numF("inflation", "Inflation this year (optional)", "5", { min: 0, max: 50, suffix: "%", step: "any" }),
    ],
    compute: (v) => {
      const cur = num(v.current);
      if (!(cur > 0)) return null;
      const next = v.mode === "new" ? num(v.newSalary) : cur * (1 + num(v.hike) / 100);
      if (!(next >= 0)) return null;
      const h = ((next - cur) / cur) * 100;
      const inf = num(v.inflation) || 0;
      const real = ((1 + h / 100) / (1 + inf / 100) - 1) * 100;
      return {
        stats: [money("New salary", next, true), pct("Hike", h, true, h >= 0 ? "good" : "bad"), money("Increase", next - cur), money("Increase per month (if yearly figures)", (next - cur) / 12), pct("Real hike after inflation", real, false, real >= 0 ? "good" : "warn")],
        note: real < 0 ? "Your hike is below inflation, so your buying power falls." : "A real (inflation-adjusted) hike above 0% means your buying power grows.",
      };
    },
  },
  "date-time.notice-period": {
    fields: [
      dateF("start", "Resignation date (notice starts)"),
      select("unit", "Notice period in", [["days", "Days"], ["months", "Months"], ["weeks", "Weeks"]], "days"),
      numF("length", "Notice length", "60", { min: 0, step: 1 }),
      select("count", "Counting", [["includes", "Resignation day is day 1"], ["next", "Starts the next day"]]),
      numF("leave", "Leave you'll adjust against notice (days)", "0", { min: 0, step: 1 }),
      numF("basic", "Monthly basic salary (optional, for buyout)", "", { min: 0 }),
      numF("serve", "Days you'll actually serve (optional, for buyout)", "", { min: 0, step: 1 }),
    ],
    compute: (v) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v.start ?? "")) return null;
      const n = Math.floor(num(v.length));
      if (!(n >= 0)) return null;
      const start = new Date(`${v.start}T00:00:00Z`);
      const first = v.count === "next" ? addDays(start, 1) : start;
      let last: Date;
      if (v.unit === "months") { last = new Date(first); last.setUTCMonth(last.getUTCMonth() + n); last = addDays(last, -1); }
      else last = addDays(first, (v.unit === "weeks" ? n * 7 : n) - 1);
      const leave = Math.max(0, Math.floor(num(v.leave) || 0));
      const lwd = addDays(last, -leave);
      const totalDays = Math.round((last.getTime() - first.getTime()) / 864e5) + 1;
      const stats: CalcStat[] = [{ label: "Last working day", value: fmtD(lwd), big: true }, { label: "Notice days (calendar)", value: totalDays, fmt: "int" }];
      if (leave) stats.push({ label: "Without leave adjustment", value: fmtD(last) });
      const basic = num(v.basic), serve = num(v.serve);
      if (basic > 0 && serve >= 0 && v.serve !== "") {
        const short = Math.max(0, totalDays - leave - serve);
        stats.push({ label: "Shortfall days", value: short, fmt: "int" }, { label: "Buyout (approx.)", value: (basic / 30) * short, fmt: "money", tone: "warn" });
      }
      const dow = lwd.getUTCDay();
      return { stats, note: `${dow === 0 || dow === 6 ? "Your last day falls on a weekend; many companies relieve you on the Friday before. " : ""}Buyout uses basic ÷ 30 per day; your contract may use gross pay or working days, so check the clause.` };
    },
  },
  "finance.depreciation": {
    money: true,
    fields: [
      numF("cost", "Asset cost", "500000", { min: 0 }),
      numF("salvage", "Salvage (residual) value", "50000", { min: 0 }),
      numF("years", "Useful life", "5", { min: 1, max: 100, step: 1, suffix: "years" }),
      select("method", "Method", [["slm", "Straight line (SLM)"], ["wdv", "Written-down value (WDV)"]]),
      numF("rate", "WDV rate (leave blank to work it out)", "", { min: 0, max: 100, suffix: "%", step: "any" }),
    ],
    compute: (v) => {
      const cost = num(v.cost), sal = num(v.salvage) || 0, yrs = Math.floor(num(v.years));
      if (!(cost > 0 && yrs >= 1) || sal < 0 || sal >= cost) return sal >= cost && cost > 0 ? { error: "Salvage value must be less than the cost." } : null;
      const method = v.method === "wdv" ? "wdv" : "slm";
      const r = depreciation(cost, sal, yrs, method, num(v.rate) || undefined);
      return {
        stats: [money(method === "slm" ? "Depreciation per year" : "Year 1 depreciation", r.rows[0][2], true), pct(method === "slm" ? "Rate on cost" : "WDV rate", r.ratePct), money("Book value at the end", r.closing), money("Total depreciation", cost - r.closing)],
        table: { caption: "Depreciation schedule", head: ["Year", "Opening value", "Depreciation", "Closing value"], rows: r.rows, fmt: ["int", "money", "money", "money"] },
        note: method === "wdv" ? "WDV charges a fixed % of the remaining book value each year, so depreciation falls over time. Tax rules (e.g. block rates under the Income-tax Act) may differ from accounting rates." : "SLM charges the same amount every year: (cost − salvage) ÷ useful life.",
      };
    },
  },
  "business.ratio-analysis": {
    fields: [
      numF("ca", "Current assets", "800000", { min: 0 }), numF("inv", "Inventory (stock)", "250000", { min: 0 }), numF("cash", "Cash & bank", "120000", { min: 0 }),
      numF("cl", "Current liabilities", "500000", { min: 0 }), numF("debt", "Total debt (loans)", "600000", { min: 0 }), numF("equity", "Shareholders' equity", "1000000", { min: 0 }),
      numF("ta", "Total assets", "2100000", { min: 0 }), numF("sales", "Revenue (sales)", "3000000", { min: 0 }), numF("cogs", "Cost of goods sold", "1900000", { min: 0 }),
      numF("ebit", "Operating profit (EBIT)", "450000"), numF("interest", "Interest expense", "60000", { min: 0 }), numF("np", "Net profit", "290000"), numF("debtors", "Trade receivables (debtors)", "300000", { min: 0 }),
    ],
    compute: (v) => {
      const g = (k: string) => num(v[k]);
      const [ca, inv, cash, cl, debt, eq, ta, sales, cogs, ebit, int, np, deb] = ["ca", "inv", "cash", "cl", "debt", "equity", "ta", "sales", "cogs", "ebit", "interest", "np", "debtors"].map(g);
      const d = (a: number, b: number) => (b ? a / b : NaN);
      const rows: [string, string, string, string][] = [];
      const add = (group: string, name: string, val: number, unit: "x" | "%" | "days", hint: string) => { if (fin(val)) rows.push([group, name, unit === "%" ? `${val.toFixed(1)}%` : unit === "days" ? `${Math.round(val)} days` : `${val.toFixed(2)}×`, hint]); };
      add("Liquidity", "Current ratio", d(ca, cl), "x", "1.5–2 is comfortable");
      add("Liquidity", "Quick (acid-test) ratio", d(ca - inv, cl), "x", "≥ 1 is safe");
      add("Liquidity", "Cash ratio", d(cash, cl), "x", "0.2–0.5 is typical");
      add("Solvency", "Debt-to-equity", d(debt, eq), "x", "< 1 is conservative; varies by industry");
      add("Solvency", "Interest coverage", d(ebit, int), "x", "> 3 is healthy");
      add("Solvency", "Equity ratio", d(eq, ta) * 100, "%", "higher = less borrowed");
      add("Profitability", "Gross margin", d(sales - cogs, sales) * 100, "%", "");
      add("Profitability", "Operating margin", d(ebit, sales) * 100, "%", "");
      add("Profitability", "Net margin", d(np, sales) * 100, "%", "");
      add("Profitability", "Return on equity (ROE)", d(np, eq) * 100, "%", "15%+ is strong");
      add("Profitability", "Return on assets (ROA)", d(np, ta) * 100, "%", "");
      add("Profitability", "ROCE", d(ebit, eq + debt) * 100, "%", "compare with cost of capital");
      add("Efficiency", "Asset turnover", d(sales, ta), "x", "");
      add("Efficiency", "Inventory turnover", d(cogs, inv), "x", "");
      add("Efficiency", "Days inventory", d(inv, cogs) * 365, "days", "");
      add("Efficiency", "Debtor days (DSO)", d(deb, sales) * 365, "days", "compare with your credit terms");
      if (!rows.length) return null;
      return {
        stats: [{ label: "Current ratio", value: fin(d(ca, cl)) ? `${d(ca, cl).toFixed(2)}×` : "—", big: true }, { label: "Debt-to-equity", value: fin(d(debt, eq)) ? `${d(debt, eq).toFixed(2)}×` : "—", big: true }, { label: "Net margin", value: fin(d(np, sales)) ? `${(d(np, sales) * 100).toFixed(1)}%` : "—" }, { label: "Working capital", value: ca - cl, fmt: "money", tone: ca >= cl ? "good" : "bad" }],
        table: { caption: "All ratios", head: ["Group", "Ratio", "Value", "Rule of thumb"], rows, fmt: ["text", "text", "text", "text"] },
        note: "Use figures from the same period. Compare ratios with past years and with companies in the same industry; rules of thumb vary a lot by sector.",
      };
    },
  },
  "finance.npv-irr": {
    money: true,
    fields: [
      area("flows", "Cash flows, one per line: year 0 (investment, negative) first, then each year", "-1000000\n250000\n300000\n350000\n400000\n200000"),
      numF("rate", "Discount rate (cost of capital)", "10", { min: -99, max: 1000, suffix: "%", step: "any" }),
    ],
    compute: (v) => {
      const c = (v.flows ?? "").split(/[\n,;]+/).map((s) => s.replace(/[^\d.eE+-]/g, "")).filter(Boolean).map(Number);
      if (c.length < 2 || c.some((x) => !fin(x))) return c.length ? { error: "Each line needs one number, e.g. -100000 or 25000." } : null;
      const r = num(v.rate) / 100;
      const value = npv(r, c), i = irr(c), pb = payback(c), dpb = payback(c, r);
      const pv = c.slice(1).reduce((s, x, t) => s + x / (1 + r) ** (t + 1), 0);
      let cum = 0;
      return {
        stats: [money("NPV", value, true, value >= 0 ? "good" : "bad"), { label: "IRR", value: i === null ? "No single IRR" : `${(i * 100).toFixed(2)}%`, big: true, tone: i !== null && i > r ? "good" : "warn" },
          { label: "Payback period", value: pb === null ? "Not within these years" : `${pb.toFixed(2)} years` }, { label: "Discounted payback", value: dpb === null ? "Not within these years" : `${dpb.toFixed(2)} years` },
          { label: "Profitability index", value: c[0] < 0 ? (pv / -c[0]).toFixed(2) : "—" }],
        table: { caption: "Year by year", head: ["Year", "Cash flow", "Discount factor", "Present value", "Cumulative PV"], rows: c.map((x, t) => { const f = 1 / (1 + r) ** t; cum += x * f; return [t, x, f.toFixed(4), x * f, cum]; }), fmt: ["int", "money", "text", "money", "money"] },
        note: value >= 0 ? "NPV ≥ 0: the project earns more than the discount rate, so accept it (if it beats the alternatives)." : "NPV < 0: the project earns less than the discount rate.",
      };
    },
  },
};
