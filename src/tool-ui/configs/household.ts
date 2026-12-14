/** Batch L calculators: debts, loans, savings, pay, subscriptions, net worth, business pricing, bills, recipes, pets.
 * Merged by ./calculators.ts. */
import {
  breakEven, convertPay, customerLtv, debtPayoff, doublingYears, freelanceRate, loanFromEmi, monthsToGoal, parseBill, parseDebts,
  petHumanYears, priceFromCost, scaleRecipe, splitBill, type PayPeriod,
} from "@/engines/finance/household";
import { num, type FieldDef } from "../parts/fields";
import type { CalcConfig, CalcStat } from "../templates/calc-types";

const ok = (...xs: number[]) => xs.every((x) => Number.isFinite(x));
const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);
const money = (label: string, value: number, big = false): CalcStat => ({ label, value, fmt: "money", big });
const text = (label: string, value: string, big = false): CalcStat => ({ label, value, big });
type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, ...extra });
const toggle = (id: string, label: string, def = "false"): FieldDef => ({ id, label, kind: "toggle", default: def });
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const area = (id: string, label: string, def: string, hint?: string, rows = 5): FieldDef => ({ id, label, kind: "textarea", default: def, rows, width: "full", hint });
const ym = (m: number) => (m < 12 ? `${m} month${m === 1 ? "" : "s"}` : `${Math.floor(m / 12)} yr ${m % 12} mo`);
const r1 = (x: number) => Number(x.toFixed(1));

const CYCLES: Record<string, number> = { week: 52 / 12, weekly: 52 / 12, month: 1, monthly: 1, mo: 1, quarter: 1 / 3, quarterly: 1 / 3, "6 months": 1 / 6, half: 1 / 6, year: 1 / 12, yearly: 1 / 12, annual: 1 / 12, yr: 1 / 12 };

