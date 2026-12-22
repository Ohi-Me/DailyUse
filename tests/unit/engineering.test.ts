import { describe, expect, it } from "vitest";
import {
  adler32, awgDiameter, barWeightPerM, beam, beltLength, concreteMix, crc, e12Above, evalBool, fromIeeeHex, fromTwos, hammingDecode,
  hammingEncode, ieee754, minimize, parseBool, pfCorrection, pipeLoss, powerFromTorque, reynolds, sectionProps, timer555Astable,
  truthTable, twosComplement,
} from "@/engines/calc/engineering";

const bytes = (s: string) => new TextEncoder().encode(s);

describe("civil and mechanical", () => {
  it("concrete, steel and beams", () => {
    const m = concreteMix(1, 1, 1.5, 3);
    expect(m.dry).toBeCloseTo(1.54, 9);
    expect(m.cementKg).toBeCloseTo(403.2, 6);
    expect(m.bags).toBeCloseTo(8.064, 6);
    expect(m.sand).toBeCloseTo(0.42, 9);
    expect(barWeightPerM(12)).toBeCloseTo(0.888, 3);
    const b = beam("ss-point", 10000, 4, 200e9, 8.36e-5);
    expect(b.moment).toBe(10000);
    expect(b.deflection).toBeCloseTo((10000 * 64) / (48 * 200e9 * 8.36e-5), 12);
    expect(beam("cant-udl", 2000, 3, 200e9, 1e-5).moment).toBe(9000);
  });
  it("power, belts, fluids and sections", () => {
    expect(powerFromTorque(100, 1500)).toBeCloseTo(15707.96, 1);
    expect(beltLength(200, 100, 1000)).toBeCloseTo(2473.739, 2);
    expect(reynolds(998.2, 1, 0.05, 1.002e-3)).toBeCloseTo(49810.4, 0);
    const p = pipeLoss(0.002, 0.05, 100, 0.045e-3, 998.2, 1.002e-3);
    expect(p.v).toBeCloseTo(1.0186, 3);
    expect(p.f).toBeGreaterThan(0.02);
    expect(p.f).toBeLessThan(0.03);
    expect(sectionProps("rect", [100, 200]).Ix).toBeCloseTo(66_666_666.67, 1);
    expect(sectionProps("i-section", [100, 200, 10, 6]).Ix).toBeCloseTo(20_982_666.67, 1);
  });
});

describe("electrical", () => {
  it("wire gauge, E12, power factor, 555", () => {
    expect(awgDiameter(10)).toBeCloseTo(2.588, 3);
    expect(awgDiameter(-3)).toBeCloseTo(11.684, 3);
    expect(e12Above(330)).toBe(330);
    expect(e12Above(340)).toBe(390);
    expect(e12Above(151)).toBe(180);
    expect(pfCorrection(100, 0.8, 0.95)).toBeCloseTo(42.13, 2);
    const t = timer555Astable(1000, 10000, 1e-6);
    expect(t.high).toBeCloseTo(7.623e-3, 9);
    expect(t.freq).toBeCloseTo(68.7, 1);
  });
});

describe("computer science", () => {
  it("IEEE-754 and two's complement", () => {
    expect(ieee754(0.1, 32).hex).toBe("3DCCCCCD");
    expect(ieee754(1, 64).hex).toBe("3FF0000000000000");
    expect(ieee754(-2, 32).sign).toBe("1");
    expect(fromIeeeHex("40490FDB")).toBeCloseTo(3.14159274, 7);
    expect(twosComplement(BigInt(-5), 8)).toBe("11111011");
    expect(twosComplement(BigInt(128), 8)).toBeNull();
    expect(fromTwos("11111011")).toBe(BigInt(-5));
  });
  it("boolean algebra", () => {
    const p = parseBool("A'B + AB") as Exclude<ReturnType<typeof parseBool>, { error: string }>;
    const rows = truthTable(p.node, p.vars);
    const mins = rows.map((r, i) => (r.out ? i : -1)).filter((i) => i >= 0);
    expect(minimize(mins, 2, p.vars)).toBe("B");
    expect(minimize([1, 2], 2, ["A", "B"])).toBe("A'B + AB'");
    expect(minimize([3, 5, 6, 7], 3, ["A", "B", "C"])).toBe("AB + AC + BC");
    const x = parseBool("NOT (A AND B) OR C") as Exclude<ReturnType<typeof parseBool>, { error: string }>;
    expect(evalBool(x.node, { A: true, B: true, C: false })).toBe(false);
    expect("error" in parseBool("A + (B")).toBe(true);
  });
  it("Hamming, CRC and Adler-32", () => {
    expect(hammingEncode("1011")).toBe("0110011");
    expect(hammingDecode("0110111")).toMatchObject({ syndrome: 5, corrected: "0110011", data: "1011" });
    expect(hammingDecode("0110011")!.syndrome).toBe(0);
    const s = bytes("123456789");
    expect(crc(s, "crc32")).toBe(0xcbf43926);
    expect(crc(s, "crc16-ccitt")).toBe(0x29b1);
    expect(crc(s, "crc16-modbus")).toBe(0x4b37);
    expect(crc(s, "crc8")).toBe(0xf4);
    expect(adler32(bytes("Wikipedia"))).toBe(0x11e60398);
  });
});
