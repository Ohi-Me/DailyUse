import { join, puzzleFor, type Op } from "@/engines/calc/number-puzzle";
import { CAPITALS, LINKS, ODD_ONES, RIDDLES, SCRAMBLES, VOWELS } from "./bank";

/** What the player has to do. Every kind has its own board, and its own way of writing an answer down (see `check`). */
export type Puzzle = { type: TypeId; ask: string; why: string } & (
  | { kind: "number"; numbers: number[]; target: number }
  | { kind: "choice"; options: string[]; answer: number; clues?: string[] }
  | { kind: "letters"; letters: string[]; answer: string }
  | { kind: "vowels"; answer: string }
  | { kind: "spot"; size: number; shape: number; turn: number; odd: { turn: number; flip: boolean }; answer: number }
  | { kind: "lights"; lit: number; least: number }
  | { kind: "sudoku"; given: string; answer: string }
  | { kind: "code"; clues: { guess: string; place: number; other: number }[]; answer: string }
);

/** `count` is how many different ones there are; days walk through all of them before one comes back. */
export const TYPES = [
  { id: "numbers", name: "Make the number", count: 100, hue: 285 },
  { id: "scramble", name: "Mixed-up word", count: SCRAMBLES.length, hue: 60 },
  { id: "vowels", name: "Missing vowels", count: VOWELS.length, hue: 340 },
  { id: "riddle", name: "Riddle", count: RIDDLES.length, hue: 155 },
  { id: "odd", name: "Odd one out", count: ODD_ONES.length, hue: 25 },
  { id: "links", name: "One word fits all", count: LINKS.length, hue: 200 },
  { id: "world", name: "Around the world", count: 0, hue: 230 },
  { id: "next", name: "What comes next", count: 100, hue: 85 },
  { id: "order", name: "Who is where", count: 100, hue: 315 },
  { id: "spot", name: "Sharp eyes", count: 100, hue: 175 },
  { id: "lights", name: "Lights on", count: 100, hue: 75 },
  { id: "sudoku", name: "Tiny sudoku", count: 100, hue: 255 },
  { id: "code", name: "Crack the code", count: 100, hue: 5 },
] as const;
export type TypeId = (typeof TYPES)[number]["id"];

const COUNTRIES = CAPITALS.flatMap((part, i) => part.map(([country, capital]) => ({ country, capital, part: i })));
export const countOf = (id: TypeId) => (id === "world" ? COUNTRIES.length * 2 : TYPES.find((t) => t.id === id)!.count);
export const TOTAL = TYPES.reduce((n, t) => n + countOf(t.id), 0);

export type Roll = (n: number) => number;
/** A small repeatable random source (mulberry32) started from a seed, so that every browser and the server make the same puzzle. */
export function dice(seed: string): Roll {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return (n) => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}
export function shuffled<T>(list: readonly T[], roll: Roll): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function choice(right: string, wrong: readonly string[], roll: Roll) {
  const options = shuffled([right, ...wrong], roll);
  return { kind: "choice" as const, options, answer: options.indexOf(right) };
}
function mixed(word: string, roll: Roll): string[] {
  for (;;) {
    const letters = shuffled([...word], roll);
    if (letters.join("") !== word) return letters;
  }
}
const big = (w: string) => w[0].toUpperCase() + w.slice(1);

