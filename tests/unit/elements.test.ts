import { describe, expect, it } from "vitest";
import { category, electronConfig, findElement, group, NAMES, period, SYMBOLS } from "@/engines/calc/elements";

describe("periodic table", () => {
  it("has 118 elements in order", () => {
    expect(SYMBOLS).toHaveLength(118);
    expect(NAMES).toHaveLength(118);
    expect(SYMBOLS[25]).toBe("Fe");
    expect(NAMES[25]).toBe("Iron");
  });
  it("places elements", () => {
    expect([group(1), group(6), group(26), group(57), group(58), group(80), group(118)]).toEqual([1, 14, 8, 3, null, 12, 18]);
    expect([period(1), period(26), period(118)]).toEqual([1, 4, 7]);
    expect([category(11), category(26), category(14), category(17), category(60)]).toEqual(["Alkali metal", "Transition metal", "Metalloid", "Halogen", "Lanthanide"]);
    expect([findElement("fe"), findElement("Gold"), findElement("79"), findElement("aluminum"), findElement("Xx")]).toEqual([26, 79, 79, 13, null]);
  });
  it("writes electron configurations with exceptions", () => {
    expect(electronConfig(8).full).toBe("1s² 2s² 2p⁴");
    expect(electronConfig(8).short).toBe("[He] 2s² 2p⁴");
    expect(electronConfig(26).short).toBe("[Ar] 3d⁶ 4s²");
    expect(electronConfig(24).short).toBe("[Ar] 3d⁵ 4s¹");
    expect(electronConfig(29).short).toBe("[Ar] 3d¹⁰ 4s¹");
    expect(electronConfig(46).short).toBe("[Kr] 4d¹⁰");
    expect(electronConfig(79).short).toBe("[Xe] 4f¹⁴ 5d¹⁰ 6s¹");
    expect(electronConfig(26).shells).toEqual([2, 8, 14, 2]);
    expect(electronConfig(26).unpaired).toBe(4);
    expect(electronConfig(8).valence).toBe(6);
  });
});
