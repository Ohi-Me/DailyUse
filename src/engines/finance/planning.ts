/**
 * Personal-finance planning: withdrawals, goals, Indian savings schemes, salary tax and loans.
 * Rates are yearly percentages. Monthly maths uses rate ÷ 12, the convention Indian fund and
 * bank calculators use, so results match theirs.
 */
import { calculateEmi } from "./emi";
import { sip, type YearRow } from "./invest";

const mRate = (ratePa: number) => ratePa / 12 / 100;

/** Return on investment, and the yearly rate if a period is given. */
export function roi(invested: number, finalValue: number, years = 0) {
  const gain = finalValue - invested;
  return {
    gain,
    roiPct: (gain / invested) * 100,
    annualisedPct: years > 0 ? ((finalValue / invested) ** (1 / years) - 1) * 100 : null,
  };
}

/** Systematic withdrawal: the corpus grows monthly and a fixed amount is withdrawn at each month end. */
export function swp(o: { corpus: number; monthly: number; ratePa: number; years: number }) {
  const i = mRate(o.ratePa);
  let balance = o.corpus;
  let withdrawn = 0;
  let monthsLasted: number | null = null;
  const rows: { year: number; withdrawn: number; balance: number }[] = [];
  const months = Math.round(o.years * 12);
  for (let m = 1; m <= months; m++) {
    balance *= 1 + i;
    const take = Math.min(o.monthly, balance);
    balance -= take;
    withdrawn += take;
    if (balance <= 1e-6) {
      balance = 0;
      monthsLasted = m;
      rows.push({ year: Math.ceil(m / 12), withdrawn, balance });
      break;
    }
    if (m % 12 === 0 || m === months) rows.push({ year: Math.ceil(m / 12), withdrawn, balance });
  }
  return { finalBalance: balance, withdrawn, monthsLasted, rows };
}

/** Monthly SIP (invested at each month start) needed to reach a goal. */
export function goalSip(goal: number, ratePa: number, years: number): number {
  const i = mRate(ratePa);
  const n = Math.round(years * 12);
  if (i === 0) return goal / n;
  return (goal * i) / (((1 + i) ** n - 1) * (1 + i));
}

/**
 * EPF: 12% of basic + DA from the employee; the employer's 12% minus the pension (EPS) share,
 * which is 8.33% of wages capped at ₹15,000 a month. Interest is worked out monthly on the
 * running balance and credited once a year, as EPFO does.
 */
export function epf(o: { basic: number; age: number; retireAge: number; ratePa: number; hikePct: number; balance?: number }) {
  const opening = o.balance ?? 0;
  let balance = opening;
  let basic = o.basic;
  let employeeTotal = 0;
  let employerTotal = 0;
  const rows: YearRow[] = [];
  for (let y = 1; y <= o.retireAge - o.age; y++) {
    let interest = 0;
    for (let m = 0; m < 12; m++) {
      const employee = basic * 0.12;
      const employer = basic * 0.12 - Math.min(basic, 15000) * 0.0833;
      balance += employee + employer;
      employeeTotal += employee;
      employerTotal += employer;
      interest += balance * mRate(o.ratePa);
    }
    balance += interest;
    rows.push({ year: y, invested: opening + employeeTotal + employerTotal, value: balance });
    basic *= 1 + o.hikePct / 100;
  }
  return { balance, employeeTotal, employerTotal, interest: balance - opening - employeeTotal - employerTotal, rows };
}

/** NPS: monthly contributions till retirement, then part of the corpus buys an annuity. */
export function nps(o: { monthly: number; ratePa: number; age: number; retireAge: number; annuityPct: number; annuityRatePa: number }) {
  const g = sip({ monthly: o.monthly, ratePa: o.ratePa, years: o.retireAge - o.age });
  const annuity = (g.value * o.annuityPct) / 100;
  return { ...g, lumpSum: g.value - annuity, annuity, pension: (annuity * o.annuityRatePa) / 100 / 12 };
}

/** Sukanya Samriddhi: deposits at the start of each of the first 15 years; matures 21 years after opening. */
export function ssy(o: { yearly: number; ratePa: number }) {
  let value = 0;
  const rows: YearRow[] = [];
  for (let y = 1; y <= 21; y++) {
    if (y <= 15) value += o.yearly;
    value *= 1 + o.ratePa / 100;
    rows.push({ year: y, invested: o.yearly * Math.min(y, 15), value });
  }
  const invested = o.yearly * 15;
  return { invested, value, returns: value - invested, rows };
}

/** NSC: compounded yearly for 5 years, paid at maturity. Each year's interest counts as reinvested. */
export function nsc(principal: number, ratePa: number, years = 5) {
  const rows = Array.from({ length: years }, (_, k) => {
    const start = principal * (1 + ratePa / 100) ** k;
    return { year: k + 1, interest: (start * ratePa) / 100, value: start * (1 + ratePa / 100) };
  });
  const value = rows[rows.length - 1].value;
  return { value, interest: value - principal, rows };
}

