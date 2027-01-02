/**
 * Household, small-business and fun calculators: debt payoff (avalanche/snowball), loan affordability, time to a
 * savings goal, pay conversion, break-even, markup, freelance rate, customer lifetime value, itemised bill split,
 * recipe scaling and pet age.
 */

// ---------- Debt payoff ----------
export interface Debt { name: string; balance: number; rate: number; min: number }
export interface DebtResult {
  months: number; totalInterest: number; totalPaid: number; order: { name: string; month: number }[];
  minimumOnly: { months: number; totalInterest: number } | null; stuck: boolean;
}

/** Parses "Card, 50000, 36, 2500" lines (name, balance, yearly rate %, minimum payment). */
export function parseDebts(text: string): { debts: Debt[]; bad: number[] } {
  const debts: Debt[] = [];
  const bad: number[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const parts = line.split(/[,\t;|]/).map((s) => s.trim());
    const nums = parts.slice(-3).map((s) => Number(s.replace(/[^\d.-]/g, "")));
    const name = parts.length > 3 ? parts.slice(0, -3).join(" ") : `Debt ${debts.length + 1}`;
    if (parts.length < 3 || nums.some((x) => !Number.isFinite(x) || x < 0) || nums[0] <= 0) { bad.push(i + 1); return; }
    debts.push({ name, balance: nums[0], rate: nums[1], min: nums[2] });
  });
  return { debts, bad };
}

function simulate(debts: Debt[], extra: number, method: "avalanche" | "snowball" | "none") {
  const bal = debts.map((d) => d.balance);
  const order: { name: string; month: number }[] = [];
  let month = 0, interest = 0, paid = 0;
  const budget = debts.reduce((s, d) => s + d.min, 0) + extra;
  while (bal.some((b) => b > 0.005) && month < 1200) {
    month++;
    bal.forEach((b, i) => { if (b > 0) { const int = (b * debts[i].rate) / 1200; bal[i] += int; interest += int; } });
    let left = method === "none" ? Infinity : budget;
    // Minimum payments first.
    bal.forEach((b, i) => {
      if (b <= 0) return;
      const pay = Math.min(b, debts[i].min, left);
      bal[i] -= pay; paid += pay; left -= pay;
    });
    if (method !== "none") {
      const targets = bal.map((b, i) => ({ b, i })).filter((x) => x.b > 0.005)
        .sort((x, y) => (method === "avalanche" ? debts[y.i].rate - debts[x.i].rate || x.b - y.b : x.b - y.b || debts[y.i].rate - debts[x.i].rate));
      for (const t of targets) {
        if (left <= 0) break;
        const pay = Math.min(bal[t.i], left);
        bal[t.i] -= pay; paid += pay; left -= pay;
      }
    }
    bal.forEach((b, i) => { if (b <= 0.005 && !order.some((o) => o.name === debts[i].name)) { bal[i] = 0; order.push({ name: debts[i].name, month }); } });
  }
  return { months: month, interest, paid, order, stuck: month >= 1200 };
}

export function debtPayoff(debts: Debt[], extra: number, method: "avalanche" | "snowball"): DebtResult {
  const r = simulate(debts, extra, method);
  const base = simulate(debts, 0, "none");
  return {
    months: r.months, totalInterest: r.interest, totalPaid: r.paid, order: r.order, stuck: r.stuck,
    minimumOnly: base.stuck ? null : { months: base.months, totalInterest: base.interest },
  };
}

// ---------- Loans and savings ----------
/** Largest loan whose EMI fits `emi` at `ratePa` % over `years`. */
export function loanFromEmi(emi: number, ratePa: number, years: number): number {
  const n = Math.round(years * 12), r = ratePa / 1200;
  return r === 0 ? emi * n : (emi * (1 - (1 + r) ** -n)) / r;
}

/** Months to reach `goal` from `start` saving `monthly` at `ratePa` % (monthly compounding); null if never. */
export function monthsToGoal(goal: number, start: number, monthly: number, ratePa: number): number | null {
  if (start >= goal) return 0;
  const r = ratePa / 1200;
  let bal = start;
  for (let m = 1; m <= 1200; m++) {
    bal = bal * (1 + r) + monthly;
    if (bal >= goal - 1e-9) return m;
  }
  return null;
}