/* ---- numbers in a row */
const RULES: ((r: Roll) => { row: number[]; why: string })[] = [
  (r) => { const a = 2 + r(20), d = 3 + r(9); return { row: walk(a, (x) => x + d), why: `Add ${d} each time.` }; },
  (r) => { const d = 3 + r(6), a = 70 + r(30); return { row: walk(a, (x) => x - d), why: `Take away ${d} each time.` }; },
  (r) => { const a = 2 + r(6), k = 2 + r(2); return { row: walk(a, (x) => x * k), why: `Multiply by ${k} each time.` }; },
  (r) => { const a = 1 + r(12), d = 1 + r(4); return { row: walk(a, (x, i) => x + d + i), why: `The step grows by one each time: ${d}, ${d + 1}, ${d + 2} and so on.` }; },
  (r) => { const a = 3 + r(15), p = 2 + r(5), q = p + 2 + r(5); return { row: walk(a, (x, i) => x + (i % 2 ? q : p)), why: `Add ${p}, then ${q}, and repeat.` }; },
  (r) => { const a = 1 + r(4), b = a + 1 + r(5), row = [a, b]; while (row.length < 6) row.push(row[row.length - 1] + row[row.length - 2]); return { row, why: "Each number is the two before it added together." }; },
  (r) => { const s = 2 + r(5), c = r(6); return { row: Array.from({ length: 6 }, (_, i) => (s + i) ** 2 + c), why: c ? `Square numbers with ${c} added.` : "Square numbers." }; },
  (r) => { const a = 1 + r(5), c = 1 + r(3); return { row: walk(a, (x) => x * 2 + c), why: `Double it and add ${c}.` }; },
  (r) => { const a = 2 + r(8), d = 2 + r(4), b = 40 + r(20), e = 2 + r(5); return { row: [a, b, a + d, b - e, a + 2 * d, b - 2 * e], why: `Two rows take turns. One adds ${d}, the other takes away ${e}.` }; },
  (r) => { const a = 3 + r(6), d = 2 + r(3); return { row: walk(a, (x, i) => (i % 2 ? x - d : x * 2)), why: `Double it, then take away ${d}, and repeat.` }; },
];
function walk(a: number, step: (x: number, i: number) => number) {
  const row = [a];
  while (row.length < 6) row.push(step(row[row.length - 1], row.length - 1));
  return row;
}

/** Ten different rows from each rule. */
let rows: { row: number[]; why: string }[] | undefined;
function rowAt(n: number) {
  rows ??= RULES.flatMap((rule, k) => {
    const found = new Map<string, { row: number[]; why: string }>();
    for (let i = 0; found.size < 10; i++) {
      const x = rule(dice(`row ${k} ${i}`));
      if (Math.min(...x.row) > 0) found.set(x.row.join(), x);
    }
    return [...found.values()];
  });
  return rows[n];
}

/* ---- four people in an order */
const PEOPLE = ["Asha", "Ben", "Chen", "Dina", "Emil", "Farah", "Goran", "Hana", "Imran", "Juno", "Kofi", "Lena", "Mina", "Noor", "Omar", "Priya"];
const PLACES = ["first", "second", "third", "last"];
const SCENES = [
  { set: "Four friends ran a race.", before: (a: string, b: string) => `${a} finished before ${b}.`, next: (a: string, b: string) => `${b} finished right after ${a}.`, not: (a: string, p: string) => `${a} did not finish ${p}.`, ask: (p: string) => `Who finished ${p}?` },
  { set: "Four people wait in a queue.", before: (a: string, b: string) => `${a} is somewhere ahead of ${b}.`, next: (a: string, b: string) => `${b} is right behind ${a}.`, not: (a: string, p: string) => `${a} is not ${p}.`, ask: (p: string) => `Who is ${p} in the queue?` },
  { set: "Four people arrived at a party, one by one.", before: (a: string, b: string) => `${a} arrived earlier than ${b}.`, next: (a: string, b: string) => `${b} was the next to arrive after ${a}.`, not: (a: string, p: string) => `${a} did not arrive ${p}.`, ask: (p: string) => `Who arrived ${p}?` },
];
const ORDERS = [0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3].flatMap((b) => [0, 1, 2, 3].flatMap((c) => (new Set([a, b, c]).size < 3 ? [] : [[a, b, c, 6 - a - b - c]]))));

export interface OrderClue { say: string; fits: (order: number[]) => boolean }
/** `order[i]` is the place of person i. Clues are added until one order is left, then those that aren't needed are dropped. */
function ordering(roll: Roll) {
  const names = shuffled(PEOPLE, roll).slice(0, 4), true_ = ORDERS[roll(24)], scene = SCENES[roll(SCENES.length)];
  const all: OrderClue[] = [];
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      if (true_[a] < true_[b]) all.push({ say: scene.before(names[a], names[b]), fits: (o) => o[a] < o[b] });
      if (true_[a] + 1 === true_[b]) all.push({ say: scene.next(names[a], names[b]), fits: (o) => o[a] + 1 === o[b] });
    }
    for (let p = 0; p < 4; p++) if (true_[a] !== p) all.push({ say: scene.not(names[a], PLACES[p]), fits: (o) => o[a] !== p });
  }
  const left = (cs: OrderClue[]) => ORDERS.filter((o) => cs.every((c) => c.fits(o))).length;
  let clues: OrderClue[] = [];
  for (const c of shuffled(all, roll)) {
    if (left([...clues, c]) < left(clues)) clues.push(c);
    if (left(clues) === 1) break;
  }
  for (const c of [...clues]) if (left(clues.filter((x) => x !== c)) === 1) clues = clues.filter((x) => x !== c);
  const place = roll(4), who = names[true_.indexOf(place)];
  return { set: scene.set, ask: scene.ask(PLACES[place]), clues: clues.map((c) => c.say), names, who, full: [0, 1, 2, 3].map((p) => names[true_.indexOf(p)]) };
}

