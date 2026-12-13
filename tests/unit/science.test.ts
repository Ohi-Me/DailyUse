import { describe, expect, it } from "vitest";
import {
  acidity, balanceEquation, combine, combinedGas, decay, idealGas, imageDistance, molarMass, parseFormula, pendulumPeriod,
  projectile, snell, solveProduct, suvat,
} from "@/engines/calc/science";

describe("kinematics", () => {
  it("solves every SUVAT pair", () => {
    // reference motion: u = 2, a = 3, t = 4 → v = 14, s = 32
    const ref = { s: 32, u: 2, v: 14, a: 3, t: 4 };
    const keys = ["s", "u", "v", "a", "t"] as const;
    for (let i = 0; i < 5; i++)
      for (let j = i + 1; j < 5; j++) {
        const known: Record<string, number> = { ...ref };
        delete known[keys[i]];
        delete known[keys[j]];
        const r = suvat(known)!;
        for (const k of keys) expect(r[k]).toBeCloseTo(ref[k], 9);
      }
  });
  it("projectile on level ground", () => {
    const p = projectile(20, 45, 0, 10);
    expect(p.range).toBeCloseTo(40, 9);
    expect(p.maxHeight).toBeCloseTo(10, 9);
    expect(p.tFlight).toBeCloseTo(2 * Math.SQRT2, 9);
  });
  it("product solver and pendulum", () => {
    expect(solveProduct(NaN, 2, 5)).toEqual([10, 2, 5]);
    expect(solveProduct(10, NaN, 5)).toEqual([10, 2, 5]);
    expect(solveProduct(10, 2, 5)).toBeNull();
    expect(pendulumPeriod(1)).toBeCloseTo(2.0064, 4);
  });
});

describe("optics and circuits", () => {
  it("lens and mirror formulas", () => {
    // convex lens f = +10 cm, object at u = −15 cm → v = +30, m = −2
    const l = imageDistance("lens", 10, -15);
    expect(l.v).toBeCloseTo(30, 9);
    expect(l.m).toBeCloseTo(-2, 9);
    // concave mirror f = −10, u = −15 → v = −30, m = −2
    const m = imageDistance("mirror", -10, -15);
    expect(m.v).toBeCloseTo(-30, 9);
    expect(m.m).toBeCloseTo(-2, 9);
  });
  it("Snell's law and critical angle", () => {
    expect(snell(1, 1.5, 30).angle2).toBeCloseTo(19.4712, 3);
    expect(snell(1.5, 1, 60).angle2).toBeNull();
    expect(snell(1.5, 1, 10).critical).toBeCloseTo(41.8103, 3);
  });
  it("series and parallel", () => {
    const c = combine([10, 20, 20]);
    expect(c.series).toBe(50);
    expect(c.parallel).toBeCloseTo(5, 9);
  });
  it("radioactive decay", () => {
    const d = decay(1000, 5730, 11460);
    expect(d.remaining).toBeCloseTo(250, 6);
    expect(d.halfLives).toBe(2);
  });
});

describe("chemistry", () => {
  it("parses formulas with groups, hydrates and charges", () => {
    expect(parseFormula("Ca(OH)2")!.counts).toEqual({ Ca: 1, O: 2, H: 2 });
    expect(parseFormula("CuSO4·5H2O")!.counts).toEqual({ Cu: 1, S: 1, O: 9, H: 10 });
    expect(parseFormula("K4[Fe(CN)6]")!.counts).toEqual({ K: 4, Fe: 1, C: 6, N: 6 });
    expect(parseFormula("SO4^2-")).toEqual({ counts: { S: 1, O: 4 }, charge: -2 });
    expect(parseFormula("NH4+")!.charge).toBe(1);
    expect(parseFormula("Xx2")).toBeNull();
    expect(parseFormula("Ca(OH")).toBeNull();
  });
  it("molar mass", () => {
    expect(molarMass("H2O")!.total).toBeCloseTo(18.015, 3);
    expect(molarMass("C6H12O6")!.total).toBeCloseTo(180.156, 2);
    expect(molarMass("NaCl")!.rows.find((r) => r.el === "Na")!.percent).toBeCloseTo(39.34, 1);
  });
  it("balances equations", () => {
    const t = (e: string) => {
      const r = balanceEquation(e);
      return "error" in r ? r.error : r.text;
    };
    expect(t("H2 + O2 -> H2O")).toBe("2H2 + O2 → 2H2O");
    expect(t("C3H8 + O2 = CO2 + H2O")).toBe("C3H8 + 5O2 → 3CO2 + 4H2O");
    expect(t("Fe + O2 -> Fe2O3")).toBe("4Fe + 3O2 → 2Fe2O3");
    expect(t("KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2")).toBe("2KMnO4 + 16HCl → 2KCl + 2MnCl2 + 8H2O + 5Cl2");
    expect(t("MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O")).toBe("MnO4^- + 5Fe^2+ + 8H+ → Mn^2+ + 5Fe^3+ + 4H2O");
    expect(t("H2 -> O2")).toMatch(/can't be balanced/);
  });
  it("pH, ideal gas and combined gas law", () => {
    expect(acidity("h", 1e-3).ph).toBeCloseTo(3, 9);
    expect(acidity("oh", 1e-2).ph).toBeCloseTo(12, 9);
    expect(acidity("ph", 7).nature).toBe("Neutral");
    // 1 mol at 273.15 K and 101325 Pa → 22.414 L
    expect(idealGas({ p: 101325, v: NaN, n: 1, t: 273.15 })!.v * 1000).toBeCloseTo(22.414, 2);
    expect(combinedGas([100, 2, 300, 200, NaN, 300])![4]).toBeCloseTo(1, 9);
  });
});