export const CALC_CONFIGS_HOUSEHOLD: Record<string, CalcConfig> = {
  "finance.debt-payoff": {
    money: true,
    fields: [
      area("debts", "Your debts: name, balance, interest % a year, minimum monthly payment", "Credit card, 80000, 36, 4000\nPersonal loan, 150000, 14, 5200\nPhone EMI, 24000, 0, 2000", "One debt per line."),
      numF("extra", "Extra you can pay each month", "5000", { min: 0 }),
      seg("method", "Method", [["avalanche", "Avalanche (highest interest first)"], ["snowball", "Snowball (smallest balance first)"]]),
    ],
    compute: (v) => {
      const { debts, bad } = parseDebts(v.debts ?? "");
      const extra = num(v.extra) || 0;
      if (!debts.length) return bad.length ? { error: `Couldn't read line ${bad.join(", ")}. Use: name, balance, rate, minimum.` } : null;
      const r = debtPayoff(debts, extra, v.method as "avalanche" | "snowball");
      if (r.stuck) return { error: "With these payments the debts never get paid off; the minimums don't cover the interest. Raise the payments." };
      const stats: CalcStat[] = [text("Debt-free in", ym(r.months), true), money("Total interest", r.totalInterest, true), money("Total paid", r.totalPaid)];
      if (r.minimumOnly) stats.push({ label: "Interest saved vs minimums only", value: r.minimumOnly.totalInterest - r.totalInterest, fmt: "money", tone: "good" }, text("Time saved", ym(Math.max(0, r.minimumOnly.months - r.months))));
      return {
        stats, table: { caption: "Payoff order", head: ["Debt", "Paid off after"], rows: r.order.map((o) => [o.name, ym(o.month)]) },
        note: `${bad.length ? `Skipped line ${bad.join(", ")} (couldn't read it). ` : ""}Avalanche saves the most interest; snowball clears small debts sooner for motivation. Interest is charged monthly.`,
      };
    },
  },
  "finance.loan-affordability": {
    money: true,
    fields: [numF("income", "Monthly take-home income", "100000", { min: 0 }), numF("emis", "Existing EMIs per month", "8000", { min: 0 }), numF("foir", "Share of income for all EMIs", "50", { suffix: "%", min: 1, max: 90, hint: "Banks usually allow 40–60%." }), numF("rate", "Interest rate", "8.5", { suffix: "% a year", min: 0 }), numF("years", "Loan term", "20", { suffix: "years", min: 1, max: 40 }), numF("down", "Your down payment (optional)", "1500000", { min: 0 })],
    compute: (v) => {
      const [inc, emis, f, r, y, d] = [num(v.income), num(v.emis) || 0, num(v.foir), num(v.rate), num(v.years), num(v.down) || 0];
      if (!pos(inc, f, y) || !ok(r) || r < 0) return null;
      const emi = (inc * f) / 100 - emis;
      if (emi <= 0) return { error: "Your existing EMIs already use up this share of income." };
      const loan = loanFromEmi(emi, r, y);
      return { stats: [money("Loan you can afford", loan, true), money("Affordable EMI", emi, true), money("Property budget with down payment", loan + d), money("Total interest over the term", emi * y * 12 - loan)], note: "Lenders also check credit score, age and job stability; this is an estimate." };
    },
  },
  "finance.savings-goal": {
    money: true,
    fields: [numF("goal", "Savings goal", "500000", { min: 0 }), numF("start", "Saved so far", "50000", { min: 0 }), numF("monthly", "Saving each month", "15000", { min: 0 }), numF("rate", "Interest or return", "7", { suffix: "% a year", min: 0 })],
    compute: (v) => {
      const [g, s, m, r] = [num(v.goal), num(v.start) || 0, num(v.monthly) || 0, num(v.rate) || 0];
      if (!pos(g)) return null;
      const months = monthsToGoal(g, s, m, r);
      if (months === null) return { error: "At this rate the goal is more than 100 years away. Save more each month." };
      const deposited = s + m * months;
      const reached = new Date();
      reached.setMonth(reached.getMonth() + months);
      return { stats: [text("Time to reach the goal", months ? ym(months) : "Already there!", true), text("Around", reached.toLocaleDateString("en-GB", { month: "long", year: "numeric" })), money("You put in", deposited), money("Interest earned", Math.max(0, g - deposited))], split: [{ label: "Deposits", value: Math.min(g, deposited) }, { label: "Interest", value: Math.max(0, g - deposited) }] };
    },
  },
  "finance.subscription-cost": {
    money: true,
    fields: [area("subs", "Subscriptions: name, price, how often (week, month, quarter, year)", "Netflix, 649, month\nSpotify, 119, month\nAmazon Prime, 1499, year\nGym, 4500, quarter\niCloud 200 GB, 219, month\nNews app, 99, week")],
    compute: (v) => {
      const rows: [string, number, string, number][] = [];
      const bad: number[] = [];
      (v.subs ?? "").split(/\r?\n/).forEach((line, i) => {
        if (!line.trim()) return;
        const p = line.split(/[,\t;|]/).map((s) => s.trim());
        const cyc = (p[2] ?? "month").toLowerCase().replace(/^per\s+|^every\s+/, "");
        const price = Number((p[1] ?? "").replace(/[^\d.]/g, ""));
        if (!(price > 0) || CYCLES[cyc] === undefined) { bad.push(i + 1); return; }
        rows.push([p[0] || `Item ${i + 1}`, price, cyc, price * CYCLES[cyc]]);
      });
      if (!rows.length) return bad.length ? { error: `Couldn't read line ${bad.join(", ")}.` } : null;
      const monthly = rows.reduce((s, r) => s + r[3], 0);
      rows.sort((a, b) => b[3] - a[3]);
      return {
        stats: [money("Per month", monthly, true), money("Per year", monthly * 12, true), money("Over 5 years", monthly * 60)],
        table: { caption: "Most expensive first", head: ["Subscription", "Price", "Billed", "Per month", "Per year"], rows: rows.map((r) => [r[0], r[1], r[2], r[3], r[3] * 12]), fmt: ["text", "money", "text", "money", "money"] },
        note: bad.length ? `Skipped line ${bad.join(", ")}.` : "Cancelling one ₹500/month service saves ₹6,000 a year.",
      };
    },
  },
  "finance.net-worth": {
    money: true,
    fields: [
      numF("cash", "Cash and bank", "250000", { min: 0 }), numF("invest", "Investments (MF, stocks, FD, PF)", "900000", { min: 0 }), numF("property", "Property", "0", { min: 0 }),
      numF("vehicle", "Vehicles", "400000", { min: 0 }), numF("gold", "Gold and other assets", "150000", { min: 0 }),
      numF("home", "Home loan left", "0", { min: 0 }), numF("loans", "Car and personal loans left", "220000", { min: 0 }), numF("cards", "Credit card dues", "30000", { min: 0 }),
    ],
    compute: (v) => {
      const a = ["cash", "invest", "property", "vehicle", "gold"].reduce((s, k) => s + (num(v[k]) || 0), 0);
      const l = ["home", "loans", "cards"].reduce((s, k) => s + (num(v[k]) || 0), 0);
      if (!a && !l) return null;
      const liquid = (num(v.cash) || 0) + (num(v.invest) || 0);
      return { stats: [{ label: "Net worth", value: a - l, fmt: "money", big: true, tone: a - l >= 0 ? "good" : "bad" }, money("Total assets", a), money("Total liabilities", l), { label: "Debt-to-asset ratio", value: a ? (l / a) * 100 : 0, fmt: "percent" }, money("Liquid assets", liquid)], split: [{ label: "Liabilities", value: l }, { label: "Net worth", value: Math.max(0, a - l) }] };
    },
  },
  "finance.pay-converter": {
    money: true,
    fields: [numF("amount", "Pay", "1200000", { min: 0 }), select("from", "Per", [["year", "Year"], ["month", "Month"], ["week", "Week"], ["day", "Day"], ["hour", "Hour"]]), numF("hours", "Hours a week", "40", { min: 1, max: 100 }), numF("days", "Days a week", "5", { min: 1, max: 7 }), numF("weeks", "Paid weeks a year", "52", { min: 1, max: 52 })],
    compute: (v) => {
      const [a, h, d, w] = [num(v.amount), num(v.hours), num(v.days), num(v.weeks)];
      if (!pos(a, h, d, w)) return null;
      const p = convertPay(a, v.from as PayPeriod, h, d, w);
      return { stats: [money("Per hour", p.hour, true), money("Per day", p.day), money("Per week", p.week), money("Per month", p.month, true), money("Per year", p.year)], note: "Before tax. Unpaid leave: lower the paid weeks." };
    },
  },
  "finance.rule-of-72": {
    fields: [numF("rate", "Yearly return or interest", "12", { suffix: "%", min: 0.01 }), numF("amount", "Starting amount (optional)", "100000", { min: 0 })],
    compute: (v) => {
      const [r, a] = [num(v.rate), num(v.amount) || 0];
      if (!pos(r)) return null;
      const d = doublingYears(r);
      const stats: CalcStat[] = [{ label: "Years to double (exact)", value: r1(d.exact), unit: "years", big: true }, { label: "Rule of 72 estimate", value: r1(d.rule72), unit: "years" }, { label: "Years to triple", value: r1(Math.log(3) / Math.log(1 + r / 100)), unit: "years" }];
      if (a) stats.push(money("Doubled amount", a * 2), money("After 10 years", a * (1 + r / 100) ** 10));
      return { stats, note: "The rule of 72 is a quick mental estimate (72 ÷ rate); it is most accurate between 6% and 10%. Use it backwards for inflation: at 6% prices double in about 12 years." };
    },
  },
  "business.break-even": {
    money: true,
    fields: [numF("fixed", "Fixed costs per month (rent, salaries)", "150000", { min: 0 }), numF("price", "Selling price per unit", "500", { min: 0 }), numF("variable", "Variable cost per unit", "300", { min: 0 }), numF("expected", "Units you expect to sell (optional)", "900", { min: 0 })],
    compute: (v) => {
      const [f, p, c, e] = [num(v.fixed), num(v.price), num(v.variable), num(v.expected) || 0];
      if (!pos(p) || !ok(f, c) || f < 0 || c < 0) return null;
      const b = breakEven(f, p, c);
      if (!b) return { error: "The price must be higher than the variable cost per unit, or you lose money on every sale." };
      const stats: CalcStat[] = [{ label: "Break-even units", value: Math.ceil(b.units), fmt: "int", big: true }, money("Break-even sales", b.revenue, true), money("Contribution per unit", b.marginPerUnit), { label: "Contribution margin", value: b.marginPct, fmt: "percent" }];
      if (e) stats.push({ label: e >= b.units ? "Profit at expected sales" : "Loss at expected sales", value: Math.abs(e * b.marginPerUnit - f), fmt: "money", tone: e >= b.units ? "good" : "bad" }, { label: "Margin of safety", value: ((e - b.units) / e) * 100, fmt: "percent" });
      return { stats };
    },
  },
  "business.markup": {
    money: true,
    fields: [numF("cost", "Cost price", "800", { min: 0 }), seg("mode", "I know the", [["markup", "Markup %"], ["margin", "Target margin %"]]), numF("pct", "Percentage", "25", { suffix: "%", min: 0 }), numF("gst", "GST / VAT on the price (optional)", "18", { suffix: "%", min: 0 })],
    compute: (v) => {
      const [c, p, g] = [num(v.cost), num(v.pct), num(v.gst) || 0];
      if (!pos(c) || !ok(p) || p < 0) return null;
      const r = priceFromCost(c, p, v.mode as "markup" | "margin");
      if (!r) return { error: "A margin must be below 100%." };
      return { stats: [money("Selling price", r.price, true), money("Price with tax", r.price * (1 + g / 100), true), money("Profit per unit", r.profit), { label: "Markup", value: r.markup, fmt: "percent" }, { label: "Margin", value: r.margin, fmt: "percent" }], note: "Markup is profit ÷ cost; margin is profit ÷ price. A 25% markup is only a 20% margin." };
    },
  },
  "business.freelance-rate": {
    money: true,
    fields: [numF("income", "Take-home pay you want per year", "1800000", { min: 0 }), numF("expenses", "Business costs per year (software, equipment)", "150000", { min: 0 }), numF("tax", "Tax rate", "20", { suffix: "%", min: 0, max: 90 }), numF("off", "Weeks off (holidays, sick days)", "6", { min: 0, max: 51 }), numF("hours", "Working hours per week", "40", { min: 1, max: 100 }), numF("billable", "Share of hours you can bill", "65", { suffix: "%", min: 1, max: 100, hint: "Admin, sales and learning aren't billable." })],
    compute: (v) => {
      const r = freelanceRate({ income: num(v.income), expenses: num(v.expenses) || 0, taxPct: num(v.tax) || 0, weeksOff: num(v.off) || 0, hoursPerWeek: num(v.hours), billablePct: num(v.billable) });
      if (!pos(num(v.income), num(v.hours), num(v.billable)) || !r) return null;
      return { stats: [money("Minimum hourly rate", r.hourly, true), money("Day rate (8 h)", r.hourly * 8, true), { label: "Billable hours a year", value: Math.round(r.billableHours), fmt: "int" }, money("Revenue needed per year", r.gross), money("Per month", r.gross / 12)] };
    },
  },
  "business.customer-ltv": {
    money: true,
    fields: [numF("order", "Average order value", "1200", { min: 0 }), numF("orders", "Orders per customer per year", "4", { min: 0 }), numF("margin", "Gross margin", "40", { suffix: "%", min: 0, max: 100 }), numF("years", "Years a customer stays", "3", { min: 0 }), numF("cac", "Cost to acquire a customer (optional)", "1500", { min: 0 })],
    compute: (v) => {
      const [o, n, m, y, c] = [num(v.order), num(v.orders), num(v.margin), num(v.years), num(v.cac) || 0];
      if (!pos(o, n, m, y)) return null;
      const r = customerLtv({ orderValue: o, ordersPerYear: n, marginPct: m, years: y, cac: c });
      const stats: CalcStat[] = [money("Customer lifetime value (profit)", r.ltv, true), money("Lifetime revenue", r.revenue)];
      if (r.ratio !== null) stats.push({ label: "LTV : CAC", value: `${r.ratio.toFixed(1)} : 1`, big: true, tone: r.ratio >= 3 ? "good" : r.ratio >= 1 ? "warn" : "bad" }, { label: "Months to earn back the CAC", value: r1(r.paybackMonths ?? 0), unit: "months" });
      return { stats, note: "A healthy LTV:CAC is about 3:1 or better." };
    },
  },
  "calculators.bill-splitter": {
    money: true,
    fields: [
      { id: "people", label: "People (comma separated)", kind: "text", default: "Asha, Ben, Chen", width: "full" },
      area("items", "Items: name, price, who had it (blank or ‘all’ = shared)", "Pizza 650 Asha, Ben\nPasta 420 Chen\nGarlic bread 180 all\nMocktail 220 Ben\nWater 90", "One item per line, e.g. “Pizza 650 Asha, Ben”."),
      numF("tax", "Tax", "5", { suffix: "%", min: 0 }), numF("tip", "Tip / service charge", "10", { suffix: "%", min: 0 }), numF("flat", "Other fixed charges (delivery, packing)", "0", { min: 0 }),
    ],
    compute: (v) => {
      const everyone = (v.people ?? "").split(",").map((s) => s.trim()).filter(Boolean);
      if (everyone.length < 1) return null;
      const { items, bad } = parseBill(v.items ?? "", everyone);
      if (!items.length) return bad.length ? { error: `Couldn't read line ${bad.join(", ")}. Names must match the people list.` } : null;
      const shares = splitBill(items, everyone, { taxPct: num(v.tax) || 0, tipPct: num(v.tip) || 0, serviceFlat: num(v.flat) || 0 });
      const total = shares.reduce((s, x) => s + x.total, 0);
      return {
        stats: [money("Bill total", total, true), ...shares.map((s) => money(s.person, s.total))],
        table: { caption: "Who pays what", head: ["Person", "Their items", "Tax, tip and charges", "Pays"], rows: shares.map((s) => [s.person, s.items, s.extras, s.total]), fmt: ["text", "money", "money", "money"] },
        note: `${bad.length ? `Skipped line ${bad.join(", ")} (name not in the people list?). ` : ""}Tax and tip are shared in proportion to what each person had.`,
      };
    },
  },
  "calculators.recipe-scaler": {
    fields: [
      numF("from", "Recipe serves", "4", { min: 0.1 }), numF("to", "I want to serve", "6", { min: 0.1 }),
      area("recipe", "Ingredients (one per line, amount first)", "2 cups flour\n1 1/2 tsp baking powder\n½ tsp salt\n3 eggs\n250 g butter\n1-2 tbsp honey\nA pinch of cinnamon", undefined, 8),
      toggle("exact", "Exact decimals instead of kitchen fractions"),
    ],
    compute: (v) => {
      const [f, t] = [num(v.from), num(v.to)];
      if (!pos(f, t) || !(v.recipe ?? "").trim()) return null;
      const r = scaleRecipe(v.recipe ?? "", t / f, v.exact === "true");
      return {
        stats: [{ label: "Scale factor", value: `× ${Number((t / f).toFixed(3))}`, big: true }, { label: "Lines scaled", value: r.scaled, fmt: "int" }],
        table: { caption: "Scaled ingredients", head: ["Original", "Scaled"], rows: (v.recipe ?? "").split(/\r?\n/).map((l, i) => [l, r.text.split("\n")[i]]).filter(([l]) => l.trim()) },
        note: "Baking times stay about the same for the same tin size; leavening (yeast, baking powder) may need a little less when doubling.",
      };
    },
  },
  "fun.pet-age": {
    fields: [numF("age", "Pet's age", "5", { suffix: "years", min: 0, max: 40, step: 0.5 }), select("pet", "Pet", [["dog-small", "Small dog (under 10 kg)"], ["dog-medium", "Medium dog (10–25 kg)"], ["dog-large", "Large dog (over 25 kg)"], ["cat", "Cat"]])],
    compute: (v) => {
      const a = num(v.age);
      if (!ok(a) || a < 0) return null;
      const h = petHumanYears(a, v.pet as "cat");
      const stage = h < 15 ? "Baby" : h < 25 ? "Young adult" : h < 50 ? "Adult" : h < 70 ? "Mature" : "Senior";
      return { stats: [{ label: "In human years", value: Math.round(h), unit: "years", big: true }, text("Life stage", stage)], note: "The old “× 7” rule is wrong: pets age fastest in their first two years. Based on common vet guidance; breeds vary." };
    },
  },
};
