import { describe, expect, it } from "vitest";
import { attendance, describe as stats, parseInBase, toBase } from "@/engines/calc/stats";
import { contrastRatio, parseColor, toHex, toOklch } from "@/engines/color/color";
import { convertUnit, tidy, UNIT_TABLES } from "@/engines/convert/units";
import { addToDate, addWorkingDays, age, diffYmd, parseYmd, wallTimeToUtc, workingDays, ymd } from "@/engines/date/dates";
import { discount, gst, margin, tip } from "@/engines/finance/commerce";
import { cagr, compound, ppf, rd, simpleInterest, sip } from "@/engines/finance/invest";
import { bmi, bmr, bodyFatNavy } from "@/engines/health/body";

const d = (s: string) => parseYmd(s)!;

describe("unit converter", () => {
  it("uses exact definitions", () => {
    expect(tidy(convertUnit(UNIT_TABLES.weight, 1, "lb", "kg"))).toBe("0.45359237");
    expect(tidy(convertUnit(UNIT_TABLES.area, 1, "acre", "ft2"))).toBe("43560");
    expect(tidy(convertUnit(UNIT_TABLES.volume, 1, "gal", "l"))).toBe("3.785411784");
    expect(tidy(convertUnit(UNIT_TABLES.data, 1, "gib", "mib"))).toBe("1024");
  });
  it("handles temperature offsets and inverse fuel units", () => {
    expect(tidy(convertUnit(UNIT_TABLES.temperature, 37, "c", "f"))).toBe("98.6");
    expect(tidy(convertUnit(UNIT_TABLES.temperature, -40, "f", "c"))).toBe("-40");
    expect(tidy(convertUnit(UNIT_TABLES.temperature, 0, "c", "k"))).toBe("273.15");
    expect(tidy(convertUnit(UNIT_TABLES.fuel, 20, "kml", "l100"))).toBe("5");
    expect(Number(tidy(convertUnit(UNIT_TABLES.fuel, 30, "mpg", "kml")))).toBeCloseTo(12.754, 3);
  });
  it("round-trips every unit in every table", () => {
    for (const table of Object.values(UNIT_TABLES)) {
      for (const u of table.units) {
        const back = convertUnit(table, convertUnit(table, 12.5, table.from, u.id), u.id, table.from);
        expect(back, `${table.id}/${u.id}`).toBeCloseTo(12.5, 8);
      }
    }
  });
});

describe("investments", () => {
  it("SIP matches the closed-form annuity-due formula", () => {
    const r = sip({ monthly: 10_000, ratePa: 12, years: 10 });
    const i = 0.01;
    expect(r.value).toBeCloseTo(10_000 * (((1 + i) ** 120 - 1) / i) * (1 + i), 4);
    expect(r.invested).toBe(1_200_000);
    expect(r.rows).toHaveLength(10);
  });
  it("step-up SIP invests more each year", () => {
    const r = sip({ monthly: 1000, ratePa: 0, years: 2, stepUpPct: 10 });
    expect(r.invested).toBeCloseTo(12_000 + 13_200);
  });
  it("PPF of 1.5 lakh a year for 15 years at 7.1% matches published calculators", () => {
    expect(Math.round(ppf({ yearly: 150_000, ratePa: 7.1, years: 15 }).value)).toBe(4_068_209);
  });
  it("compound and simple interest", () => {
    expect(compound({ principal: 1000, ratePa: 10, years: 2, perYear: 1 }).value).toBeCloseTo(1210);
    expect(simpleInterest({ principal: 50_000, ratePa: 9, years: 3 }).interest).toBe(13_500);
  });
  it("RD compounds each instalment quarterly", () => {
    expect(rd({ monthly: 1000, ratePa: 0, months: 12 }).value).toBeCloseTo(12_000);
    expect(rd({ monthly: 1000, ratePa: 7, months: 12 }).value).toBeGreaterThan(12_000);
  });
  it("CAGR", () => {
    expect(cagr(100, 200, 5)).toBeCloseTo(14.8698, 3);
  });
});

describe("commerce", () => {
  it("GST add and remove", () => {
    expect(gst(1000, 18, "add")).toMatchObject({ base: 1000, tax: 180, total: 1180, half: 90 });
    const r = gst(1180, 18, "remove");
    expect(r.base).toBeCloseTo(1000);
    expect(r.tax).toBeCloseTo(180);
  });
  it("stacked discounts are not additive", () => {
    expect(discount(1000, 20, 10).effectivePct).toBeCloseTo(28);
  });
  it("tip split and margin vs markup", () => {
    expect(tip(1000, 10, 3, true).perPerson).toBe(367);
    const m = margin(800, 1000);
    expect(m.marginPct).toBeCloseTo(20);
    expect(m.markupPct).toBeCloseTo(25);
  });
});

