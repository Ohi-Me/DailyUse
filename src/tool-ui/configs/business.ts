/** Business and marketing metric calculators. Merged by ./calculators.ts. Formulas are short, so they live here. */
import { normalCdf } from "@/engines/calc/math";
import { num, type FieldDef } from "../parts/fields";
import type { CalcConfig, CalcStat } from "../templates/calc-types";

type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, ...extra });
const money = (label: string, value: number, big = false): CalcStat => ({ label, value, fmt: "money", big });
const pct = (label: string, value: number, big = false, tone?: CalcStat["tone"]): CalcStat => ({ label, value, fmt: "percent", big, tone });
const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);

/** Two-proportion z-test (pooled), two-sided. */
export function abTest(nA: number, cA: number, nB: number, cB: number) {
  const pA = cA / nA, pB = cB / nB, p = (cA + cB) / (nA + nB);
  const se = Math.sqrt(p * (1 - p) * (1 / nA + 1 / nB));
  const z = se ? (pB - pA) / se : 0;
  const pValue = 2 * (1 - normalCdf(Math.abs(z)));
  return { pA, pB, uplift: pA ? (pB - pA) / pA : 0, z, pValue };
}

export const CALC_CONFIGS_BUSINESS: Record<string, CalcConfig> = {
  "business.ab-test-significance": {
    fields: [numF("na", "Visitors to A (control)", "5000", { min: 1 }), numF("ca", "Conversions in A", "200", { min: 0 }), numF("nb", "Visitors to B (variant)", "5000", { min: 1 }), numF("cb", "Conversions in B", "245", { min: 0 }), numF("conf", "Confidence level", "95", { suffix: "%", min: 50, max: 99.9 })],
    compute: (v) => {
      const [na, ca, nb, cb, conf] = [num(v.na), num(v.ca), num(v.nb), num(v.cb), num(v.conf) || 95];
      if (!pos(na, nb) || ca < 0 || cb < 0 || ca > na || cb > nb) return null;
      const r = abTest(na, ca, nb, cb);
      const sig = r.pValue < 1 - conf / 100;
      return {
        stats: [{ label: sig ? "Significant" : "Not significant yet", value: sig ? (r.pB > r.pA ? "B wins" : "A wins") : "Keep testing", big: true, tone: sig ? "good" : "warn" }, pct("Conversion A", r.pA * 100), pct("Conversion B", r.pB * 100), pct("Relative uplift", r.uplift * 100, true, r.uplift >= 0 ? "good" : "bad"), { label: "p-value", value: r.pValue < 0.0001 ? "< 0.0001" : r.pValue.toFixed(4) }, { label: "z-score", value: r.z.toFixed(2) }],
        note: "Two-sided two-proportion z-test. Decide the sample size before starting and don't stop the test the moment it turns significant.",
      };
    },
  },
  "business.ad-metrics": {
    money: true,
    fields: [numF("spend", "Ad spend", "25000", { min: 0 }), numF("imp", "Impressions", "400000", { min: 0 }), numF("clicks", "Clicks", "6000", { min: 0 }), numF("conv", "Conversions (sales or sign-ups)", "180", { min: 0 }), numF("revenue", "Revenue from the ads (optional)", "90000", { min: 0 })],
    compute: (v) => {
      const [s, i, c, k, r] = [num(v.spend), num(v.imp), num(v.clicks), num(v.conv), num(v.revenue) || 0];
      if (!pos(s, i)) return null;
      const stats: CalcStat[] = [money("CPM (per 1,000 views)", (s / i) * 1000, true), pct("CTR (click rate)", c ? (c / i) * 100 : 0, true)];
      if (c > 0) stats.push(money("CPC (per click)", s / c), pct("Conversion rate", (k / c) * 100));
      if (k > 0) stats.push(money("CPA (per conversion)", s / k, true));
      if (r > 0) stats.push({ label: "ROAS", value: `${(r / s).toFixed(2)}×`, big: true, tone: r >= s ? "good" : "bad" }, money(r >= s ? "Profit before other costs" : "Loss before other costs", Math.abs(r - s)));
      return { stats };
    },
  },
  "business.runway": {
    money: true,
    fields: [numF("cash", "Cash in the bank", "3000000", { min: 0 }), numF("burn", "Monthly spending", "450000", { min: 0 }), numF("revenue", "Monthly revenue", "150000", { min: 0 }), numF("growth", "Revenue growth per month", "5", { suffix: "%", min: 0, max: 100 })],
    compute: (v) => {
      const [cash, burn, rev, g] = [num(v.cash), num(v.burn), num(v.revenue) || 0, (num(v.growth) || 0) / 100];
      if (!pos(cash, burn)) return null;
      let bal = cash, m = 0, r = rev;
      const rows: [number, number, number][] = [];
      while (bal > 0 && m < 120) { m++; bal -= burn - r; if (m <= 24) rows.push([m, r, Math.max(0, bal)]); if (r >= burn) break; r *= 1 + g; }
      const profitable = r >= burn && bal > 0;
      return {
        stats: [{ label: profitable ? "Break-even reached in" : "Runway", value: m >= 120 ? "10+ years" : `${m} months`, big: true, tone: profitable || m >= 18 ? "good" : m >= 9 ? "warn" : "bad" }, money("Net burn now", Math.max(0, burn - rev)), { label: "Simple runway (no growth)", value: burn > rev ? `${(cash / (burn - rev)).toFixed(1)} months` : "Already profitable" }],
        table: { caption: "Month by month", head: ["Month", "Revenue", "Cash left"], rows, fmt: ["int", "money", "money"] },
        note: "Start raising money with at least 6–9 months of runway left.",
      };
    },
  },
  "business.nps": {
    fields: [numF("pro", "Promoters (scores 9–10)", "120", { min: 0 }), numF("pas", "Passives (7–8)", "50", { min: 0 }), numF("det", "Detractors (0–6)", "30", { min: 0 })],
    compute: (v) => {
      const [p, a, d] = [num(v.pro) || 0, num(v.pas) || 0, num(v.det) || 0];
      const t = p + a + d;
      if (!(t > 0)) return null;
      const nps = ((p - d) / t) * 100;
      return { stats: [{ label: "Net Promoter Score", value: Math.round(nps), big: true, tone: nps >= 50 ? "good" : nps >= 0 ? "warn" : "bad" }, pct("Promoters", (p / t) * 100), pct("Passives", (a / t) * 100), pct("Detractors", (d / t) * 100), { label: "Responses", value: t, fmt: "int" }], split: [{ label: "Promoters", value: p }, { label: "Passives", value: a }, { label: "Detractors", value: d }], note: "NPS runs from −100 to +100. Above 0 is good, above 50 is excellent." };
    },
  },
  "business.churn": {
    fields: [numF("start", "Customers at the start of the period", "2000", { min: 1 }), numF("lost", "Customers lost during the period", "90", { min: 0 }), numF("new", "New customers during the period", "160", { min: 0 }), numF("arpu", "Revenue per customer per period (optional)", "500", { min: 0 })],
    compute: (v) => {
      const [s, l, n, arpu] = [num(v.start), num(v.lost) || 0, num(v.new) || 0, num(v.arpu) || 0];
      if (!pos(s) || l > s) return null;
      const churn = l / s;
      const stats: CalcStat[] = [pct("Churn rate", churn * 100, true, churn < 0.03 ? "good" : churn < 0.07 ? "warn" : "bad"), pct("Retention rate", (1 - churn) * 100), { label: "Customers at the end", value: s - l + n, fmt: "int" }, pct("Net growth", ((n - l) / s) * 100), { label: "Average customer lifetime", value: churn ? `${(1 / churn).toFixed(1)} periods` : "Never churns" }];
      if (arpu) stats.push(money("Revenue lost this period", l * arpu), money("Lifetime value per customer", churn ? arpu / churn : 0));
      return { stats };
    },
  },
  "business.eoq": {
    fields: [numF("demand", "Units sold per year", "12000", { min: 0 }), numF("order", "Cost per order (shipping, admin)", "1500", { min: 0 }), numF("hold", "Holding cost per unit per year", "20", { min: 0 }), numF("lead", "Supplier lead time", "10", { suffix: "days", min: 0 }), numF("safety", "Safety stock", "150", { suffix: "units", min: 0 })],
    compute: (v) => {
      const [D, S, H, L, ss] = [num(v.demand), num(v.order), num(v.hold), num(v.lead) || 0, num(v.safety) || 0];
      if (!pos(D, S, H)) return null;
      const eoq = Math.sqrt((2 * D * S) / H);
      const daily = D / 365;
      return { stats: [{ label: "Economic order quantity", value: Math.round(eoq), unit: "units", big: true }, { label: "Reorder point", value: Math.round(daily * L + ss), unit: "units", big: true }, { label: "Orders per year", value: (D / eoq).toFixed(1) }, { label: "Days between orders", value: Math.round(365 / (D / eoq)) }, money("Yearly ordering + holding cost", (D / eoq) * S + (eoq / 2) * H)], note: "Reorder when stock falls to the reorder point: daily sales × lead time + safety stock." };
    },
  },
  "business.meeting-cost": {
    money: true,
    fields: [numF("people", "People in the meeting", "8", { min: 1 }), numF("salary", "Average yearly salary", "1200000", { min: 0 }), numF("minutes", "Length", "60", { suffix: "minutes", min: 1 }), numF("perWeek", "Times per week", "1", { min: 0 }), numF("overhead", "Overhead on salary (benefits, office)", "30", { suffix: "%", min: 0 })],
    compute: (v) => {
      const [p, s, m, w, o] = [num(v.people), num(v.salary), num(v.minutes), num(v.perWeek) || 0, (num(v.overhead) || 0) / 100];
      if (!pos(p, s, m)) return null;
      const hourly = (s * (1 + o)) / (52 * 40);
      const once = hourly * p * (m / 60);
      return { stats: [money("This meeting costs", once, true), money("Per minute", once / m), money("Per year (if recurring)", once * w * 48, true), { label: "Person-hours per year", value: Math.round(p * (m / 60) * w * 48), fmt: "int" }], note: "Assumes 40-hour weeks and 48 working weeks. A shorter meeting or fewer people adds up fast." };
    },
  },
};