/** HRA exemption (section 10(13A)): the least of three amounts. All inputs are yearly. */
export function hraExemption(o: { basic: number; hra: number; rent: number; metro: boolean }) {
  const parts = {
    actual: o.hra,
    rentMinus10: Math.max(0, o.rent - 0.1 * o.basic),
    pctOfBasic: (o.metro ? 0.5 : 0.4) * o.basic,
  };
  const exempt = Math.max(0, Math.min(parts.actual, parts.rentMinus10, parts.pctOfBasic));
  return { ...parts, exempt, taxable: o.hra - exempt };
}

/**
 * Gratuity. Covered by the Payment of Gratuity Act: 15/26 × last salary × years, where a final
 * part-year over 6 months counts as a full year. Not covered: 15/30 × salary × completed years.
 */
export function gratuity(o: { salary: number; years: number; months: number; covered: boolean }) {
  const years = o.covered ? o.years + (o.months > 6 ? 1 : 0) : o.years;
  const amount = (o.salary * 15 * years) / (o.covered ? 26 : 30);
  return { countedYears: years, amount, eligible: o.years >= 5 };
}

export type Regime = "new" | "old";

type Slab = [upTo: number, ratePct: number];
const NEW_SLABS: Slab[] = [[400_000, 0], [800_000, 5], [1_200_000, 10], [1_600_000, 15], [2_000_000, 20], [2_400_000, 25], [Infinity, 30]];
const OLD_SLABS: Slab[] = [[250_000, 0], [500_000, 5], [1_000_000, 20], [Infinity, 30]];

export const STANDARD_DEDUCTION: Record<Regime, number> = { new: 75_000, old: 50_000 };

function slabTax(income: number, slabs: Slab[]): number {
  let tax = 0;
  let prev = 0;
  for (const [upTo, rate] of slabs) {
    if (income <= prev) break;
    tax += ((Math.min(income, upTo) - prev) * rate) / 100;
    prev = upTo;
  }
  return tax;
}

/**
 * Indian income tax for a resident under 60, FY 2025-26 slabs, with the section 87A rebate
 * (and marginal relief in the new regime) and 4% cess. Surcharge (income over ₹50 lakh) is not included.
 */
export function incomeTax(taxable: number, regime: Regime) {
  const t = Math.max(0, taxable);
  let tax = slabTax(t, regime === "new" ? NEW_SLABS : OLD_SLABS);
  if (regime === "new") tax = t <= 1_200_000 ? 0 : Math.min(tax, t - 1_200_000);
  else if (t <= 500_000) tax = 0;
  const cess = tax * 0.04;
  return { tax, cess, total: tax + cess };
}

/** CTC → take-home pay. PF on the full basic, on the ₹15,000-a-month cap, or none. */
export function inHandSalary(o: {
  ctc: number;
  basicPct: number;
  pf: "full" | "capped" | "none";
  gratuityInCtc: boolean;
  professionalTax: number;
  regime: Regime;
  deductions: number;
}) {
  const basic = (o.ctc * o.basicPct) / 100;
  const pfYear = o.pf === "none" ? 0 : 0.12 * (o.pf === "capped" ? Math.min(basic, 180_000) : basic);
  const gratuityPart = o.gratuityInCtc ? basic * 0.0481 : 0;
  const gross = o.ctc - pfYear - gratuityPart;
  const deductions = STANDARD_DEDUCTION[o.regime] + (o.regime === "old" ? o.deductions + o.professionalTax : 0);
  const taxable = Math.max(0, gross - deductions);
  const tax = incomeTax(taxable, o.regime).total;
  const inHand = gross - pfYear - o.professionalTax - tax;
  return { basic, pf: pfYear, gratuity: gratuityPart, gross, taxable, tax, inHand, monthly: inHand / 12 };
}

/**
 * Retirement corpus for expenses that keep rising with inflation, paid at the start of each
 * retirement year, plus the monthly SIP needed after counting what is already saved.
 */
export function retirement(o: {
  age: number; retireAge: number; lifeExpectancy: number; monthlyExpense: number;
  inflationPct: number; preReturnPct: number; postReturnPct: number; savings: number;
}) {
  const yearsToGo = o.retireAge - o.age;
  const yearsIn = o.lifeExpectancy - o.retireAge;
  const firstYearExpense = o.monthlyExpense * 12 * (1 + o.inflationPct / 100) ** yearsToGo;
  const g = (1 + o.postReturnPct / 100) / (1 + o.inflationPct / 100) - 1;
  const corpus = Math.abs(g) < 1e-12 ? firstYearExpense * yearsIn : (firstYearExpense * (1 - (1 + g) ** -yearsIn) * (1 + g)) / g;
  const savingsLater = o.savings * (1 + o.preReturnPct / 100) ** yearsToGo;
  const gap = Math.max(0, corpus - savingsLater);
  return { corpus, firstYearExpense, savingsLater, gap, monthlySip: gap > 0 ? goalSip(gap, o.preReturnPct, yearsToGo) : 0 };
}