export const doublingYears = (ratePa: number) => ({ exact: Math.log(2) / Math.log(1 + ratePa / 100), rule72: 72 / ratePa });

// ---------- Pay ----------
export type PayPeriod = "hour" | "day" | "week" | "month" | "year";
export function convertPay(amount: number, from: PayPeriod, hoursPerWeek: number, daysPerWeek: number, weeksPerYear: number) {
  const perYear: Record<PayPeriod, number> = { hour: hoursPerWeek * weeksPerYear, day: daysPerWeek * weeksPerYear, week: weeksPerYear, month: 12, year: 1 };
  const yearly = amount * perYear[from];
  return { hour: yearly / perYear.hour, day: yearly / perYear.day, week: yearly / perYear.week, month: yearly / 12, year: yearly };
}

// ---------- Business ----------
export function breakEven(fixed: number, price: number, variable: number) {
  const margin = price - variable;
  if (margin <= 0) return null;
  const units = fixed / margin;
  return { units, revenue: units * price, marginPerUnit: margin, marginPct: (margin / price) * 100 };
}

/** Price from cost and markup %, plus the equivalent margin. Or price from target margin when mode is "margin". */
export function priceFromCost(cost: number, pct: number, mode: "markup" | "margin") {
  if (mode === "margin" && pct >= 100) return null;
  const price = mode === "markup" ? cost * (1 + pct / 100) : cost / (1 - pct / 100);
  const profit = price - cost;
  return { price, profit, markup: cost ? (profit / cost) * 100 : 0, margin: price ? (profit / price) * 100 : 0 };
}

export function freelanceRate(o: { income: number; expenses: number; taxPct: number; weeksOff: number; hoursPerWeek: number; billablePct: number }) {
  const weeks = 52 - o.weeksOff;
  const billableHours = weeks * o.hoursPerWeek * (o.billablePct / 100);
  if (billableHours <= 0 || o.taxPct >= 100) return null;
  const gross = (o.income + o.expenses) / (1 - o.taxPct / 100);
  return { hourly: gross / billableHours, daily: (gross / billableHours) * Math.min(8, o.hoursPerWeek / 5), billableHours, gross };
}

export function customerLtv(o: { orderValue: number; ordersPerYear: number; marginPct: number; years: number; cac: number }) {
  const revenue = o.orderValue * o.ordersPerYear * o.years;
  const ltv = revenue * (o.marginPct / 100);
  return { revenue, ltv, ratio: o.cac > 0 ? ltv / o.cac : null, paybackMonths: o.cac > 0 && ltv > 0 ? o.cac / (ltv / (o.years * 12)) : null };
}

// ---------- Bills ----------
export interface BillItem { what: string; price: number; people: string[] }
/** Lines like "Pizza 450 Asha, Ben" or "Water 60 all": item, price, who shared it ("all" or blank = everyone). */
export function parseBill(text: string, everyone: string[]): { items: BillItem[]; bad: number[] } {
  const items: BillItem[] = [];
  const bad: number[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const m = line.match(/^(.*?)\s*[:\-–]?\s*(\d+(?:[.,]\d+)?)\s*(.*)$/);
    if (!m) { bad.push(i + 1); return; }
    const who = m[3].split(/[,&+/]|\band\b/).map((s) => s.trim()).filter(Boolean);
    const people = !who.length || who.some((w) => /^(all|everyone|shared)$/i.test(w)) ? everyone : who;
    const unknown = people.filter((p) => !everyone.some((e) => e.toLowerCase() === p.toLowerCase()));
    if (unknown.length) { bad.push(i + 1); return; }
    items.push({ what: m[1].trim() || `Item ${items.length + 1}`, price: Number(m[2].replace(",", ".")), people: people.map((p) => everyone.find((e) => e.toLowerCase() === p.toLowerCase())!) });
  });
  return { items, bad };
}
export function splitBill(items: BillItem[], everyone: string[], o: { taxPct: number; tipPct: number; serviceFlat: number }) {
  const sub = new Map(everyone.map((p) => [p, 0]));
  for (const it of items) for (const p of it.people) sub.set(p, sub.get(p)! + it.price / it.people.length);
  const subtotal = items.reduce((s, it) => s + it.price, 0);
  const extras = subtotal * ((o.taxPct + o.tipPct) / 100) + o.serviceFlat;
  return everyone.map((p) => {
    const own = sub.get(p)!;
    const share = subtotal ? own / subtotal : 1 / everyone.length;
    return { person: p, items: own, extras: extras * share, total: own + extras * share };
  });
}

