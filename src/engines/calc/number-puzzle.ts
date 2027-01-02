/**
 * "Make the number": four numbers and a target. Each move joins two numbers with + − × ÷ until one is left.
 * The puzzle comes from the date alone, so everyone gets the same one and nothing has to be fetched.
 */
export type Op = "+" | "−" | "×" | "÷";
export const OPS: readonly Op[] = ["+", "−", "×", "÷"];

export interface Puzzle {
  numbers: number[];
  target: number;
  /** One way to do it, a line for each move. */
  steps: string[];
}

/** Whole numbers above zero only; null when a move would leave them. */
export function join(a: number, op: Op, b: number): number | null {
  const r = op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : a / b;
  return Number.isInteger(r) && r > 0 && r <= 9999 ? r : null;
}

/** A small repeatable random source (mulberry32) started from the letters of the seed. */
function dice(seed: string) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return (n: number) => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}

/** Plays random moves until they end on a target worth looking for, so every puzzle has an answer. */
export function puzzleFor(seed: string): Puzzle {
  const roll = dice(seed);
  for (;;) {
    const numbers: number[] = [];
    while (numbers.length < 4) {
      const n = 1 + roll(12);
      if (!numbers.includes(n)) numbers.push(n);
    }
    const left = [...numbers], steps: string[] = [], used = new Set<Op>();
    while (left.length > 1) {
      const a = left.splice(roll(left.length), 1)[0], b = left.splice(roll(left.length), 1)[0], op = OPS[roll(4)];
      const r = join(a, op, b);
      // Multiplying or dividing by one is a wasted move.
      if (r === null || r > 200 || ((op === "×" || op === "÷") && (a === 1 || b === 1))) break;
      steps.push(`${a} ${op} ${b} = ${r}`);
      used.add(op);
      left.push(r);
    }
    const target = left[0];
    if (steps.length === 3 && used.size > 1 && (used.has("×") || used.has("÷")) && target > 12 && target < 100 && target !== numbers.reduce((x, y) => x + y)) return { numbers, target, steps };
  }
}
