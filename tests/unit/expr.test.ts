import { describe, expect, it } from "vitest";
import { compile, derivative, integrate, plotSvg, roots } from "@/engines/calc/expr";

describe("expression compiler", () => {
  it("handles precedence, powers and implicit multiplication", () => {
    expect(compile("2+3*4")(0)).toBe(14);
    expect(compile("2^3^2")(0)).toBe(512);
    expect(compile("-x^2")(3)).toBe(-9);
    expect(compile("2x + 3(x+1)")(2)).toBe(13);
    expect(compile("sin(pi/2) + ln(e) + sqrt 16")(0)).toBeCloseTo(6);
    expect(compile("x sin x")(Math.PI / 2)).toBeCloseTo(Math.PI / 2);
    expect(compile("xsinx + 2pi")(Math.PI / 2)).toBeCloseTo(Math.PI / 2 + 2 * Math.PI);
    expect(compile("sin2x")(Math.PI / 4)).toBeCloseTo(1);
    expect(compile("sin x cos x")(Math.PI / 4)).toBeCloseTo(0.5);
    expect(compile("5!")(0)).toBe(120);
    expect(compile("2**10 ÷ 4 − 6")(0)).toBe(250);
    expect(compile("t^2", "t")(4)).toBe(16);
  });
  it("gives friendly errors", () => {
    expect(() => compile("2 + ")).toThrow(/ends too early/);
    expect(() => compile("y + 1")).toThrow(/Unknown name/);
    expect(() => compile("(1+2")).toThrow(/Expected/);
  });
  it("integrates, differentiates and finds roots", () => {
    expect(integrate(compile("x^2"), 0, 3)).toBeCloseTo(9, 8);
    expect(integrate(Math.sin, 0, Math.PI)).toBeCloseTo(2, 8);
    const d = derivative(compile("x^3"), 2);
    expect(d.d1).toBeCloseTo(12, 4);
    expect(d.d2).toBeCloseTo(12, 1);
    expect(roots(compile("x^2 - 2"), -5, 5).map((r) => +r.toFixed(6))).toEqual([-1.414214, 1.414214]);
    expect(roots(compile("tan x"), 1, 2)).toEqual([]);
    expect(roots(compile("x"), -1, 1).length).toBe(1);
  });
  it("draws an SVG", () => {
    const { svg } = plotSvg([{ f: compile("1/x"), color: "#2563eb" }], -5, 5);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("<path");
  });
});
