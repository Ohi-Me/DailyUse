import { describe, expect, it } from "vitest";
import { icsEscape, icsFold, monthGrid } from "@/tool-ui/configs/files-print";
import { parseCards } from "@/tool-ui/tools/flashcards";
import { bestStreak, streak } from "@/tool-ui/tools/habit-tracker";
import { makeQuestion, parseTables } from "@/tool-ui/tools/maths-drill";
import { fmtDuration } from "@/tool-ui/parts/live";

describe("everyday tools logic", () => {
  it("lays out months with the chosen first weekday", () => {
    const dec = monthGrid(2026, 11, 1); // 1 Dec 2026 is a Tuesday
    expect(dec[0]).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(dec.flat().filter(Boolean)).toHaveLength(31);
    expect(monthGrid(2026, 11, 0)[0]).toEqual([null, null, 1, 2, 3, 4, 5]);
    expect(monthGrid(2024, 1, 1).flat().filter(Boolean)).toHaveLength(29); // leap February
  });
  it("escapes and folds iCalendar text", () => {
    expect(icsEscape(`a;b,c${"\\"}d\ne`)).toBe(String.raw`a\;b\,c\\d\ne`);
    const folded = icsFold("DESCRIPTION:" + "x".repeat(200));
    expect(folded.split("\r\n ").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(folded.replace(/\r\n /g, "")).toBe("DESCRIPTION:" + "x".repeat(200));
    expect(icsFold("SHORT:line")).toBe("SHORT:line");
  });
  it("parses flashcards from tabs, commas and dashes", () => {
    expect(parseCards("A\tB\nC, D\nE - F\n\nno separator")).toEqual([{ front: "A", back: "B" }, { front: "C", back: "D" }, { front: "E", back: "F" }]);
  });
  it("counts habit streaks", () => {
    const today = new Date(2026, 11, 14);
    expect(streak(new Set(["2026-12-14", "2026-12-13", "2026-12-12", "2026-12-10"]), today)).toBe(3);
    expect(streak(new Set(["2026-12-13", "2026-12-12"]), today)).toBe(2); // today not ticked yet
    expect(bestStreak(["2026-01-01", "2026-01-02", "2026-01-03", "2026-02-01", "2026-12-31", "2027-01-01"])).toBe(3);
  });
  it("makes whole-number maths questions", () => {
    for (let i = 0; i < 200; i++) {
      const q = makeQuestion(["−", "÷"], 20, null, false);
      expect(Number.isInteger(q.answer)).toBe(true);
      expect(q.answer).toBeGreaterThanOrEqual(0);
    }
    expect(parseTables("2, 5, 7-9 40 x")).toEqual([2, 5, 7, 8, 9]);
  });
  it("formats durations", () => {
    expect(fmtDuration(3_723_450, true)).toBe("1:02:03.45");
    expect(fmtDuration(65_000)).toBe("01:05");
  });
});
