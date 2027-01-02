import { describe, expect, it } from "vitest";
import {
  acTonnage, inverterBackup, ohm, paint, parseSlabs, rentSplit, screenPpi, slabCharge, solarSize, tiles, transferSeconds, tripCost, unitPrices,
} from "@/engines/calc/everyday";
import {
  AREA_SHAPES, circleFrom, formatFraction, fractionOp, gcdLcm, isPrime, mixedNumber, neighbourPrimes, parseFraction, permComb,
  primeFactors, quadratic, sampleSize, simplifyRatio, triangleASA, triangleSAS, triangleSSS, twoPoints, VOLUME_SHAPES, weightedAverage, zScore,
} from "@/engines/calc/math";
import { clockSpan, dayOfYear, hoursFromHm, isLeapYear, isoWeek, isoWeekStart, isoWeeksInYear, parseClock, parseShifts } from "@/engines/date/clock";
import {
  averagePrice, cardPayoff, epf, flatVsReducing, goalSip, gratuity, hraExemption, incomeTax, inHandSalary, nsc, parseHoldings, prepayment,
  retirement, roi, ssy, swp,
} from "@/engines/finance/planning";
import { heartZones, leanBodyMass, macros, metCalories, oneRepMax, ovulation, riegel, waistHip } from "@/engines/health/fitness";
import { convertUnit, cookingConvert, UNIT_TABLES } from "@/engines/convert/units";
import { CALC_CONFIGS } from "@/tool-ui/configs/calculators";
import { CALC_CONFIGS_2 } from "@/tool-ui/configs/calculators-2";
import { initialValues } from "@/tool-ui/parts/fields";

const F = (s: string) => parseFraction(s)!;
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));

describe("maths engine", () => {
  it("does fraction arithmetic in lowest terms", () => {
    expect(formatFraction(fractionOp(F("3/4"), F("2/3"), "+"))).toBe("17/12");
    expect(mixedNumber(fractionOp(F("3/4"), F("2/3"), "+"))).toBe("1 5/12");
    expect(formatFraction(F("1 1/2"))).toBe("3/2");
    expect(formatFraction(F("0.75"))).toBe("3/4");
    expect(formatFraction(F("-1 3/8"))).toBe("-11/8");
    expect(formatFraction(fractionOp(F("1/2"), F("-1/4"), "/"))).toBe("-2");
    expect(parseFraction("1/0")).toBeNull();
    expect(() => fractionOp(F("1/2"), F("0"), "/")).toThrow();
  });

  it("finds GCD and LCM of lists, including big numbers", () => {
    expect(gcdLcm([BigInt(12), BigInt(18), BigInt(30)])).toEqual({ gcd: BigInt(6), lcm: BigInt(180) });
    expect(gcdLcm([BigInt("123456789012345678"), BigInt(987654321)]).gcd).toBe(BigInt(9));
  });

  it("factorises and tests primes", () => {
    expect(primeFactors(360)).toEqual([[2, 3], [3, 2], [5, 1]]);
    expect(primeFactors(999_999_999_989)).toEqual([[999_999_999_989, 1]]);
    expect(isPrime(97)).toBe(true);
    expect(isPrime(1)).toBe(false);
    expect(isPrime(561)).toBe(false); // Carmichael number
    expect(neighbourPrimes(100)).toEqual({ below: 97, above: 101 });
  });

  it("solves quadratics", () => {
    expect(quadratic(1, -3, 2)).toMatchObject({ kind: "two", x1: 2, x2: 1 });
    expect(quadratic(1, 2, 1)).toMatchObject({ kind: "one", x: -1 });
    expect(quadratic(1, 2, 5)).toMatchObject({ kind: "complex", re: -1, im: 2 });
    expect(quadratic(0, 2, -4)).toMatchObject({ kind: "linear", x: 2 });
    // The stable form keeps the small root accurate.
    const s = quadratic(1, -1e8, 1);
    expect(s.kind === "two" && s.x2).toBeCloseTo(1e-8, 15);
  });

  it("counts permutations and combinations exactly", () => {
    expect(permComb(10, 3)).toEqual({ permutations: BigInt(720), combinations: BigInt(120) });
    expect(permComb(52, 5).combinations).toBe(BigInt(2598960));
    expect(permComb(5, 3, true)).toEqual({ permutations: BigInt(125), combinations: BigInt(35) });
  });

  it("simplifies ratios and weighted averages", () => {
    expect(simplifyRatio([1920, 1080])).toEqual([16, 9]);
    expect(simplifyRatio([1.5, 2.25])).toEqual([2, 3]);
    expect(weightedAverage([[85, 30], [72, 30], [90, 40]]).average).toBeCloseTo(83.1, 10);
  });

  it("solves triangles", () => {
    const t = triangleSSS(3, 4, 5)!;
    expect(t.area).toBeCloseTo(6, 10);
    expect(t.A).toBeCloseTo(36.8699, 4);
    expect(t.kind).toBe("Scalene, right");
    expect(triangleSSS(1, 2, 3)).toBeNull();
    expect(triangleSAS(1, 1, 60)!.a).toBeCloseTo(1, 10);
    expect(triangleASA(60, 60, 2)!.kind).toBe("Equilateral, acute");
  });

  it("measures shapes", () => {
    expect(circleFrom("area", Math.PI * 49).radius).toBeCloseTo(7, 10);
    expect(AREA_SHAPES.trapezoid.area([3, 5, 4])).toBe(16);
    expect(VOLUME_SHAPES.cylinder.volume([7, 10])).toBeCloseTo(1539.38, 2);
    expect(VOLUME_SHAPES.cone.surface([3, 4])).toBeCloseTo(Math.PI * 24, 10);
    const p = twoPoints(1, 2, 4, 6);
    expect(p.distance).toBe(5);
    expect(p.slope).toBeCloseTo(4 / 3, 12);
    expect(twoPoints(1, 0, 1, 5).slope).toBeNull();
  });

  it("gives normal percentiles and sample sizes", () => {
    expect(zScore(1.96, 0, 1).below).toBeCloseTo(0.975, 4);
    expect(zScore(70, 70, 10).below).toBeCloseTo(0.5, 6);
    expect(sampleSize("95", 5).n).toBe(385);
    expect(sampleSize("95", 5, 50, 1000).n).toBe(278);
    expect(sampleSize("99", 1).n).toBe(16588);
  });
});