describe("dates", () => {
  it("calendar differences borrow days from the right month", () => {
    expect(diffYmd(d("2024-01-31"), d("2024-03-01"))).toEqual({ years: 0, months: 1, days: 1 });
    expect(diffYmd(d("1990-05-20"), d("2026-12-13"))).toEqual({ years: 36, months: 6, days: 23 });
  });
  it("age and next birthday, including 29 February", () => {
    const a = age(d("2000-02-29"), d("2026-02-27"));
    expect(a.years).toBe(25);
    expect(a.nextBirthdayInDays).toBe(1); // 28 Feb in a non-leap year
  });
  it("adding months clamps to the end of the month", () => {
    expect(ymd(addToDate(d("2026-01-31"), 1, "months"))).toBe("2026-02-28");
    expect(ymd(addToDate(d("2024-02-29"), 1, "years"))).toBe("2025-02-28");
    expect(ymd(addToDate(d("2026-03-10"), -10, "days"))).toBe("2026-02-28");
  });
  it("working days skip weekends and holidays", () => {
    // Mon 7 Dec 2026 to Sun 13 Dec 2026
    expect(workingDays(d("2026-12-07"), d("2026-12-13"), [0, 6]).working).toBe(5);
    expect(workingDays(d("2026-12-07"), d("2026-12-13"), [0, 6], new Set(["2026-12-08"])).working).toBe(4);
    expect(ymd(addWorkingDays(d("2026-12-11"), 1, [0, 6]))).toBe("2026-12-14");
  });
  it("converts wall time across zones with daylight saving", () => {
    // 9:00 IST on 1 July 2026 = 03:30 UTC; New York is on EDT (UTC−4) in July and EST (UTC−5) in January.
    expect(new Date(wallTimeToUtc("2026-07-01T09:00", "Asia/Kolkata")!).toISOString()).toBe("2026-07-01T03:30:00.000Z");
    expect(new Date(wallTimeToUtc("2026-07-01T09:00", "America/New_York")!).toISOString()).toBe("2026-07-01T13:00:00.000Z");
    expect(new Date(wallTimeToUtc("2026-01-15T09:00", "America/New_York")!).toISOString()).toBe("2026-01-15T14:00:00.000Z");
  });
});

describe("health", () => {
  it("BMI categories for WHO and South Asian cut-offs", () => {
    expect(bmi(70, 170).value).toBeCloseTo(24.22, 2);
    expect(bmi(70, 170).category).toBe("Healthy weight");
    expect(bmi(70, 170, "asian").category).toBe("Overweight");
  });
  it("Mifflin–St Jeor and a plausible US Navy body fat", () => {
    expect(bmr("male", 70, 170, 30)).toBeCloseTo(1617.5);
    const bf = bodyFatNavy("male", 175, 38, 85);
    expect(bf).toBeGreaterThan(10);
    expect(bf).toBeLessThan(25);
  });
});

describe("statistics, attendance and bases", () => {
  it("describes a list", () => {
    const s = stats([12, 15, 18, 15, 20, 9]);
    expect(s.mean).toBeCloseTo(14.8333, 3);
    expect(s.median).toBe(15);
    expect(s.modes).toEqual([15]);
    expect(s.range).toBe(11);
  });
  it("attendance needed and allowed misses", () => {
    expect(attendance(42, 60, 75)).toMatchObject({ needed: 12, canMiss: 0 });
    expect(attendance(54, 60, 75)).toMatchObject({ needed: 0, canMiss: 12 });
  });
  it("converts bases exactly, including big numbers", () => {
    expect(toBase(parseInBase("ff", 16), 2)).toBe("11111111");
    expect(toBase(parseInBase("0x1fffffffffffff1", 16), 10)).toBe("144115188075855857");
    expect(() => parseInBase("102", 2)).toThrow(/not a valid digit/);
  });
});

describe("colour", () => {
  it("parses common formats", () => {
    expect(toHex(parseColor("rgb(232, 89, 12)")!)).toBe("#e8590c");
    expect(toHex(parseColor("#fff")!)).toBe("#ffffff");
    expect(toHex(parseColor("hsl(0, 100%, 50%)")!)).toBe("#ff0000");
    expect(parseColor("not a colour")).toBeNull();
  });
  it("WCAG contrast ratios", () => {
    expect(contrastRatio(parseColor("#000")!, parseColor("#fff")!)).toBeCloseTo(21);
    expect(contrastRatio(parseColor("#777")!, parseColor("#fff")!)).toBeCloseTo(4.48, 2);
  });
  it("OKLCH of white is L=1, C=0", () => {
    const [L, C] = toOklch(parseColor("#ffffff")!);
    expect(L).toBeCloseTo(1, 3);
    expect(C).toBeCloseTo(0, 3);
  });
});
