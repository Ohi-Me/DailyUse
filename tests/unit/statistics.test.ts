import { describe, expect, it } from "vitest";
import {
  bavarian, binomialPmf, chiSquareCdf, chiSquareGoodness, chiSquareIndependence, correlation, discreteProb, fCdf, fiveNumber,
  normalCdf, normalInv, oneSampleT, oneWayAnova, pairedT, parseGradeLines, percentileRank, poissonPmf, regression, tCdf, tInv,
  twoSampleT, ukClass, US_GRADE, INDIA_GRADE,
} from "@/engines/calc/statistics";

describe("distributions", () => {
  it("matches statistical tables", () => {
    expect(2 * (1 - tCdf(2, 10))).toBeCloseTo(0.07339, 4);
    expect(tInv(0.975, 10)).toBeCloseTo(2.2281, 3);
    expect(tInv(0.975, 1e6)).toBeCloseTo(1.96, 2);
    expect(1 - chiSquareCdf(3.841, 1)).toBeCloseTo(0.05, 3);
    expect(1 - chiSquareCdf(11.07, 5)).toBeCloseTo(0.05, 3);
    expect(1 - fCdf(4.1028, 2, 10)).toBeCloseTo(0.05, 3);
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 4);
    expect(normalInv(0.95)).toBeCloseTo(1.6449, 3);
  });
  it("binomial and Poisson", () => {
    expect(binomialPmf(10, 0.5, 5)).toBeCloseTo(0.24609375, 10);
    expect(discreteProb((k) => binomialPmf(10, 0.5, k), 2, "le", 10)).toBeCloseTo(56 / 1024, 10);
    expect(poissonPmf(3, 2)).toBeCloseTo(0.224042, 5);
    expect(discreteProb((k) => poissonPmf(3, k), 0, "ge", 200)).toBeCloseTo(1, 9);
  });
});

describe("hypothesis tests", () => {
  it("t-tests", () => {
    const one = oneSampleT([1, 2, 3, 4, 5], 2);
    expect(one.t).toBeCloseTo(Math.SQRT2, 9);
    expect(one.df).toBe(4);
    expect(one.pTwo).toBeCloseTo(0.2302, 3);
    expect(pairedT([5, 6, 7], [4, 4, 4]).t).toBeCloseTo(2 / (1 / Math.sqrt(3)), 9);
    const welch = twoSampleT([1, 2, 3, 4, 5], [2, 4, 6, 8, 10]);
    expect(welch.t).toBeCloseTo(-1.8974, 3);
    expect(welch.df).toBeCloseTo(5.8824, 3);
    expect(twoSampleT([1, 2, 3, 4, 5], [2, 4, 6, 8, 10], true).df).toBe(8);
  });
  it("chi-square", () => {
    const c = chiSquareIndependence([[10, 20], [30, 40]]);
    expect(c.chi).toBeCloseTo(0.7937, 3);
    expect(c.df).toBe(1);
    expect(c.expected[0][0]).toBe(12);
    const g = chiSquareGoodness([50, 30, 20], [1, 1, 1]);
    expect(g.chi).toBeCloseTo(14, 9);
    expect(g.df).toBe(2);
  });
  it("one-way ANOVA", () => {
    const a = oneWayAnova([[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
    expect(a.f).toBeCloseTo(27, 9);
    expect(a.ssb).toBe(54);
    expect(a.ssw).toBe(6);
    expect(a.p).toBeCloseTo(0.001, 3);
  });
});

describe("correlation, regression, quartiles", () => {
  it("Pearson, Spearman and least squares", () => {
    const c = correlation([1, 2, 3, 4, 5], [2, 4, 5, 4, 5]);
    expect(c.r).toBeCloseTo(0.7746, 4);
    expect(c.spearman).toBeCloseTo(0.7379, 3);
    const r = regression([1, 2, 3, 4, 5], [2, 4, 5, 4, 5]);
    expect(r.slope).toBeCloseTo(0.6, 9);
    expect(r.intercept).toBeCloseTo(2.2, 9);
    expect(r.r2).toBeCloseTo(0.6, 9);
  });
  it("five-number summary and percentile rank", () => {
    const f = fiveNumber([1, 2, 3, 4, 5, 6, 7, 8, 9, 100]);
    expect([f.q1, f.median, f.q3]).toEqual([3.25, 5.5, 7.75]);
    expect(f.outliers).toEqual([100]);
    expect(percentileRank([10, 20, 30, 40], 30)).toBe(62.5);
  });
});

describe("grades", () => {
  it("GPA from lines", () => {
    const g = parseGradeLines("Maths A 4\nPhysics B+ 3\nArt C 2", US_GRADE);
    expect("gpa" in g && g.gpa).toBeCloseTo((16 + 9.9 + 4) / 9, 9);
    const i = parseGradeLines("O 4\nA+ 3\n8 3", INDIA_GRADE);
    expect("gpa" in i && i.gpa).toBeCloseTo((40 + 27 + 24) / 10, 9);
    expect("error" in parseGradeLines("A", US_GRADE)).toBe(true);
  });
  it("UK class and German grade", () => {
    expect(ukClass(65)).toMatch(/2:1/);
    expect(bavarian(8.5, 10, 4)).toBeCloseTo(1.75, 9);
    expect(bavarian(10, 10, 4)).toBe(1);
  });
});
