import { describe, expect, it } from "vitest";
import { parseColor } from "@/engines/color/color";
import { boxShadowCss, deltaE, fluidClamp, gradientCss, harmony, hex, kelvinToRgb, mix, simulateCvd, tintShadeScale, typeScale } from "@/engines/color/design";

const c = (s: string) => parseColor(s)!;

describe("colour design engine", () => {
  it("builds harmonies", () => {
    expect(harmony(c("#ff0000"), "complementary").map(hex)).toEqual(["#ff0000", "#00ffff"]);
    expect(harmony(c("#ff0000"), "triadic").map(hex)).toEqual(["#ff0000", "#00ff00", "#0000ff"]);
    expect(harmony(c("#808080"), "monochromatic")).toHaveLength(5);
  });
  it("mixes and scales", () => {
    expect(hex(mix(c("#000000"), c("#ffffff"), 0.5))).toBe("#808080");
    expect(hex(mix(c("#000000"), c("#ffffff"), 0.5, "linear"))).toBe("#bcbcbc");
    const s = tintShadeScale(c("#3366cc"));
    expect(s.map((x) => x.step)).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
    expect(hex(s[5].color)).toBe("#3366cc");
  });
  it("simulates colour vision deficiency", () => {
    const red = c("#ff0000"), green = c("#00ff00");
    expect(deltaE(simulateCvd(red, "deuteranopia"), simulateCvd(green, "deuteranopia"))).toBeLessThan(deltaE(red, green) / 2);
    expect(hex(simulateCvd(c("#ffffff"), "protanopia"))).toBe("#ffffff");
    const g = simulateCvd(c("#2563eb"), "achromatopsia");
    expect(g.r).toBe(g.g);
  });
  it("converts kelvin and writes CSS", () => {
    expect(hex(kelvinToRgb(6600))).toBe("#ffffff");
    expect(kelvinToRgb(2000).b).toBeLessThan(kelvinToRgb(2000).r);
    expect(gradientCss({ type: "linear", angle: 90, stops: [{ color: "#000" }, { color: "#fff", pos: 80 }] })).toBe("linear-gradient(90deg, #000, #fff 80%)");
    expect(boxShadowCss({ x: 0, y: 4, blur: 8, spread: 0, color: c("#000"), opacity: 0.2 })).toBe("0px 4px 8px 0px rgb(0 0 0 / 0.2)");
    expect(boxShadowCss({ x: 0, y: 8, blur: 16, spread: 0, color: c("#000"), opacity: 0.2, layers: 3 }).split(",")).toHaveLength(3);
    expect(fluidClamp(16, 24, 320, 1280).css).toBe("clamp(1rem, 0.8333rem + 0.8333vw, 1.5rem)");
    expect(typeScale(16, 1.25, 2, 1).map((x) => x.px)).toEqual([25, 20, 16, 12.8]);
  });
});
