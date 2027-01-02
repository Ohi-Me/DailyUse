import { describe, expect, it } from "vitest";
import {
  a1cFromEag, anionGap, bsa, ckdStage, cockcroftGault, correctedCalcium, correctedSodium, dripRate, eagFromA1c, egfrCkdEpi2021,
  ifccFromNgsp, ldl, meanArterialPressure, ngspFromIfcc, qtc,
} from "@/engines/calc/medical";

describe("medical formulas (reference values)", () => {
  it("body surface area", () => {
    expect(bsa.mosteller(170, 70)).toBeCloseTo(1.8181, 4);
    expect(bsa.duBois(170, 70)).toBeCloseTo(1.81, 2);
    expect(bsa.haycock(170, 70)).toBeCloseTo(1.83, 2);
  });
  it("kidney function", () => {
    expect(egfrCkdEpi2021(1.0, 50, false)).toBeCloseTo(91.7, 0);
    expect(egfrCkdEpi2021(0.6, 60, true)).toBeCloseTo(102.7, 0);
    expect(ckdStage(50)[0]).toBe("G3a");
    expect(ckdStage(14)[0]).toBe("G5");
    expect(cockcroftGault(60, 72, 1, false)).toBeCloseTo(80, 9);
    expect(cockcroftGault(60, 72, 1, true)).toBeCloseTo(68, 9);
  });
  it("QTc", () => {
    const r = qtc(400, 75);
    expect(r.bazett).toBeCloseTo(447.21, 2);
    expect(r.fridericia).toBeCloseTo(430.887, 3);
    expect(r.framingham).toBeCloseTo(430.8, 6);
    expect(r.hodges).toBeCloseTo(426.25, 6);
  });
  it("electrolytes", () => {
    expect(anionGap(140, 104, 24)).toEqual({ gap: 12, corrected: undefined });
    expect(anionGap(140, 104, 24, undefined, 2).corrected).toBe(17);
    expect(correctedCalcium(8, 2)).toBeCloseTo(9.6, 9);
    expect(correctedSodium(130, 600, 1.6)).toBeCloseTo(138, 9);
    expect(correctedSodium(130, 600, 2.4)).toBeCloseTo(142, 9);
  });
  it("lipids, HbA1c, MAP and drip rate", () => {
    const l = ldl(200, 50, 150);
    expect(l.friedewald).toBe(120);
    expect(l.sampson).toBeCloseTo(123.4, 1);
    expect(eagFromA1c(7)).toBeCloseTo(154.2, 6);
    expect(a1cFromEag(154.2)).toBeCloseTo(7, 9);
    expect(ifccFromNgsp(7)).toBeCloseTo(53, 0);
    expect(ngspFromIfcc(ifccFromNgsp(6.5))).toBeCloseTo(6.5, 9);
    expect(meanArterialPressure(120, 80)).toBeCloseTo(93.333, 3);
    expect(dripRate(1000, 8, 20)).toEqual({ mlPerHour: 125, dropsPerMin: 1000 * 20 / 480 });
  });
});
