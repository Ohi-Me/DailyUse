export interface EmiInput {
  principal: number;
  /** Annual interest rate in percent, e.g. 8.5 */
  annualRate: number;
  months: number;
}

export interface EmiYearRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  balance: number;
}

export interface EmiResult {
  emi: number;
  totalInterest: number;
  totalPayment: number;
  schedule: EmiYearRow[];
}

export function validateEmi({ principal, annualRate, months }: EmiInput): string | undefined {
  if (!(principal > 0)) return "Enter a loan amount greater than zero";
  if (!(annualRate >= 0) || annualRate > 100) return "Enter an interest rate between 0 and 100%";
  if (!Number.isInteger(months) || months < 1 || months > 600) return "Enter a tenure between 1 and 600 months";
  return undefined;
}

/** Standard reducing-balance EMI: P·r·(1+r)^n / ((1+r)^n − 1). */
export function calculateEmi(input: EmiInput): EmiResult {
  const error = validateEmi(input);
  if (error) throw new RangeError(error);
  const { principal: P, annualRate, months: n } = input;
  const r = annualRate / 12 / 100;
  const emi = r === 0 ? P / n : (P * r * (1 + r) ** n) / ((1 + r) ** n - 1);

  const schedule: EmiYearRow[] = [];
  let balance = P;
  let row: EmiYearRow = { year: 1, principalPaid: 0, interestPaid: 0, balance: P };
  for (let m = 1; m <= n; m++) {
    const interest = balance * r;
    // The last month clears any rounding remainder.
    const principalPart = m === n ? balance : emi - interest;
    balance = Math.max(0, balance - principalPart);
    row.interestPaid += interest;
    row.principalPaid += principalPart;
    if (m % 12 === 0 || m === n) {
      row.balance = balance;
      schedule.push(row);
      row = { year: row.year + 1, principalPaid: 0, interestPaid: 0, balance };
    }
  }
  const totalPayment = emi * n;
  return { emi, totalInterest: totalPayment - P, totalPayment, schedule };
}
