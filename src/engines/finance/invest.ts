/** Savings and investment maths. Rates are yearly percentages; amounts are plain numbers. */

export interface YearRow {
  year: number;
  invested: number;
  value: number;
}

export interface Growth {
  invested: number;
  value: number;
  returns: number;
  rows: YearRow[];
}

/**
 * SIP: a fixed amount invested at the start of every month, growing at ratePa compounded monthly
 * (the convention mutual-fund calculators use). stepUpPct raises the instalment once a year.
 */
export function sip(o: { monthly: number; ratePa: number; years: number; stepUpPct?: number }): Growth {
  const i = o.ratePa / 12 / 100;
  const months = Math.round(o.years * 12);
  let value = 0;
  let invested = 0;
  let amount = o.monthly;
  const rows: YearRow[] = [];
  for (let m = 1; m <= months; m++) {
    if (m > 1 && (m - 1) % 12 === 0 && o.stepUpPct) amount *= 1 + o.stepUpPct / 100;
    value = (value + amount) * (1 + i);
    invested += amount;
    if (m % 12 === 0 || m === months) rows.push({ year: Math.ceil(m / 12), invested, value });
  }
  return { invested, value, returns: value - invested, rows };
}

/** Compound interest on a lump sum: A = P(1 + r/n)^(n·t). */
export function compound(o: { principal: number; ratePa: number; years: number; perYear: number }): Growth {
  const at = (t: number) => o.principal * (1 + o.ratePa / 100 / o.perYear) ** (o.perYear * t);
  const rows: YearRow[] = [];
  for (let y = 1; y < o.years; y++) rows.push({ year: y, invested: o.principal, value: at(y) });
  const value = at(o.years);
  rows.push({ year: Math.ceil(o.years), invested: o.principal, value });
  return { invested: o.principal, value, returns: value - o.principal, rows };
}

export function simpleInterest(o: { principal: number; ratePa: number; years: number }) {
  const interest = (o.principal * o.ratePa * o.years) / 100;
  return { interest, amount: o.principal + interest };
}

/**
 * Recurring deposit as Indian banks calculate it: each monthly instalment compounds quarterly
 * for the months it stays deposited. M = Σ P(1 + r/400)^(m/3), m = 1..n.
 */
export function rd(o: { monthly: number; ratePa: number; months: number }): Growth {
  let value = 0;
  const rows: YearRow[] = [];
  const total = (k: number) => {
    let v = 0;
    for (let m = 1; m <= k; m++) v += o.monthly * (1 + o.ratePa / 400) ** (m / 3);
    return v;
  };
  value = total(o.months);
  for (let y = 1; y * 12 < o.months; y++) rows.push({ year: y, invested: o.monthly * y * 12, value: total(y * 12) });
  rows.push({ year: Math.ceil(o.months / 12), invested: o.monthly * o.months, value });
  const invested = o.monthly * o.months;
  return { invested, value, returns: value - invested, rows };
}

/** PPF: one deposit at the start of each year, interest compounded yearly. */
export function ppf(o: { yearly: number; ratePa: number; years: number }): Growth {
  let value = 0;
  const rows: YearRow[] = [];
  for (let y = 1; y <= o.years; y++) {
    value = (value + o.yearly) * (1 + o.ratePa / 100);
    rows.push({ year: y, invested: o.yearly * y, value });
  }
  const invested = o.yearly * o.years;
  return { invested, value, returns: value - invested, rows };
}

/** Compound annual growth rate, as a percentage. */
export function cagr(start: number, end: number, years: number): number {
  return ((end / start) ** (1 / years) - 1) * 100;
}

/** Future cost of something at a yearly inflation rate, and today's value of a future sum. */
export function inflation(amount: number, ratePa: number, years: number) {
  const f = (1 + ratePa / 100) ** years;
  return { futureCost: amount * f, presentValue: amount / f };
}