describe("everyday engine", () => {
  it("compares unit prices and trip costs", () => {
    expect(unitPrices([{ price: 120, qty: 500 }, { price: 210, qty: 1000 }]).best).toBe(1);
    const t = tripCost({ km: 350, kmPerL: 14, pricePerL: 100, people: 2, roundTrip: true });
    expect(t.litres).toBe(50);
    expect(t.perPerson).toBe(2500);
  });

  it("bills electricity by slab", () => {
    const { slabs } = parseSlabs("100: 3.5\n100: 5\n200: 6.5\n*: 8");
    expect(slabs.at(-1)!.units).toBe(Infinity);
    expect(slabCharge(350, slabs).energy).toBe(350 + 500 + 150 * 6.5);
    expect(slabCharge(450, slabs).energy).toBe(350 + 500 + 1300 + 50 * 8);
    expect(parseSlabs("abc").bad).toEqual(["abc"]);
  });

  it("estimates paint, tiles, AC, solar and battery backup", () => {
    const p = paint({ length: 4, width: 3, height: 3, doors: 1, windows: 1, ceiling: false, coats: 2, coverage: 10 });
    expect(p.area).toBeCloseTo(42 - 1.89 - 1.44, 10);
    expect(p.litres).toBeCloseTo((p.area * 2) / 10, 10);
    expect(tiles({ areaSqm: 10, tileW: 60, tileH: 60, wastePct: 10, perBox: 4 })).toMatchObject({ count: 31, boxes: 8 });
    expect(acTonnage({ areaSqft: 150, heightFt: 10, people: 2, sunny: false, topFloor: false, kitchen: false })).toMatchObject({ tons: 1, pick: 1 });
    expect(acTonnage({ areaSqft: 200, heightFt: 10, people: 2, sunny: false, topFloor: false, kitchen: false }).pick).toBe(1.5);
    expect(solarSize({ monthlyKwh: 300, sunHours: 5, lossPct: 20, panelW: 540 })).toMatchObject({ kw: 2.5, panels: 5 });
    expect(inverterBackup({ ah: 150, volts: 12, batteries: 1, loadW: 300, efficiencyPct: 85, dodPct: 80 }).hours).toBeCloseTo(4.08, 10);
  });

  it("splits rent, solves Ohm's law, PPI and transfer time", () => {
    const r = rentSplit(36000, [{ name: "A", area: 140 }, { name: "B", area: 120 }, { name: "C", area: 100 }], 30);
    expect(r.reduce((s, x) => s + x.amount, 0)).toBeCloseTo(36000, 8);
    expect(r[0].amount).toBeCloseTo(3600 + (25200 * 140) / 360, 8);
    expect(ohm({ v: 230, p: 2000 })!.i).toBeCloseTo(8.6957, 4);
    expect(ohm({ i: 2, r: 6 })).toEqual({ v: 12, i: 2, r: 6, p: 24 });
    expect(screenPpi(1920, 1080, 15.6).ppi).toBeCloseTo(141.21, 2);
    expect(transferSeconds(1e9, 100e6)).toBe(80);
  });
});

