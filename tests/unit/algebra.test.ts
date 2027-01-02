import { describe, expect, it } from "vitest";
import {
  apPosition, arithmetic, binomialExpand, cDiv, cMul, cubic, determinant, diceDistribution, exactTrig, formatComplex, geometric,
  groupedStats, inverse, longDivision, multiply, parseClasses, parseComplex, parseLinearSystem, parseMatrix, sectionPoint, setOps,
  sigFigs, solveLinear, trailingZeros, triangleFromPoints, trig, twoEvents, type ClassRow, type Matrix,
} from "@/engines/calc/algebra";

const M = (s: string) => parseMatrix(s) as Matrix;
const sys = (s: string) => parseLinearSystem(s) as { vars: string[]; a: Matrix; b: number[] };

describe("matrices and linear systems", () => {
  it("determinant, inverse and product", () => {
    expect(determinant(M("1 2\n3 4"))).toBe(-2);
    expect(determinant(M("2 0 1\n1 3 2\n1 1 1"))).toBe(0);
    expect(determinant(M("2 0 1\n1 3 2\n1 1 2"))).toBe(6);
    expect(determinant(M("1 2\n2 4"))).toBe(0);
    expect(inverse(M("4 7\n2 6"))).toEqual([[0.6, -0.7], [-0.2, 0.4]]);
    expect(inverse(M("1 2\n2 4"))).toBeNull();
    expect(multiply(M("1 2\n3 4"), M("5 6\n7 8"))).toEqual([[19, 22], [43, 50]]);
    expect(parseMatrix("1 2\n3")).toEqual({ error: "Every row needs the same number of values" });
    expect(M("1/2, 3")).toEqual([[0.5, 3]]);
  });
  it("parses and solves equations", () => {
    const p = sys("2x + 3y = 8\nx - y = -1");
    expect(p.vars).toEqual(["x", "y"]);
    expect(solveLinear(p.a, p.b)).toEqual({ kind: "unique", x: [1, 2] });
    const q = sys("x + y + z = 6; 2y + 5z = -4; 2x + 5y - z = 27");
    expect(solveLinear(q.a, q.b)).toEqual({ kind: "unique", x: [5, 3, -2] });
    const none = sys("x + y = 2\n2x + 2y = 5");
    expect(solveLinear(none.a, none.b).kind).toBe("none");
    const inf = sys("x + y = 2\n2x + 2y = 4");
    expect(solveLinear(inf.a, inf.b)).toEqual({ kind: "infinite", free: 1 });
    const frac = sys("x/2 + y = 3\n-x + 2y = 2");
    expect(solveLinear(frac.a, frac.b)).toEqual({ kind: "unique", x: [2, 2] });
  });
});

describe("sequences, trig, complex, binomial, cubic", () => {
  it("AP and GP", () => {
    expect(arithmetic(2, 3, 10)).toMatchObject({ nth: 29, sum: 155 });
    expect(apPosition(2, 3, 29)).toBe(10);
    expect(apPosition(2, 3, 30)).toBeNull();
    expect(geometric(3, 2, 5)).toMatchObject({ nth: 48, sum: 93, infinite: null });
    expect(geometric(1, 0.5, 4).infinite).toBe(2);
  });
  it("trig values", () => {
    expect(exactTrig(150)).toEqual({ sin: "1/2", cos: "−√3/2", tan: "−1/√3" });
    expect(exactTrig(225)).toEqual({ sin: "−1/√2", cos: "−1/√2", tan: "1" });
    expect(exactTrig(20)).toBeNull();
    expect(trig(90).tan).toBe(Infinity);
    expect(trig(30).sin).toBe(0.5);
  });
  it("complex numbers", () => {
    expect(parseComplex("3+4i")).toEqual({ re: 3, im: 4 });
    expect(parseComplex("-i")).toEqual({ re: 0, im: -1 });
    expect(parseComplex("2.5 - i")).toEqual({ re: 2.5, im: -1 });
    expect(parseComplex("x")).toBeNull();
    expect(formatComplex(cMul({ re: 1, im: 2 }, { re: 3, im: -1 }))).toBe("5 + 5i");
    expect(formatComplex(cDiv({ re: 1, im: 0 }, { re: 0, im: 1 })!)).toBe("−i");
  });
  it("binomial expansion", () => {
    expect(binomialExpand(1, 1, 4).map((t) => Number(t[0]))).toEqual([1, 4, 6, 4, 1]);
    expect(binomialExpand(2, -3, 3).map((t) => Number(t[0]))).toEqual([8, -36, 54, -27]);
  });
  it("cubic roots", () => {
    expect(cubic(1, -6, 11, -6).real).toEqual([1, 2, 3]);
    expect(cubic(1, 0, 0, -8).real).toEqual([2]);
    expect(cubic(1, 0, 0, -8).complex[0]).toEqual({ re: -1, im: 1.732050808 });
    expect(cubic(1, -3, 3, -1).real).toEqual([1]);
    expect(cubic(1, 0, -3, 2).real).toEqual([-2, 1]);
  });
});