/* ---- lights: pressing a window switches it and the ones beside, above and below it */
export const press = (lit: number, i: number) => {
  for (let k = 0; k < 9; k++) if (k === i || (Math.abs((k % 3) - (i % 3)) + Math.abs(Math.floor(k / 3) - Math.floor(i / 3)) === 1)) lit ^= 1 << k;
  return lit;
};
export const ALL_LIT = 511;
const pressesOf = (set: number) => Array.from({ length: 9 }, (_, i) => i).filter((i) => set & (1 << i));

/* ---- sudoku with four rows */
const peers = (i: number, k: number) => i !== k && ((i >> 2) === (k >> 2) || i % 4 === k % 4 || ((i >> 3) === (k >> 3) && ((i % 4) >> 1) === ((k % 4) >> 1)));
export function sudokuAnswers(given: string, stop = 2): string[] {
  const at = given.indexOf(".");
  if (at < 0) return [given];
  const out: string[] = [];
  for (const d of "1234") {
    if ([...given].some((c, k) => c === d && peers(at, k))) continue;
    out.push(...sudokuAnswers(given.slice(0, at) + d + given.slice(at + 1), stop - out.length));
    if (out.length >= stop) break;
  }
  return out;
}
function sudoku(roll: Roll) {
  let start = "................";
  for (const i of [0, 1, 4]) start = start.slice(0, i) + shuffled("1234".split("").filter((d) => ![...start].some((c, k) => c === d && peers(i, k))), roll)[0] + start.slice(i + 1);
  const all = sudokuAnswers(start, 99), answer = all[roll(all.length)];
  let given = answer;
  for (const i of shuffled(Array.from({ length: 16 }, (_, k) => k), roll)) {
    const less = given.slice(0, i) + "." + given.slice(i + 1);
    if ([...less].filter((c) => c !== ".").length >= 5 && sudokuAnswers(less).length === 1) given = less;
  }
  return { given, answer };
}

/* ---- a code of three different digits */
export function marks(code: string, guess: string) {
  const place = [...guess].filter((d, i) => code[i] === d).length;
  return { place, other: [...guess].filter((d) => code.includes(d)).length - place };
}
export const CODES = Array.from({ length: 1000 }, (_, i) => String(i).padStart(3, "0")).filter((c) => new Set(c).size === 3);
function code(roll: Roll) {
  for (;;) {
    const answer = CODES[roll(CODES.length)], clues: { guess: string; place: number; other: number }[] = [];
    let left = CODES;
    while (left.length > 1 && clues.length < 5) {
      const guess = CODES[roll(CODES.length)];
      if (guess === answer) continue;
      const m = marks(answer, guess), next = left.filter((c) => { const x = marks(c, guess); return x.place === m.place && x.other === m.other; });
      // A clue has to help, and must not give the whole answer away by itself.
      if (next.length > left.length * 0.6 || m.place + m.other === 3) continue;
      clues.push({ guess, ...m });
      left = next;
    }
    if (left.length === 1) return { answer, clues };
  }
}