describe("planning engine", () => {
  it("computes ROI, SWP and goal SIP", () => {
    expect(roi(100000, 145000, 3)).toMatchObject({ gain: 45000, roiPct: 45 });
    expect(roi(100000, 145000, 3).annualisedPct).toBeCloseTo(13.19, 2);
    const s = swp({ corpus: 1_000_000, monthly: 5000, ratePa: 12, years: 10 });
    expect(s.monthsLasted).toBeNull();
    expect(s.finalBalance).toBeGreaterThan(1_000_000);
    expect(swp({ corpus: 100_000, monthly: 10_000, ratePa: 0, years: 5 }).monthsLasted).toBe(10);
    // A goal SIP fed back into the SIP formula reaches the goal.
    const m = goalSip(1_000_000, 12, 10);
    const i = 0.01;
    expect(m * (((1 + i) ** 120 - 1) / i) * (1 + i)).toBeCloseTo(1_000_000, 4);
  });

  it("follows the EPF contribution split", () => {
    const e = epf({ basic: 15000, age: 57, retireAge: 58, ratePa: 0, hikePct: 0 });
    expect(e.employeeTotal).toBeCloseTo(15000 * 0.12 * 12, 6);
    expect(e.employerTotal).toBeCloseTo((1800 - 1249.5) * 12, 6);
    expect(epf({ basic: 30000, age: 30, retireAge: 31, ratePa: 8.25, hikePct: 0 }).interest).toBeGreaterThan(0);
  });

  it("matches Indian scheme maths", () => {
    expect(ssy({ yearly: 150000, ratePa: 8.2 }).invested).toBe(2_250_000);
    expect(nsc(100000, 7.7).value).toBeCloseTo(144903.39, 1);
    expect(hraExemption({ basic: 600000, hra: 240000, rent: 216000, metro: true })).toMatchObject({ exempt: 156000, taxable: 84000 });
    expect(gratuity({ salary: 50000, years: 7, months: 8, covered: true })).toMatchObject({ countedYears: 8, eligible: true });
    expect(gratuity({ salary: 26000, years: 10, months: 0, covered: true }).amount).toBe(150000);
  });

  it("applies FY 2025-26 income tax with the rebate and marginal relief", () => {
    expect(incomeTax(1_200_000, "new").total).toBe(0);
    expect(incomeTax(1_600_000, "new").tax).toBe(120_000);
    expect(incomeTax(1_210_000, "new").tax).toBe(10_000); // marginal relief
    expect(incomeTax(2_500_000, "new").tax).toBe(330_000);
    expect(incomeTax(500_000, "old").total).toBe(0);
    expect(incomeTax(1_000_000, "old").tax).toBe(112_500);
    expect(incomeTax(1_000_000, "old").total).toBe(117_000);
  });

  it("works out in-hand salary", () => {
    const s = inHandSalary({ ctc: 1_200_000, basicPct: 40, pf: "capped", gratuityInCtc: true, professionalTax: 2400, regime: "new", deductions: 0 });
    expect(s.pf).toBe(21600);
    expect(s.gratuity).toBeCloseTo(23088, 6);
    expect(s.inHand).toBeCloseTo(s.gross - 21600 - 2400 - s.tax, 6);
    expect(s.tax).toBe(0); // taxable is about ₹10.6 lakh, inside the rebate
  });

  it("plans retirement and averages stock buys", () => {
    const r = retirement({ age: 60, retireAge: 61, lifeExpectancy: 62, monthlyExpense: 1000, inflationPct: 0, preReturnPct: 0, postReturnPct: 0, savings: 0 });
    expect(r.corpus).toBe(12000);
    const h = parseHoldings("10 @ 2450\n5 x 2210\n8 2005");
    expect(h.rows).toHaveLength(3);
    const a = averagePrice(h.rows, 1900, 2100);
    expect(a.avg).toBeCloseTo((24500 + 11050 + 16040) / 23, 8);
    expect(a.needed).toBe(Math.ceil((23 * (a.avg - 2100)) / 200 - 1e-9));
    expect(averagePrice(h.rows, 1900, 1800).needed).toBeNull();
  });

  it("handles prepayment, flat rates and card payoff", () => {
    const p = prepayment({ principal: 3_000_000, ratePa: 8.5, months: 240, amount: 300_000, afterMonth: 24, mode: "tenure" });
    expect(p.saved).toBeGreaterThan(0);
    expect(p.monthsSaved).toBeGreaterThan(24);
    const e = prepayment({ principal: 3_000_000, ratePa: 8.5, months: 240, amount: 300_000, afterMonth: 24, mode: "emi" });
    expect(e.months).toBe(240);
    expect(e.newEmi).toBeLessThan(e.baseEmi);
    const f = flatVsReducing(500_000, 8, 36);
    expect(f.emi).toBeCloseTo(17222.22, 2);
    expect(f.reducingPa).toBeCloseTo(14.55, 1);
    expect(cardPayoff({ balance: 10000, monthlyRatePct: 3, minPct: 2, minAmount: 0, gst: true }).months).toBeNull();
    expect(cardPayoff({ balance: 10000, monthlyRatePct: 0, minPct: 10, minAmount: 1000, gst: false }).months).toBe(10);
  });
});