describe("geometry, statistics, probability, sets, numbers", () => {
  it("section formula and triangle from points", () => {
    expect(sectionPoint(4, -3, 8, 5, 3, 1)).toEqual({ x: 7, y: 3 });
    expect(sectionPoint(2, 3, 6, 7, 3, 1, true)).toEqual({ x: 8, y: 9 });
    expect(triangleFromPoints([[0, 0], [4, 0], [0, 3]])).toMatchObject({ area: 6, perimeter: 12, kind: "Right-angled scalene" });
    expect(triangleFromPoints([[0, 0], [1, 1], [2, 2]]).kind).toMatch(/Collinear/);
  });
  it("grouped mean, median and mode", () => {
    const g = groupedStats(parseClasses("0-10: 5\n10-20: 8\n20-30: 15\n30-40: 16\n40-50: 6") as ClassRow[]);
    expect(g.n).toBe(50);
    expect(g.mean).toBe(27);
    expect(g.median).toBeCloseTo(28, 9);
    expect(g.mode).toBeCloseTo(30 + (1 / 11) * 10, 7);
    const gap = groupedStats(parseClasses("10-19: 2\n20-29: 3\n30-39: 5") as ClassRow[]);
    expect(gap.adjusted).toBe(true);
    expect(gap.table[0].lo).toBe(9.5);
  });
  it("events and dice", () => {
    expect(twoEvents(0.5, 0.4, "independent")).toMatchObject({ inter: 0.2, union: 0.7 });
    expect(twoEvents(0.3, 0.2, "exclusive").union).toBeCloseTo(0.5, 12);
    const d = diceDistribution(2, 6);
    expect(Number(d.get(7))).toBe(6);
    expect([...d.values()].reduce((a, b) => a + b, BigInt(0))).toBe(BigInt(36));
  });
  it("sets", () => {
    const s = setOps(["1", "2", "3"], ["3", "4"], ["1", "2", "3", "4", "5"]);
    expect(s.union).toEqual(["1", "2", "3", "4"]);
    expect(s.inter).toEqual(["3"]);
    expect(s.aComp).toEqual(["4", "5"]);
    expect(s.sym).toEqual(["1", "2", "4"]);
  });
  it("sig figs, long division and factorial zeros", () => {
    expect(sigFigs("0.004050")).toBe(4);
    expect(sigFigs("1200")).toBe(2);
    expect(sigFigs("1200.")).toBe(4);
    expect(sigFigs("3.00e8")).toBe(3);
    expect(longDivision(BigInt(1), BigInt(7))!.decimal).toBe("0.(142857)");
    expect(longDivision(BigInt(1), BigInt(6))!.decimal).toBe("0.1(6)");
    expect(longDivision(BigInt(10), BigInt(4))!.decimal).toBe("2.5");
    const ld = longDivision(BigInt(7845), BigInt(5))!;
    expect(ld.quotient).toBe(BigInt(1569));
    expect(ld.steps.map((s) => Number(s.digit))).toEqual([1, 5, 6, 9]);
    expect(trailingZeros(100)).toBe(24);
  });
});

describe("vectors and errors", () => {
  it("vector products and parsing", async () => {
    const { parseVector, vectorInfo, percentError } = await import("@/engines/calc/algebra");
    expect(parseVector("2i + 3j - k")).toEqual([2, 3, -1]);
    expect(parseVector("(1, 2, 3)")).toEqual([1, 2, 3]);
    expect(parseVector("1 2")).toEqual([1, 2, 0]);
    const v = vectorInfo([1, 0, 0], [0, 1, 0]);
    expect(v).toMatchObject({ dot: 0, cross: [0, 0, 1], angle: 90, perpendicular: true, parallelogram: 1 });
    expect(vectorInfo([1, 2, 3], [4, 5, 6]).cross).toEqual([-3, 6, -3]);
    expect(percentError(9.6, 9.8).pct).toBeCloseTo(2.0408, 3);
  });
});