// ---------- Recipe scaling ----------
const FRACTIONS: Record<string, number> = { "½": 0.5, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 0.25, "¾": 0.75, "⅕": 0.2, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875 };
const QTY = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d*[.,]?\d+(?:\s*[½⅓⅔¼¾⅕⅛⅜⅝⅞])?|[½⅓⅔¼¾⅕⅛⅜⅝⅞])(\s*[-–]\s*(\d+\/\d+|\d*[.,]?\d+))?/;
function readQty(s: string): number {
  const t = s.trim();
  if (/^\d+\s+\d+\/\d+$/.test(t)) { const [w, f] = t.split(/\s+/); const [a, b] = f.split("/").map(Number); return Number(w) + a / b; }
  if (/^\d+\/\d+$/.test(t)) { const [a, b] = t.split("/").map(Number); return a / b; }
  const frac = [...t].find((c) => FRACTIONS[c] !== undefined);
  const whole = t.replace(/[½⅓⅔¼¾⅕⅛⅜⅝⅞]/g, "").replace(",", ".").trim();
  return (whole ? Number(whole) : 0) + (frac ? FRACTIONS[frac] : 0);
}
/** Nice kitchen numbers: halves, thirds and quarters for small amounts, whole numbers for large ones. */
export function niceQty(x: number): string {
  if (x >= 20) return String(Math.round(x));
  if (x >= 5) return String(Math.round(x * 2) / 2).replace(".5", "½");
  const whole = Math.floor(x + 1e-9);
  const rest = x - whole;
  const opts: [number, string][] = [[0, ""], [0.125, "⅛"], [0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"], [1, ""]];
  const [v, sym] = opts.reduce((b, o) => (Math.abs(o[0] - rest) < Math.abs(b[0] - rest) ? o : b));
  const w = whole + (v === 1 ? 1 : 0);
  if (!w && !sym) return String(Number(x.toFixed(2)));
  return `${w || ""}${sym}`;
}
export function scaleRecipe(text: string, factor: number, exact = false) {
  let scaled = 0;
  const lines = text.split(/\r?\n/).map((line) => {
    const lead = line.match(/^\s*([-*•]\s*)?/)![0];
    const rest = line.slice(lead.length);
    const m = rest.match(QTY);
    if (!m || !m[0].trim()) return line;
    const fmt = (q: number) => (exact ? String(Number((q * factor).toFixed(2))) : niceQty(q * factor));
    const a = readQty(m[1]);
    if (!Number.isFinite(a) || a <= 0) return line;
    scaled++;
    const range = m[3] ? `–${fmt(readQty(m[3]))}` : "";
    return `${lead}${fmt(a)}${range}${rest.slice(m[0].length)}`;
  });
  return { text: lines.join("\n"), scaled };
}

// ---------- Pet age ----------
/** Dog age in human years (AVMA-style: 15 for year 1, +9 for year 2, then +4/+5/+6 by size); cat: 15, 24, then +4. */
export function petHumanYears(age: number, pet: "dog-small" | "dog-medium" | "dog-large" | "cat"): number {
  if (age <= 0) return 0;
  if (age <= 1) return 15 * age;
  if (age <= 2) return 15 + 9 * (age - 1);
  const per = pet === "cat" || pet === "dog-small" ? 4 : pet === "dog-medium" ? 5 : 6;
  return 24 + per * (age - 2);
}
