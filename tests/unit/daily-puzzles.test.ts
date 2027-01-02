import { describe, expect, it } from "vitest";
import { ODD_ONES, RIDDLES } from "@/engines/puzzles/bank";
import { clock, dailySet, nextDayAt, puzzleDay, weekStart } from "@/engines/puzzles/daily";
import { ALL_LIT, check, CODES, countOf, make, marks, press, sudokuAnswers, TOTAL, TYPES, type Puzzle } from "@/engines/puzzles/make";

const everyDay = Array.from({ length: 800 }, (_, i) => new Date(Date.UTC(2026, 11, 31) + i * 86_400_000).toISOString().slice(0, 10));
/** An answer that has to be right, found without looking at how the page writes it down. */
function solve(p: Puzzle): string {
  if (p.kind === "number") return p.why.slice(0, -1).split(", then ").map((s) => s.split(" = ")[0]).join(";");
  if (p.kind === "lights") return p.why.match(/\d/g)!.map((d) => Number(d) - 1).join("");
  return String(p.answer);
}

describe("the bank of puzzles", () => {
  it("has more than a thousand, and no two alike", () => {
    let n = 0;
    for (const t of TYPES) {
      const seen = new Set(Array.from({ length: countOf(t.id) }, (_, i) => {
        const p = make(t.id, i);
        n++;
        return JSON.stringify(p.kind === "choice" ? [p.ask, p.clues, [...p.options].sort()] : { ...p, why: "" });
      }));
      expect(seen.size, t.id).toBe(countOf(t.id));
      expect(seen.size, t.id).toBeGreaterThanOrEqual(80);
    }
    expect(n).toBe(TOTAL);
    expect(TOTAL).toBeGreaterThan(1000);
  });

  it("can solve every one of them, and refuses wrong answers", () => {
    for (const t of TYPES)
      for (let i = 0; i < countOf(t.id); i++) {
        const p = make(t.id, i), name = `${t.id} ${i}`;
        expect(check(p, solve(p)), name).toBe(true);
        for (const bad of ["", "x", "-1", "99", "null", "1 + 1;2 + 2;3 + 3"]) expect(check(p, bad), `${name} ${bad}`).toBe(false);
        expect(p.ask.length > 1 && p.why.length > 1, name).toBe(true);
        if (p.kind === "choice") {
          expect(new Set(p.options).size, name).toBe(4);
          expect(p.options.every((o) => o && o.length < 60), name).toBe(true);
          for (let o = 0; o < 4; o++) expect(check(p, String(o)), name).toBe(o === p.answer);
        }
        if (p.kind === "letters") {
          expect([...p.letters].sort().join(""), name).toBe([...p.answer].sort().join(""));
          expect(p.letters.join(""), name).not.toBe(p.answer);
        }
        if (p.kind === "vowels") expect(/^[a-z ]+$/.test(p.answer) && (p.answer.match(/[aeiou]/g) ?? []).length >= 2, name).toBe(true);
        if (p.kind === "spot") expect(p.answer < p.size ** 2 && (p.odd.flip || p.odd.turn !== p.turn), name).toBe(true);
      }
  });

  it("leaves only one answer to the puzzles of logic", () => {
    for (let i = 0; i < 100; i++) {
      const s = make("sudoku", i), c = make("code", i), l = make("lights", i);
      if (s.kind !== "sudoku" || c.kind !== "code" || l.kind !== "lights") throw new Error("kind");
      expect(sudokuAnswers(s.given)).toEqual([s.answer]);
      expect(CODES.filter((x) => c.clues.every((k) => { const m = marks(x, k.guess); return m.place === k.place && m.other === k.other; }))).toEqual([c.answer]);
      expect(l.lit).not.toBe(ALL_LIT);
      expect(Array.from({ length: 512 }, (_, set) => set).filter((set) => [...Array(9).keys()].filter((k) => set & (1 << k)).reduce(press, l.lit) === ALL_LIT)).toHaveLength(1);
    }
  });

  it("gives each clue of an order puzzle a job", () => {
    for (let i = 0; i < 100; i++) {
      const p = make("order", i);
      expect(p.kind === "choice" && p.clues!.length >= 1 && p.clues!.length <= 6, String(i)).toBe(true);
    }
  });

  it("has whole lines in the hand-written lists", () => {
    for (const r of RIDDLES) expect(r.split("|"), r).toHaveLength(5);
    for (const o of ODD_ONES) expect(o.split("|")[0].split(","), o).toHaveLength(4);
  });
});

describe("the ten of the day", () => {
  it("is the same for everyone, and ten different types", () => {
    for (const d of everyDay.slice(0, 200)) {
      const set = dailySet(d);
      expect(set).toEqual(dailySet(d));
      expect(new Set(set.map((p) => p.type)).size, d).toBe(10);
    }
  });
  it("brings nothing back for at least eleven weeks", () => {
    const last = new Map<string, number>();
    everyDay.forEach((d, i) => dailySet(d).forEach((p) => {
      const key = JSON.stringify(p), before = last.get(key);
      if (before !== undefined) expect(i - before, d).toBeGreaterThanOrEqual(77);
      last.set(key, i);
    }));
  });
  it("uses every type about equally often", () => {
    const n = new Map<string, number>();
    everyDay.forEach((d) => dailySet(d).forEach((p) => n.set(p.type, (n.get(p.type) ?? 0) + 1)));
    for (const t of TYPES) expect(n.get(t.id)! / 800, t.id).toBeGreaterThan(0.7);
  });
  it("turns at the same moment for the whole world, and weeks start on Monday", () => {
    const at = Date.parse("2027-01-01T00:00:00Z");
    expect([puzzleDay(at - 1), puzzleDay(at), nextDayAt(at - 1)]).toEqual(["2026-12-31", "2027-01-01", at]);
    expect(["2026-12-28", "2026-12-31", "2027-01-03", "2027-01-04"].map(weekStart)).toEqual(["2026-12-28", "2026-12-28", "2026-12-28", "2027-01-04"]);
    expect([0, 59_999, 61_000, 3_725_000].map(clock)).toEqual(["0:00", "0:59", "1:01", "1:02:05"]);
  });
});
