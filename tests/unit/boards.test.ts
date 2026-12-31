// @vitest-environment node
import { createHmac } from "node:crypto";
import { readdirSync, existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { dailySet, puzzleDay, WRONG_MS } from "@/engines/puzzles/daily";
import { check, make, type Puzzle } from "@/engines/puzzles/make";
import { FIXED_PAGES, isPage } from "@/lib/pages";
import { isRude, publicMessage, publicName } from "@/lib/public-name";
import { handleBoards, type Boards } from "@/server/boards";
import { SCHEMA, type Db } from "@/server/db";

const NOW = Date.UTC(2027, 0, 6, 12), DAY = 86_400_000, SECRET = "whsec_test_only";
let db: Db;
beforeEach(() => {
  const d = new DatabaseSync(":memory:");
  for (const s of SCHEMA) d.exec(s);
  db = { all: async <T,>(q: string, ...a: (string | number | null)[]) => d.prepare(q).all(...a) as T[], run: async (q, ...a) => Number(d.prepare(q).run(...a).changes) };
});
const id = (n: number) => n.toString(16).padStart(32, "0");
async function ask(path: string, body?: unknown, now = NOW, headers: Record<string, string> = {}) {
  const r = await handleBoards(new Request(`http://site.test/api/${path}`, body === undefined ? { headers } : { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }), path, db, now, SECRET);
  return { status: r.status, body: (await r.json()) as Record<string, unknown> };
}

/** The answer string of a puzzle; the boards that need a search are solved by trying. */
function solve(p: Puzzle): string {
  switch (p.kind) {
    case "choice": case "spot": return String(p.answer);
    case "letters": case "vowels": case "sudoku": case "code": return p.answer;
    case "lights": for (let m = 0; m < 512; m++) { const s = [...Array(9).keys()].filter((i) => m & (1 << i)).join(""); if (s && check(p, s)) return s; } break;
    case "number": {
      const go = (left: number[], moves: string[]): string | null => {
        if (left.length === 1) return check(p, moves.join(";")) ? moves.join(";") : null;
        for (let i = 0; i < left.length; i++) for (let j = 0; j < left.length; j++) if (i !== j) for (const op of ["+", "−", "×", "÷"]) {
          const a = left[i], b = left[j], c = op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : a / b;
          if (!Number.isInteger(c) || c < 0) continue;
          const r = go([...left.filter((_, k) => k !== i && k !== j), c], [...moves, `${a} ${op} ${b}`]);
          if (r) return r;
        }
        return null;
      };
      const r = go(p.numbers, []);
      if (r) return r;
    }
  }
  throw new Error(`no answer for ${p.type}`);
}
const answersOf = (day: string) => dailySet(day).map(solve);
async function play(n: number, name: string, ms: number, { now = NOW, skip = 0, wrong = 0 } = {}) {
  await ask("board/start", { id: id(n), name, face: "owl" }, now);
  const day = puzzleDay(now), answers = answersOf(day).map((a, i) => (i < skip ? "" : a));
  return ask("board/finish", { id: id(n), day, answers, wrong }, now + ms);
}

describe("leaderboard", () => {
  it("ranks by puzzles solved, then by time with ten seconds for each wrong answer", async () => {
    expect((await play(1, "Asha", 90_000)).body).toEqual({ solved: 10, ms: 90_000 });
    expect((await play(2, "Bo", 85_000, { wrong: 1 })).body).toEqual({ solved: 10, ms: 85_000 + WRONG_MS });
    await play(3, "Quick", 30_000, { skip: 1 });
    const b = (await ask("board", undefined, NOW + 100_000, { "x-player": id(2) })).body as unknown as Boards;
    expect(b.today.map((r) => r.name)).toEqual(["Asha", "Bo", "Quick"]);
    expect(b.you.today).toMatchObject({ rank: 2, you: true });
    expect(b.players).toEqual({ today: 3, week: 3 });
    expect(JSON.stringify(b)).not.toMatch(/player":|[0-9a-f]{32}/);
  });
  it("adds up the week from Monday, and keeps last week out", async () => {
    await play(1, "Old", 60_000, { now: NOW - 4 * DAY });
    await play(1, "Asha", 60_000, { now: NOW - DAY });
    await play(1, "Asha K", 70_000);
    const b = (await ask("board", undefined, NOW + 100_000)).body as unknown as Boards;
    expect(b.week).toEqual([{ name: "Asha K", face: "owl", solved: 20, ms: 130_000, days: 2 }]);
  });
  it("uses its own clock and answers, and counts a day once", async () => {
    await ask("board/start", { id: id(1), name: "Asha", face: "owl" });
    const day = puzzleDay(NOW), answers = answersOf(day);
    expect((await ask("board/finish", { id: id(1), day, answers, wrong: 0, ms: 1, solved: 10 }, NOW + 5_000)).status).toBe(400);
    expect((await ask("board/start", { id: id(1), name: "Asha", face: "owl" }, NOW + 50_000)).body.started).toBe(NOW);
    expect((await ask("board/finish", { id: id(1), day, answers: answers.map(() => "nonsense"), wrong: 0 }, NOW + 60_000)).status).toBe(400);
    expect((await ask("board/finish", { id: id(1), day, answers, wrong: 0 }, NOW + 60_000)).body.ms).toBe(60_000);
    expect((await ask("board/finish", { id: id(1), day, answers, wrong: 0 }, NOW + 61_000)).status).toBe(409);
    expect((await ask("board/start", { id: id(1), name: "Asha", face: "owl" }, NOW + 62_000)).status).toBe(409);
  });
  it("refuses rounds that were not started, too old, or from another day", async () => {
    const day = puzzleDay(NOW), answers = answersOf(day);
    expect((await ask("board/finish", { id: id(9), day, answers, wrong: 0 })).status).toBe(404);
    await ask("board/start", { id: id(1), name: "Asha", face: "owl" });
    expect((await ask("board/finish", { id: id(1), day, answers, wrong: 0 }, NOW + 4 * 3_600_000)).status).toBe(410);
    expect((await ask("board/finish", { id: id(1), day: "2020-01-01", answers, wrong: 0 })).status).toBe(400);
  });
  it("refuses odd requests", async () => {
    for (const bad of ["", "[]", "null", "{", { id: "x" }, { id: id(1) + "' OR 1=1" }, "x".repeat(9000)]) expect((await ask("board/start", bad)).status).toBe(400);
    expect((await ask("board/start", { id: id(1), name: "A" }, NOW, { "content-type": "text/plain" })).status).toBe(400);
    expect((await ask("board/start", { id: id(1), name: "A" }, NOW, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await ask("board/start", { id: id(1), name: "A" }, NOW, { origin: "https://evil.test", host: "site.test" })).status).toBe(403);
    expect((await ask("secret")).status).toBe(404);
    for (const wrong of [-1, 1.5, "1", 1e9, null]) expect((await ask("board/finish", { id: id(1), day: puzzleDay(NOW), answers: Array(10).fill(""), wrong })).status).toBe(400);
  });
  it("forgets a player who asks, and everyone after two weeks", async () => {
    await play(1, "Asha", 60_000);
    await ask("board/remove", { id: id(1) });
    expect(await db.all("SELECT * FROM plays")).toEqual([]);
    await play(2, "Bo", 60_000);
    await play(3, "Cy", 60_000, { now: NOW + 15 * DAY });
    expect((await db.all<{ name: string }>("SELECT name FROM plays")).map((r) => r.name)).toEqual(["Cy"]);
  });
  it("slows down a flood", async () => {
    for (let i = 0; i < 300; i++) await ask("board/start", { id: id(i), name: "Asha", face: "" });
    expect((await ask("board/start", { id: id(999), name: "Asha" })).status).toBe(429);
    expect((await ask("board/start", { id: id(999), name: "Asha" }, NOW + 61_000)).status).toBe(200);
  });
  it("is closed without a database", async () => {
    expect((await handleBoards(new Request("http://site.test/api/board"), "board", null)).status).toBe(503);
  });
});

describe("supporters", () => {
  const sign = (text: string, at = NOW, secret = SECRET) => `t=${Math.floor(at / 1000)},v1=${createHmac("sha256", secret).update(`${Math.floor(at / 1000)}.${text}`).digest("hex")}`;
  const paid = (ref: string, status = "paid", type = "checkout.session.completed") => JSON.stringify({ type, data: { object: { payment_status: status, client_reference_id: ref } } });
  const shelf = async () => (await ask("supporters")).body.supporters as { name: string }[];
  it("shows a note only after Stripe has signed for it", async () => {
    const ref = (await ask("supporters/note", { coffee: "chai", name: "Asha", message: "Thank you!" })).body.ref as string;
    expect(await shelf()).toEqual([]);
    for (const h of ["", "t=1,v1=00", sign(paid(ref), NOW, "other"), sign(paid(ref), NOW - 3_600_000), sign(paid(ref) + " ")]) expect((await ask("stripe", paid(ref), NOW, { "stripe-signature": h })).status).toBe(400);
    await ask("stripe", paid(ref, "unpaid"), NOW, { "stripe-signature": sign(paid(ref, "unpaid")) });
    expect(await shelf()).toEqual([]);
    expect((await ask("stripe", paid(ref), NOW, { "stripe-signature": sign(paid(ref)) })).status).toBe(200);
    expect(await shelf()).toEqual([{ name: "Asha", message: "Thank you!", coffee: "chai", at: NOW }]);
  });
  it("refuses links, rude words and unknown coffees, and forgets unpaid notes", async () => {
    for (const x of [{ coffee: "tea" }, { coffee: "chai", message: "see www.spam.test" }, { coffee: "chai", message: "sh1t" }, { coffee: "chai", name: "f u c k" }]) expect((await ask("supporters/note", x)).status).toBe(400);
    await ask("supporters/note", { coffee: "chai" });
    await ask("supporters/note", { coffee: "pot" }, NOW + 3 * DAY);
    expect(await db.all("SELECT coffee, name FROM supporters")).toEqual([{ coffee: "pot", name: "Someone kind" }]);
  });
});

describe("names that others see", () => {
  it("keeps real names of any language", () => {
    for (const n of ["Asha", "José", "O’Neil", "रोहित", "李雷", "Anne-Marie", "Scunthorpe Sam", "Dickens", "Classic Cass", "Kumar 7", "Shital", "Nazia", "Slutsky", "Madara"]) expect(publicName(n), n).toBe(n);
  });
  it("cleans or refuses the rest", () => {
    expect(publicName("  <b>Asha</b>  ")).toBe("bAshab");
    expect(publicName("A\u202eB\u0000")).toBe("AB");
    for (const n of ["", "   ", "123", "fuck", "F.u.c.k", "sh1t", "x.com", 5, null, "a".repeat(300)]) expect(publicName(n)).toBeNull();
    expect(publicName("a".repeat(50))).toHaveLength(20);
    expect(publicMessage("one\n\ntwo\u202e  three")).toBe("one two three");
    expect(isRude("A class act from Essex, assessed and passed")).toBe(false);
  });
});

describe("pages", () => {
  it("knows every page, so that anything else is a real 404", () => {
    const folders = readdirSync("src/app", { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(`src/app/${d.name}/page.tsx`) && !d.name.startsWith("[")).map((d) => d.name);
    expect([...FIXED_PAGES].sort()).toEqual(folders.sort());
    expect(["/", "/tools", "/merge-pdf", "/nope", "/constructor", "/__proto__"].map(isPage)).toEqual([true, true, true, false, false, false]);
  });
  it("can make every kind of puzzle", () => expect(make("numbers", 0).kind).toBe("number"));
});
