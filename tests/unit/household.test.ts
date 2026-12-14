import { describe, expect, it } from "vitest";
import {
  breakEven, convertPay, debtPayoff, doublingYears, freelanceRate, loanFromEmi, monthsToGoal, niceQty, parseBill, parseDebts, petHumanYears,
  priceFromCost, scaleRecipe, splitBill,
} from "@/engines/finance/household";

describe("household calculators", () => {
  it("parses debts and pays them off, avalanche beating snowball on interest", () => {
    const { debts, bad } = parseDebts("Card, 50000, 36, 2500\nLoan, 20000, 12, 1000\nbroken line");
    expect(debts).toHaveLength(2);
    expect(bad).toEqual([3]);
    const av = debtPayoff(debts, 3000, "avalanche");
    const sb = debtPayoff(debts, 3000, "snowball");
    expect(av.order[0].name).toBe("Card");
    expect(sb.order[0].name).toBe("Loan");
    expect(av.totalInterest).toBeLessThan(sb.totalInterest);
    expect(av.minimumOnly!.totalInterest).toBeGreaterThan(av.totalInterest);
    expect(debtPayoff([{ name: "x", balance: 100000, rate: 48, min: 100 }], 0, "avalanche").stuck).toBe(true);
  });
  it("inverts the EMI formula and finds time to goal", () => {
    expect(loanFromEmi(8678.23, 8.5, 20)).toBeCloseTo(1_000_000, -1);
    expect(loanFromEmi(1000, 0, 1)).toBe(12000);
    expect(monthsToGoal(12000, 0, 1000, 0)).toBe(12);
    expect(monthsToGoal(100, 200, 0, 0)).toBe(0);
    expect(monthsToGoal(1e9, 0, 1, 0)).toBeNull();
    expect(doublingYears(8).exact).toBeCloseTo(9.006, 2);
  });
  it("converts pay and prices", () => {
    expect(convertPay(52000, "year", 40, 5, 52).hour).toBeCloseTo(25);
    expect(breakEven(1000, 50, 30)!.units).toBe(50);
    expect(breakEven(1000, 30, 30)).toBeNull();
    const m = priceFromCost(80, 20, "margin")!;
    expect(m.price).toBe(100);
    expect(m.markup).toBe(25);
    expect(freelanceRate({ income: 80, expenses: 20, taxPct: 0, weeksOff: 2, hoursPerWeek: 10, billablePct: 100 })!.hourly).toBeCloseTo(0.2);
  });
  it("splits an itemised bill with proportional extras", () => {
    const ppl = ["A", "B"];
    const { items, bad } = parseBill("Pizza 300 A\nPasta 100 b\nWater 100\nCake 50 Zed", ppl);
    expect(bad).toEqual([4]);
    const s = splitBill(items, ppl, { taxPct: 10, tipPct: 0, serviceFlat: 0 });
    expect(s[0].items).toBe(350);
    expect(s[1].items).toBe(150);
    expect(s[0].total + s[1].total).toBeCloseTo(550);
    expect(s[0].total).toBeCloseTo(385);
  });
  it("scales recipes with kitchen fractions", () => {
    expect(niceQty(0.5)).toBe("½");
    expect(niceQty(1.75)).toBe("1¾");
    expect(niceQty(2)).toBe("2");
    const r = scaleRecipe("2 cups flour\n1 1/2 tsp salt\n½ tsp sugar\n1-2 tbsp honey\nA pinch of salt", 1.5);
    expect(r.text.split("\n")).toEqual(["3 cups flour", "2¼ tsp salt", "¾ tsp sugar", "1½–3 tbsp honey", "A pinch of salt"]);
    expect(r.scaled).toBe(4);
  });
  it("converts pet ages", () => {
    expect(petHumanYears(1, "cat")).toBe(15);
    expect(petHumanYears(2, "dog-large")).toBe(24);
    expect(petHumanYears(10, "dog-large")).toBe(72);
    expect(petHumanYears(10, "cat")).toBe(56);
  });
});

import { abTest } from "@/tool-ui/configs/business";
describe("business metrics", () => {
  it("runs a two-proportion z-test", () => {
    const r = abTest(5000, 200, 5000, 245);
    expect(r.pA).toBe(0.04);
    expect(r.z).toBeCloseTo(2.17, 1);
    expect(r.pValue).toBeLessThan(0.05);
    expect(abTest(100, 10, 100, 11).pValue).toBeGreaterThan(0.5);
  });
});