/** The n-th puzzle of a type. The same n always gives the same puzzle. */
export function make(type: TypeId, n: number): Puzzle {
  const roll = dice(`${type} ${n}`);
  switch (type) {
    case "numbers": {
      const { numbers, target, steps } = puzzleFor(`daily ${n}`);
      return { type, kind: "number", ask: `Make ${target}`, why: `${steps.join(", then ")}.`, numbers, target };
    }
    case "scramble": {
      const [clue, answer] = SCRAMBLES[n].split("|");
      return { type, kind: "letters", ask: clue, why: `${big(answer)}.`, letters: mixed(answer, roll), answer };
    }
    case "vowels": {
      const [kind, answer] = VOWELS[n].split("|");
      return { type, kind: "vowels", ask: kind, why: `${big(answer)}.`, answer };
    }
    case "riddle": {
      const [ask, right, ...wrong] = RIDDLES[n].split("|");
      return { type, ask, why: `${right}.`, ...choice(right, wrong, roll) };
    }
    case "odd": {
      const [list, why] = ODD_ONES[n].split("|"), words = list.split(",");
      return { type, ask: "Which one doesn’t belong?", why, ...choice(words[3], words.slice(0, 3), roll) };
    }
    case "links": {
      const [words, answer] = LINKS[n].split("|");
      return { type, kind: "letters", ask: words, why: `${words.split(", ").map((w) => `${w} ${answer}`).join(", ")}.`, letters: mixed(answer, roll), answer };
    }
    case "world": {
      const c = COUNTRIES[n >> 1], near = shuffled(COUNTRIES.filter((x) => x.part === c.part && x !== c), roll).slice(0, 3), why = `${c.capital} is the capital of ${c.country}.`;
      return n % 2
        ? { type, ask: `${c.capital} is the capital of which country?`, why, ...choice(c.country, near.map((x) => x.country), roll) }
        : { type, ask: `What is the capital of ${c.country}?`, why, ...choice(c.capital, near.map((x) => x.capital), roll) };
    }
    case "next": {
      const { row, why } = rowAt(n), right = row[5], wrong = new Set<number>();
      for (const w of shuffled([right + 1, right - 1, right + 2, right - 2, right + 3, right + 10, 2 * row[4] - row[3]], roll)) if (w > 0 && w !== right && wrong.size < 3) wrong.add(w);
      return { type, ask: `${row.slice(0, 5).join(", ")}, …`, why: `${why} So ${right} comes next.`, ...choice(String(right), [...wrong].map(String), roll) };
    }
    case "order": {
      const o = ordering(roll);
      return { type, ask: `${o.set} ${o.ask}`, why: `In order: ${o.full.join(", ")}.`, clues: o.clues, ...choice(o.who, o.names.filter((x) => x !== o.who), roll) };
    }
    case "spot": {
      const size = 4 + (n % 2), turn = roll(4), flip = roll(2) === 0, answer = roll(size * size);
      return { type, kind: "spot", ask: "One tile is not like the others.", why: `Row ${Math.floor(answer / size) + 1}, number ${(answer % size) + 1}.`, size, shape: n % 8, turn, odd: { turn: flip ? turn : (turn + 1 + roll(3)) % 4, flip }, answer };
    }
    case "lights": {
      // Every pattern has exactly one set of presses on a 3 by 3 board, so the n-th set of three to five windows is a new puzzle.
      const sets = shuffled(Array.from({ length: 512 }, (_, i) => i).filter((s) => { const k = pressesOf(s).length; return k >= 3 && k <= 5; }), dice("lights"));
      const keys = pressesOf(sets[n]);
      return { type, kind: "lights", ask: "Light every window.", why: `Press ${keys.map((k) => k + 1).join(", ")}, counting from the top left.`, lit: keys.reduce(press, ALL_LIT), least: keys.length };
    }
    case "sudoku":
      return { type, kind: "sudoku", ask: "1 to 4, once in every row, column and corner box.", why: "Each number is there once in every row, column and box.", ...sudoku(roll) };
    case "code": {
      const c = code(roll);
      return { type, kind: "code", ask: "Three different digits open the lock.", why: `The code is ${c.answer}.`, ...c };
    }
  }
}

/** Replays moves such as "3 × 4" and says whether they use every number and end on the target. */
function plays(numbers: number[], target: number, moves: string): boolean {
  const left = [...numbers];
  const all = moves.split(";");
  if (all.length !== numbers.length - 1) return false;
  for (const m of all) {
    const [a, op, b] = m.split(" ");
    for (const x of [a, b]) {
      const at = left.indexOf(Number(x));
      if (at < 0) return false;
      left.splice(at, 1);
    }
    const r = join(Number(a), op as Op, Number(b));
    if (r === null) return false;
    left.push(r);
  }
  return left[0] === target;
}

/** The one place that decides whether an answer is right. The page and the leaderboard server both use it. */
export function check(p: Puzzle, answer: string): boolean {
  switch (p.kind) {
    case "number":
      return plays(p.numbers, p.target, answer);
    case "choice":
    case "spot":
      return answer === String(p.answer);
    case "lights":
      return /^[0-8]{1,60}$/.test(answer) && [...answer].reduce((lit, i) => press(lit, Number(i)), p.lit) === ALL_LIT;
    default:
      return answer === p.answer;
  }
}
