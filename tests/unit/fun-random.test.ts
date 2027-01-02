import { describe, expect, it } from "vitest";
import { randInt, roundRobin, secretSanta, shuffle } from "@/tool-ui/configs/text-6";

describe("random fun helpers", () => {
  it("draws integers in range and shuffles without loss", () => {
    for (let i = 0; i < 200; i++) { const r = randInt(7); expect(r).toBeGreaterThanOrEqual(0); expect(r).toBeLessThan(7); }
    expect(shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it("makes a Secret Santa loop with exclusions", () => {
    const names = ["A", "B", "C", "D"];
    for (let i = 0; i < 20; i++) {
      const p = secretSanta(names, [["A", "B"]])!;
      expect(p.every(([g, r]) => g !== r)).toBe(true);
      expect(p.some(([g, r]) => (g === "A" && r === "B") || (g === "B" && r === "A"))).toBe(false);
      expect(new Set(p.map(([, r]) => r)).size).toBe(4);
    }
    expect(secretSanta(["A", "B", "C"], [["A", "B"], ["B", "C"], ["A", "C"]])).toBeNull();
  });
  it("schedules a round robin where everyone meets once", () => {
    const rounds = roundRobin(["A", "B", "C", "D", "E"]);
    expect(rounds).toHaveLength(5);
    const seen = new Set(rounds.flat().filter(([a, b]) => !a.includes("bye") && !b.includes("bye")).map((g) => [...g].sort().join("")));
    expect(seen.size).toBe(10);
  });
});