describe("fitness engine", () => {
  it("matches published formulas", () => {
    expect(macros(2000, 30, 40, 30)).toEqual({ protein: 150, carbs: 200, fat: 600 / 9 });
    expect(leanBodyMass("male", 72, 175).boer).toBeCloseTo(0.407 * 72 + 0.267 * 175 - 19.2, 10);
    expect(waistHip("female", 85, 100).high).toBe(true);
    expect(heartZones(30, "fox").max).toBe(190);
    expect(heartZones(30, "fox", 60).zones[1]).toMatchObject({ from: 138, to: 151 });
    expect(oneRepMax(100, 10).epley).toBeCloseTo(133.33, 2);
    expect(oneRepMax(100, 1).average).toBe(100);
    expect(metCalories(9.8, 70, 60)).toBeCloseTo(720.3, 1);
    expect(riegel(3000, 10, 10)).toBe(3000);
  });

  it("dates ovulation 14 days before the next period", () => {
    const [c] = ovulation(utc(2026, 12, 1), 28);
    expect(c.ovulation).toEqual(utc(2026, 12, 15));
    expect(c.fertileFrom).toEqual(utc(2026, 12, 10));
    expect(c.nextPeriod).toEqual(utc(2026, 12, 29));
  });
});

describe("clock engine", () => {
  it("knows leap years, ISO weeks and day of year", () => {
    expect([1900, 2000, 2024, 2026].map(isLeapYear)).toEqual([false, true, true, false]);
    expect(isoWeek(utc(2027, 1, 1))).toEqual({ year: 2026, week: 53 });
    expect(isoWeek(utc(2026, 12, 13))).toEqual({ year: 2026, week: 50 });
    expect(isoWeek(utc(2024, 12, 30))).toEqual({ year: 2025, week: 1 });
    expect(isoWeekStart(2026, 50)).toEqual(utc(2026, 12, 7));
    expect(isoWeeksInYear(2026)).toBe(53);
    expect(dayOfYear(utc(2024, 12, 31))).toBe(366);
  });

  it("parses clock times, durations and shifts", () => {
    expect(parseClock("9.30 pm")).toBe(21 * 3600 + 1800);
    expect(parseClock("12 am")).toBe(0);
    expect(parseClock("25:00")).toBeNull();
    expect(clockSpan(22 * 3600, 6 * 3600)).toBe(8 * 3600);
    expect(hoursFromHm("7:45")).toBe(7.75);
    const { shifts, bad } = parseShifts("09:00 - 17:30 30\n9am - 6pm 45\n22:00 - 06:00\nnonsense");
    expect(shifts.map((s) => s.worked / 3600)).toEqual([8, 8.25, 8]);
    expect(bad).toEqual(["nonsense"]);
  });
});

