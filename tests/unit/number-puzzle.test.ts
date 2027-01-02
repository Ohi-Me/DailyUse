import { describe, expect, it } from "vitest";
import { join, puzzleFor, type Op } from "@/engines/calc/number-puzzle";

describe("daily number puzzle", () => {
  it("is the same for everyone on a day and changes with the day", () => {
    expect(puzzleFor("2026-12-30")).toEqual(puzzleFor("2026-12-30"));
    const days = Array.from({ length: 60 }, (_, i) => JSON.stringify(puzzleFor(`2027-01-${i}`).numbers));
    expect(new Set(days).size).toBeGreaterThan(50);
  });

  it("always has an answer that uses every number once", () => {
    for (let i = 0; i < 3000; i++) {
      const { numbers, target, steps } = puzzleFor(`day ${i}`);
      const left = [...numbers];
      for (const s of steps) {
        const [a, op, b, , r] = s.split(" ");
        for (const n of [a, b]) {
          const at = left.indexOf(Number(n));
          expect(at, s).toBeGreaterThan(-1);
          left.splice(at, 1);
        }
        expect(join(Number(a), op as Op, Number(b)), s).toBe(Number(r));
        left.push(Number(r));
      }
      expect(left).toEqual([target]);
      expect(new Set(numbers).size).toBe(4);
      expect(target).toBeGreaterThan(12);
      expect(target).toBeLessThan(100);
    }
  });

  it("keeps to whole numbers above zero", () => {
    expect(join(8, "÷", 2)).toBe(4);
    expect(join(7, "÷", 2)).toBeNull();
    expect(join(3, "−", 3)).toBeNull();
    expect(join(3, "−", 5)).toBeNull();
    expect(join(9999, "×", 2)).toBeNull();
  });
});
