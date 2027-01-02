/** Random and fun generators (crypto-random): coins, lottery numbers, dates, colours, letters, Secret Santa,
 * round-robin schedules and playing cards. Merged by ./text.ts. */
import type { FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";

const on = (v: string | undefined) => v === "true";
const numF = (id: string, label: string, def: number, min: number, max: number): FieldDef => ({ id, label, kind: "number", default: String(def), min, max, step: 1 });
const toggle = (id: string, label: string, def = false): FieldDef => ({ id, label, kind: "toggle", default: String(def) });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const clampInt = (v: string | undefined, lo: number, hi: number, d: number) => Math.min(hi, Math.max(lo, Math.round(Number(v)) || d));

/** Unbiased integer in [0, n) from the browser's cryptographic generator (rejection sampling). */
export function randInt(n: number): number {
  if (n <= 1) return 0;
  const lim = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  for (;;) { crypto.getRandomValues(buf); if (buf[0] < lim) return buf[0] % n; }
}
export function shuffle<T>(a: readonly T[]): T[] {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) { const j = randInt(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
/** Secret Santa: a random derangement (nobody draws themselves), avoiding listed pairs where possible. */
export function secretSanta(names: string[], avoid: [string, string][] = []): [string, string][] | null {
  const bad = (g: string, r: string) => g === r || avoid.some(([a, b]) => (a === g && b === r) || (a === r && b === g));
  for (let tries = 0; tries < 2000; tries++) {
    const order = shuffle(names);
    // A single cycle through a shuffled order guarantees nobody gets themselves.
    const pairs = order.map((g, i) => [g, order[(i + 1) % order.length]] as [string, string]);
    if (!pairs.some(([g, r]) => bad(g, r))) return pairs;
  }
  return null;
}
/** Round-robin rounds by the circle method; odd counts get a "bye". */
export function roundRobin(teams: string[]): [string, string][][] {
  const t = teams.length % 2 ? [...teams, "— bye —"] : [...teams];
  const n = t.length, rounds: [string, string][][] = [];
  const rot = t.slice(1);
  for (let r = 0; r < n - 1; r++) {
    const cur = [t[0], ...rot];
    const games: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) games.push(r % 2 && i === 0 ? [cur[n - 1 - i], cur[i]] : [cur[i], cur[n - 1 - i]]);
    rounds.push(games);
    rot.unshift(rot.pop()!);
  }
  return rounds;
}

const names = (t: string) => [...new Set(t.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean))];
const SUITS = ["♠", "♥", "♦", "♣"], RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

export const TEXT_CONFIGS_6: Record<string, TextConfig> = {
  "fun.coin-flip": {
    input: null, regenerate: true,
    fields: [numF("n", "How many coins", 1, 1, 1000)],
    outputLabel: "Result",
    run: (_t, v) => {
      const n = clampInt(v.n, 1, 1000, 1);
      const flips = Array.from({ length: n }, () => (randInt(2) ? "Heads" : "Tails"));
      const heads = flips.filter((f) => f === "Heads").length;
      return { output: n === 1 ? `🪙 ${flips[0]}` : flips.map((f) => (f === "Heads" ? "H" : "T")).join(" "), stats: [{ label: "Heads", value: heads }, { label: "Tails", value: n - heads }, ...(n > 1 ? [{ label: "Heads %", value: `${((heads / n) * 100).toFixed(1)}%` }] : [])] };
    },
  },
  "fun.lottery-numbers": {
    input: null, regenerate: true,
    fields: [numF("pick", "Numbers per ticket", 6, 1, 20), numF("max", "From 1 to", 49, 2, 100), numF("bonus", "Bonus numbers", 0, 0, 5), numF("bmax", "Bonus from 1 to", 10, 2, 100), numF("tickets", "Tickets", 3, 1, 50)],
    outputLabel: "Tickets", mono: true,
    run: (_t, v) => {
      const [p, m, b, bm, k] = [clampInt(v.pick, 1, 20, 6), clampInt(v.max, 2, 100, 49), clampInt(v.bonus, 0, 5, 0), clampInt(v.bmax, 2, 100, 10), clampInt(v.tickets, 1, 50, 3)];
      if (p > m) return { error: "You can't pick more numbers than the range holds." };
      const pickSet = (count: number, max: number) => shuffle(Array.from({ length: max }, (_, i) => i + 1)).slice(0, count).sort((x, y) => x - y);
      const lines = Array.from({ length: k }, (_, i) => `${String(i + 1).padStart(2)}: ${pickSet(p, m).map((x) => String(x).padStart(2, "0")).join(" ")}${b ? `  + ${pickSet(Math.min(b, bm), bm).map((x) => String(x).padStart(2, "0")).join(" ")}` : ""}`);
      let odds = 1; for (let i = 0; i < p; i++) odds = (odds * (m - i)) / (i + 1);
      return { output: lines.join("\n"), note: `Every combination is equally likely: about 1 in ${Math.round(odds).toLocaleString("en-US")} for the main numbers. Just for fun; this can't improve your chances.` };
    },
  },
  "fun.random-date": {
    input: null, regenerate: true,
    fields: [{ id: "from", label: "From", kind: "date", default: "2000-01-01" }, { id: "to", label: "To", kind: "date", default: "2030-12-31" }, numF("n", "How many", 5, 1, 500), toggle("weekdays", "Weekdays only"), toggle("sort", "Sort", true)],
    outputLabel: "Dates (YYYY-MM-DD)",
    run: (_t, v) => {
      const a = Date.parse(`${v.from}T00:00:00Z`), b = Date.parse(`${v.to}T00:00:00Z`);
      if (!(a <= b)) return { error: "The start date must be before the end date." };
      const days = Math.round((b - a) / 864e5) + 1, n = clampInt(v.n, 1, 500, 5);
      const out: Date[] = [];
      for (let guard = 0; out.length < n && guard < n * 50; guard++) {
        const d = new Date(a + randInt(days) * 864e5);
        if (on(v.weekdays) && (d.getUTCDay() === 0 || d.getUTCDay() === 6)) continue;
        out.push(d);
      }
      if (on(v.sort)) out.sort((x, y) => +x - +y);
      return { output: out.map((d) => `${d.toISOString().slice(0, 10)}  ${d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}`).join("\n") };
    },
  },
  "fun.random-color": {
    input: null, regenerate: true,
    fields: [numF("n", "How many", 6, 1, 100), select("style", "Style", [["any", "Any colour"], ["pastel", "Pastel"], ["vivid", "Vivid"], ["dark", "Dark"], ["gray", "Greys"]])],
    outputLabel: "Colours (HEX)", mono: true,
    run: (_t, v) => {
      const n = clampInt(v.n, 1, 100, 6);
      const hsl = (h: number, s: number, l: number) => {
        s /= 100; l /= 100;
        const k = (x: number) => (x + h / 30) % 12, a = s * Math.min(l, 1 - l);
        const f = (x: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(x) - 3, 9 - k(x), 1))));
        return `#${[f(0), f(8), f(4)].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
      };
      const pick = () => {
        const h = randInt(360);
        switch (v.style) {
          case "pastel": return hsl(h, 60 + randInt(30), 80 + randInt(10));
          case "vivid": return hsl(h, 85 + randInt(15), 45 + randInt(15));
          case "dark": return hsl(h, 40 + randInt(40), 12 + randInt(18));
          case "gray": return hsl(0, 0, 10 + randInt(80));
          default: return `#${Array.from({ length: 3 }, () => randInt(256).toString(16).padStart(2, "0")).join("")}`;
        }
      };
      return { output: Array.from({ length: n }, pick).join("\n") };
    },
  },
  "fun.random-letter": {
    input: null, regenerate: true,
    fields: [numF("n", "How many", 1, 1, 500), select("set", "Letters", [["upper", "A–Z"], ["lower", "a–z"], ["vowels", "Vowels"], ["consonants", "Consonants"], ["hindi", "Hindi vowels and consonants (अ–ह)"]]), toggle("unique", "No repeats")],
    outputLabel: "Letters",
    run: (_t, v) => {
      const sets: Record<string, string> = { upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", lower: "abcdefghijklmnopqrstuvwxyz", vowels: "AEIOU", consonants: "BCDFGHJKLMNPQRSTVWXYZ", hindi: "अआइईउऊएऐओऔकखगघचछजझटठडढणतथदधनपफबभमयरलवशषसह" };
      const pool = [...(sets[v.set] ?? sets.upper)];
      const n = clampInt(v.n, 1, 500, 1);
      if (on(v.unique) && n > pool.length) return { error: `Only ${pool.length} different letters in this set.` };
      const out = on(v.unique) ? shuffle(pool).slice(0, n) : Array.from({ length: n }, () => pool[randInt(pool.length)]);
      return { output: out.join(" ") };
    },
  },
  "fun.secret-santa": {
    input: { label: "Names (one per line)", sample: "Asha\nBen\nChen\nDiego\nEmma\nFarah" },
    second: { label: "Pairs who shouldn't draw each other (optional, e.g. couples: Asha - Ben)", placeholder: "Asha - Ben" },
    regenerate: true,
    outputLabel: "Who gives to whom",
    run: (t, _v, s) => {
      const ppl = names(t);
      if (ppl.length < 3) return { note: "Add at least three names." };
      const avoid = s.split(/\r?\n/).map((l) => l.split(/\s*[-–,&]\s*/).map((x) => x.trim())).filter((p) => p.length === 2 && p[0] && p[1]) as [string, string][];
      const pairs = secretSanta(ppl, avoid);
      if (!pairs) return { error: "Couldn't find a draw that respects all the exclusions. Remove one." };
      return { output: pairs.map(([g, r]) => `${g} → ${r}`).join("\n"), stats: [{ label: "People", value: ppl.length }], note: "Nobody draws themselves and the draw forms one loop. Send each person only their own line so it stays secret." };
    },
  },
  "fun.round-robin": {
    input: { label: "Teams or players (one per line)", sample: "Tigers\nLions\nEagles\nSharks\nWolves" },
    fields: [toggle("shuffle", "Shuffle the order first"), toggle("double", "Home and away (play twice)")],
    regenerate: true,
    outputLabel: "Fixtures",
    run: (t, v) => {
      let teams = names(t);
      if (teams.length < 2) return { note: "Add at least two teams." };
      if (teams.length > 64) return { error: "Up to 64 teams." };
      if (on(v.shuffle)) teams = shuffle(teams);
      let rounds = roundRobin(teams);
      if (on(v.double)) rounds = [...rounds, ...rounds.map((r) => r.map(([a, b]) => [b, a] as [string, string]))];
      const games = rounds.flat().filter(([a, b]) => !a.includes("bye") && !b.includes("bye")).length;
      return { output: rounds.map((r, i) => `Round ${i + 1}\n${r.map(([a, b]) => (a.includes("bye") ? `  ${b} rests` : b.includes("bye") ? `  ${a} rests` : `  ${a} vs ${b}`)).join("\n")}`).join("\n\n"), stats: [{ label: "Rounds", value: rounds.length }, { label: "Matches", value: games }] };
    },
  },
  "fun.card-draw": {
    input: null, regenerate: true,
    fields: [numF("n", "Cards to draw", 5, 1, 54), toggle("jokers", "Include two jokers"), numF("decks", "Decks", 1, 1, 8)],
    outputLabel: "Your cards",
    run: (_t, v) => {
      const decks = clampInt(v.decks, 1, 8, 1);
      const deck = Array.from({ length: decks }, () => [...SUITS.flatMap((s) => RANKS.map((r) => `${r}${s}`)), ...(on(v.jokers) ? ["🃏", "🃏"] : [])]).flat();
      const n = clampInt(v.n, 1, deck.length, 5);
      return { output: shuffle(deck).slice(0, n).join("  "), stats: [{ label: "Cards left", value: deck.length - n }] };
    },
  },
};