describe("wave 2 calculator configs", () => {
  it("are all merged and each shows a result for its default values", () => {
    const ids = Object.keys(CALC_CONFIGS_2);
    expect(ids).toHaveLength(67);
    for (const id of ids) {
      const c = CALC_CONFIGS[id];
      const v = initialValues(c.fields);
      // Date fields default to "today" on the client; give them a fixed date here.
      for (const f of c.fields) if (f.kind === "date" && !v[f.id]) v[f.id] = "2026-12-13";
      const r = c.compute(v);
      expect(r, `${id} shows nothing on its defaults`).not.toBeNull();
      expect(r!.error, `${id}: ${r!.error}`).toBeUndefined();
      expect(r!.stats?.length, id).toBeGreaterThan(0);
    }
  });

  it("only shows the dimension fields of the chosen shape", () => {
    const area = CALC_CONFIGS["calculators.area"];
    const v = { ...initialValues(area.fields), shape: "circle", circle0: "2" };
    expect(area.fields.filter((f) => !f.show || f.show(v)).map((f) => f.id)).toEqual(["shape", "circle0"]);
    expect(area.compute(v)!.stats![0].value).toBeCloseTo(4 * Math.PI, 10);
  });
});

describe("wave 2 unit tables", () => {
  const conv = (t: keyof typeof UNIT_TABLES, v: number, a: string, b: string) => convertUnit(UNIT_TABLES[t], v, a, b);
  it("convert with exact definitions", () => {
    expect(conv("force", 1, "kgf", "n")).toBeCloseTo(9.80665, 12);
    expect(conv("force", 1, "lbf", "ozf")).toBeCloseTo(16, 10);
    expect(conv("density", 1, "gcm3", "lbft3")).toBeCloseTo(62.42796, 4);
    expect(conv("torque", 200, "nm", "lbfft")).toBeCloseTo(147.512, 3);
    expect(conv("torque", 1, "lbfft", "lbfin")).toBeCloseTo(12, 10);
    expect(conv("acceleration", 1, "g", "fts2")).toBeCloseTo(32.174, 3);
    expect(conv("flow", 1, "cfm", "m3h")).toBeCloseTo(1.699, 3);
    expect(conv("flow", 1, "galmin", "lmin")).toBeCloseTo(3.785411784, 9);
    expect(conv("rate", 100, "mbps", "mbs")).toBe(12.5);
    expect(conv("numberScale", 1, "crore", "million")).toBe(10);
    expect(conv("numberScale", 1, "billion", "crore")).toBe(100);
    expect(conv("typography", 24, "px", "rem")).toBe(1.5);
    expect(conv("typography", 12, "pt", "px")).toBeCloseTo(16, 12);
    expect(conv("preciousMetals", 1, "ozt", "g")).toBe(31.1034768);
    expect(conv("preciousMetals", 1, "tola", "ratti")).toBeCloseTo(96, 10);
  });

  it("converts cooking measures by ingredient", () => {
    const flour = cookingConvert(1, "cup", "maida")!;
    expect(flour.grams).toBeCloseTo(125, 8);
    const sugar = cookingConvert(100, "g", "sugar")!;
    expect(sugar.all.find((u) => u.id === "cup")!.value).toBeCloseTo(0.5, 8);
    expect(cookingConvert(1, "tbsp", "water")!.grams).toBe(15);
    expect(cookingConvert(1, "cup", "nope")).toBeNull();
  });
});