/** FIRE number (expenses ÷ withdrawal rate) and the months until savings reach it, the target rising with inflation. */
export function fire(o: { yearlyExpense: number; withdrawalPct: number; savings: number; monthly: number; returnPct: number; inflationPct: number }) {
  const target = o.yearlyExpense / (o.withdrawalPct / 100);
  let balance = o.savings;
  let goal = target;
  for (let m = 0; m <= 1200; m++) {
    if (balance >= goal) return { target, months: m as number | null, targetThen: goal };
    balance = (balance + o.monthly) * (1 + mRate(o.returnPct));
    goal *= (1 + o.inflationPct / 100) ** (1 / 12);
  }
  return { target, months: null, targetThen: goal };
}

export interface Holding {
  qty: number;
  price: number;
}

/** Lines like "10 @ 2450", "10 2450" or "10 x 2450". */
export function parseHoldings(text: string): { rows: Holding[]; bad: string[] } {
  const rows: Holding[] = [];
  const bad: string[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const nums = line.replace(/[₹$,]/g, "").split(/[\s@x×*]+/i).filter(Boolean).map(Number);
    if (nums.length === 2 && nums.every((n) => Number.isFinite(n) && n > 0)) rows.push({ qty: nums[0], price: nums[1] });
    else bad.push(line);
  }
  return { rows, bad };
}

/** Average buy price, and the shares to buy at a price to bring the average to a target. */
export function averagePrice(rows: Holding[], buyPrice?: number, target?: number) {
  const qty = rows.reduce((s, r) => s + r.qty, 0);
  const cost = rows.reduce((s, r) => s + r.qty * r.price, 0);
  const avg = cost / qty;
  let needed: number | null = null;
  if (buyPrice && target && (target - buyPrice) * (avg - target) > 0) needed = Math.ceil((qty * (avg - target)) / (target - buyPrice) - 1e-9);
  return { qty, cost, avg, needed };
}

/** A part-prepayment after `afterMonth` EMIs, either keeping the EMI (shorter loan) or the tenure (lower EMI). */
export function prepayment(o: { principal: number; ratePa: number; months: number; amount: number; afterMonth: number; mode: "tenure" | "emi" }) {
  const base = calculateEmi({ principal: o.principal, annualRate: o.ratePa, months: o.months });
  const r = mRate(o.ratePa);
  let balance = o.principal;
  let interest = 0;
  for (let m = 1; m <= o.afterMonth; m++) {
    const int = balance * r;
    interest += int;
    balance -= base.emi - int;
  }
  balance = Math.max(0, balance - o.amount);
  let emi = base.emi;
  let months = o.afterMonth;
  if (balance > 0 && o.mode === "emi") {
    const left = o.months - o.afterMonth;
    emi = r === 0 ? balance / left : (balance * r * (1 + r) ** left) / ((1 + r) ** left - 1);
  }
  while (balance > 1e-6 && months < 1200) {
    const int = balance * r;
    interest += int;
    balance -= Math.min(emi - int, balance);
    months++;
  }
  return { baseEmi: base.emi, baseInterest: base.totalInterest, newEmi: emi, newInterest: interest, saved: base.totalInterest - interest, months, monthsSaved: o.months - months };
}

/** A flat-rate loan and the reducing-balance rate with the same EMI (found by bisection). */
export function flatVsReducing(principal: number, flatPa: number, months: number) {
  const interest = (principal * flatPa * months) / 1200;
  const emi = (principal + interest) / months;
  const emiAt = (r: number) => (r === 0 ? principal / months : (principal * r * (1 + r) ** months) / ((1 + r) ** months - 1));
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    if (emiAt(mid) < emi) lo = mid;
    else hi = mid;
  }
  return { emi, interest, total: principal + interest, reducingPa: lo * 1200 };
}

/**
 * Paying only the minimum due on a card: interest (plus 18% GST on it, in India) is added each
 * month, then the larger of the minimum % and the minimum amount is paid. Stops after 50 years.
 */
export function cardPayoff(o: { balance: number; monthlyRatePct: number; minPct: number; minAmount: number; fixed?: number; gst: boolean }) {
  let balance = o.balance;
  let interest = 0;
  let paid = 0;
  for (let m = 1; m <= 600; m++) {
    const charge = balance * (o.monthlyRatePct / 100) * (o.gst ? 1.18 : 1);
    balance += charge;
    interest += charge;
    const pay = Math.min(balance, o.fixed && o.fixed > 0 ? o.fixed : Math.max((balance * o.minPct) / 100, o.minAmount));
    if (pay <= charge && balance > pay) return { months: null as number | null, interest, paid };
    balance -= pay;
    paid += pay;
    if (balance <= 0.005) return { months: m as number | null, interest, paid };
  }
  return { months: null as number | null, interest, paid };
}
