// @vitest-environment node
import { createHmac } from "node:crypto";
import { readdirSync, existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dailySet, puzzleDay, WRONG_MS } from "@/engines/puzzles/daily";
import { check, make, type Puzzle } from "@/engines/puzzles/make";
import { CURRENCIES, guessCurrency, money, priceOf, readAmount } from "@/lib/money";
import { FIXED_PAGES, isPage } from "@/lib/pages";
import { isRude, publicMessage, publicName } from "@/lib/public-name";
import { handleBoards, type Boards, type Env } from "@/server/boards";
import type { Visits } from "@/server/visits";
import { SCHEMA, type Db } from "@/server/db";

const NOW = Date.UTC(2027, 0, 6, 12), DAY = 86_400_000, SECRET = "whsec_test_only", ENV: Env = { STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_SECRET_KEY: "sk_test_only" };
let db: Db;
beforeEach(() => {
  const d = new DatabaseSync(":memory:");
  for (const s of SCHEMA) d.exec(s);
  db = { all: async <T,>(q: string, ...a: (string | number | null)[]) => d.prepare(q).all(...a) as T[], run: async (q, ...a) => Number(d.prepare(q).run(...a).changes) };
});
const id = (n: number) => n.toString(16).padStart(32, "0");
async function ask(path: string, body?: unknown, now = NOW, headers: Record<string, string> = {}, env = ENV) {
  const r = await handleBoards(new Request(`http://site.test/api/${path}`, body === undefined ? { headers } : { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }), path, db, now, env);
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
  /** Stands in for Stripe and keeps what it was asked. */
  let asked: { url: string; auth: string; form: URLSearchParams }[] = [], answer: () => Response = () => Response.json({ url: "https://checkout.stripe.com/c/pay/x" });
  beforeEach(() => {
    asked = [];
    answer = () => Response.json({ url: "https://checkout.stripe.com/c/pay/x" });
    vi.stubGlobal("fetch", async (url: string, o: { headers: Record<string, string>; body: string }) => (asked.push({ url, auth: o.headers.Authorization, form: new URLSearchParams(o.body) }), answer()));
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => (vi.unstubAllGlobals(), vi.restoreAllMocks()));
  const buy = (x: object, now = NOW, env = ENV) => ask("coffee/pay", { coffee: "chai", currency: "INR", ...x }, now, { origin: "http://site.test", host: "site.test" }, env);

  it("shows a note only after Stripe has signed for it", async () => {
    expect((await buy({ name: "Asha", message: "Thank you!" })).body).toEqual({ url: "https://checkout.stripe.com/c/pay/x" });
    const ref = asked[0].form.get("client_reference_id")!;
    expect(await shelf()).toEqual([]);
    for (const h of ["", "t=1,v1=00", sign(paid(ref), NOW, "other"), sign(paid(ref), NOW - 3_600_000), sign(paid(ref) + " ")]) expect((await ask("stripe", paid(ref), NOW, { "stripe-signature": h })).status).toBe(400);
    await ask("stripe", paid(ref, "unpaid"), NOW, { "stripe-signature": sign(paid(ref, "unpaid")) });
    expect(await shelf()).toEqual([]);
    expect((await ask("stripe", paid(ref), NOW, { "stripe-signature": sign(paid(ref)) })).status).toBe(200);
    expect(await shelf()).toEqual([{ name: "Asha", message: "Thank you!", coffee: "chai", at: NOW }]);
  });
  it("sets the price itself, in the smallest part of each currency", async () => {
    await buy({ amount: "1", price: 1 });
    await buy({ coffee: "pot", currency: "JPY" });
    await buy({ coffee: "own", currency: "USD", amount: "7.50" });
    expect(asked.map((a) => [a.form.get("line_items[0][price_data][unit_amount]"), a.form.get("line_items[0][price_data][currency]"), a.form.get("billing_address_collection")])).toEqual([["4900", "inr", "auto"], ["1800", "jpy", "required"], ["750", "usd", "required"]]);
    expect(asked[0]).toMatchObject({ url: "https://api.stripe.com/v1/checkout/sessions", auth: "Bearer sk_test_only" });
    expect(asked[0].form.get("success_url")).toBe("http://site.test/coffee?paid");
  });
  it("refuses links, rude words, unknown cups, odd amounts and other currencies", async () => {
    for (const x of [{ coffee: "tea" }, { message: "see www.spam.test" }, { message: "sh1t" }, { name: "f u c k" }, { currency: "XXX" }, { currency: "toString" }, ...["", "0", "-5", "1e3", "48", "50001", "9.999", 100, null].map((amount) => ({ coffee: "own", amount }))])
      expect((await buy(x)).status, JSON.stringify(x)).toBe(400);
    expect((await buy({ currency: "USD" }, NOW, { ...ENV, STRIPE_CURRENCIES: "inr" })).status).toBe(400);
    expect(asked).toEqual([]);
  });
  it("says so when Stripe doesn't answer well, and forgets the note", async () => {
    for (const a of [() => Response.json({ error: { type: "x" } }, { status: 402 }), () => Response.json({ url: "https://evil.test/" }), () => new Response("?"), () => { throw new TypeError("offline"); }]) {
      answer = a;
      const r = await buy({});
      expect(r.status).toBe(502);
      expect(JSON.stringify(r.body)).not.toContain("sk_test");
    }
    expect(await db.all("SELECT * FROM supporters")).toEqual([]);
  });
  it("forgets unpaid notes, and is closed without a key", async () => {
    await buy({});
    await buy({ coffee: "pot" }, NOW + 3 * DAY);
    expect(await db.all("SELECT coffee, name FROM supporters")).toEqual([{ coffee: "pot", name: "Someone kind" }]);
    expect((await ask("coffee")).body).toMatchObject({ open: true, currencies: CURRENCIES });
    expect((await ask("coffee", undefined, NOW, {}, { ...ENV, STRIPE_CURRENCIES: "usd, inr, nope" })).body).toEqual({ open: true, currencies: ["INR", "USD"], tills: { INR: "Stripe", USD: "Stripe" } });
    expect((await ask("coffee", undefined, NOW, {}, {})).body).toEqual({ open: false, currencies: CURRENCIES, tills: {} });
    expect((await buy({}, NOW, {})).status).toBe(503);
  });

  describe("through Razorpay", () => {
    const RAZOR: Env = { RAZORPAY_KEY_ID: "rzp_test_id", RAZORPAY_KEY_SECRET: "rzp_secret", RAZORPAY_WEBHOOK_SECRET: "hook_secret" };
    const told = (ref: string, status = "paid", event = "payment_link.paid") => JSON.stringify({ event, payload: { payment_link: { entity: { status, reference_id: ref } } } });
    const seal = (text: string, secret = "hook_secret") => ({ "x-razorpay-signature": createHmac("sha256", secret).update(text).digest("hex") });
    let sent: { url: string; auth: string; body: Record<string, unknown> }[] = [];
    beforeEach(() => {
      sent = [];
      answer = () => Response.json({ short_url: "https://rzp.io/rzp/x" });
      vi.stubGlobal("fetch", async (url: string, o: { headers: Record<string, string>; body: string }) => (sent.push({ url, auth: o.headers.Authorization, body: url.includes("razorpay") ? JSON.parse(o.body) : {} }), answer()));
    });
    it("takes rupees, and leaves the other currencies to Stripe", async () => {
      expect((await ask("coffee", undefined, NOW, {}, RAZOR)).body).toEqual({ open: true, currencies: ["INR"], tills: { INR: "Razorpay" } });
      const both = (await ask("coffee", undefined, NOW, {}, { ...ENV, ...RAZOR })).body as { currencies: string[]; tills: Record<string, string> };
      expect([both.currencies, both.tills.INR, both.tills.USD]).toEqual([CURRENCIES, "Razorpay", "Stripe"]);
      expect(((await ask("coffee", undefined, NOW, {}, { ...RAZOR, RAZORPAY_CURRENCIES: "INR USD" })).body as typeof both).currencies).toEqual(["INR", "USD"]);
      expect((await ask("coffee", undefined, NOW, {}, { RAZORPAY_KEY_ID: "rzp_test_id" })).body).toMatchObject({ open: false });
      expect((await buy({ currency: "USD" }, NOW, RAZOR)).status).toBe(400);
      expect(sent).toEqual([]);
    });
    it("asks for a payment page with its own price, and shows the note only after a signed message", async () => {
      expect((await buy({ name: "Asha", amount: "1" }, NOW, RAZOR)).body).toEqual({ url: "https://rzp.io/rzp/x" });
      expect(sent[0]).toMatchObject({ url: "https://api.razorpay.com/v1/payment_links", auth: `Basic ${btoa("rzp_test_id:rzp_secret")}`, body: { amount: 4900, currency: "INR", callback_url: "http://site.test/coffee?paid=1", callback_method: "get" } });
      const ref = sent[0].body.reference_id as string, hook = async (text: string, head: Record<string, string>, env = RAZOR) => (await ask("razorpay", text, NOW, head, env)).status;
      expect(ref).toMatch(/^[0-9a-f]{32}$/);
      for (const h of [{}, { "x-razorpay-signature": "00" }, seal(told(ref), "other"), seal(told(ref), "rzp_secret"), seal(`${told(ref)} `)]) expect(await hook(told(ref), h)).toBe(400);
      expect(await hook(told(ref), seal(told(ref)), { ...RAZOR, RAZORPAY_WEBHOOK_SECRET: "" })).toBe(503);
      for (const t of [told(ref, "created"), told(ref, "paid", "payment_link.expired"), told("nobody"), "null", "{}"]) expect(await hook(t, seal(t))).toBe(200);
      expect(await shelf()).toEqual([]);
      expect(await hook(told(ref), seal(told(ref)))).toBe(200);
      expect(await shelf()).toEqual([{ name: "Asha", message: "", coffee: "chai", at: NOW }]);
    });
    it("sends nobody to a strange address", async () => {
      for (const a of [() => Response.json({ short_url: "https://evil.test/" }), () => Response.json({ error: { code: "BAD_REQUEST_ERROR" } }, { status: 400 })]) {
        answer = a;
        expect((await buy({}, NOW, RAZOR)).status).toBe(502);
      }
      expect(await db.all("SELECT * FROM supporters")).toEqual([]);
    });
  });
});

describe("money", () => {
  it("guesses the currency from where the clock is", () => {
    const at: [string, string[], string][] = [["Asia/Calcutta", ["en-US"], "INR"], ["Asia/Kolkata", [], "INR"], ["Europe/Berlin", ["en-US"], "EUR"], ["Europe/London", [], "GBP"], ["America/New_York", ["en-IN"], "USD"], ["America/Toronto", [], "CAD"], ["Asia/Tokyo", ["ja"], "JPY"], ["UTC", ["en", "en-IN"], "INR"], ["UTC", ["de-DE"], "EUR"], ["", [], "USD"], ["Africa/Lagos", ["en-GB"], "USD"]];
    for (const [zone, languages, c] of at) expect(guessCurrency(zone, languages), zone).toBe(c);
  });
  it("reads typed amounts and writes prices", () => {
    expect(["250", "1,500", " 99.50 ", "1,00,000", "12,5", "1.2.3", "abc", "250.555"].map((t) => readAmount(t, "INR"))).toEqual([250, 1500, 99.5, null, null, null, null, null]);
    expect(["4,50", "4,5", "1,000", "4,", "4,5,6"].map((t) => readAmount(t, "ZAR"))).toEqual([null, null, 1000, null, null]);
    expect(["4,50", "4,5", "12"].map((t) => readAmount(t, "EUR"))).toEqual([4.5, 4.5, 12]);
    expect(readAmount("10,000", "INR")).toBe(10_000);
    expect(readAmount("300.5", "JPY")).toBeNull();
    expect([money(499, "INR"), money(7.5, "USD"), money(1800, "JPY")]).toEqual(["₹499", "$7.50", "¥1,800"]);
  });
  it("has rising prices within the limits for every currency", () => {
    for (const c of CURRENCIES) {
      const p = (["chai", "filter", "cappuccino", "pot"] as const).map((id) => priceOf(id, c));
      expect([...p].sort((a, b) => a - b), c).toEqual(p);
      for (const x of p) expect(readAmount(String(x), c), c).toBe(x);
    }
  });
});

describe("visits", () => {
  const person = { origin: "http://site.test", host: "site.test", "user-agent": "Mozilla/5.0 Firefox/140.0" };
  const visit = (now = NOW, headers: Record<string, string> = person) => ask("visits", {}, now, headers);
  it("counts days and months, and keeps nothing else", async () => {
    await visit(NOW - 10 * DAY);
    await visit(NOW - DAY);
    await visit();
    await visit(NOW + 60_000);
    expect((await ask("visits")).body as unknown as Visits).toEqual({ month: "2027-01", total: 3, days: [{ day: "2027-01-05", n: 1 }, { day: "2027-01-06", n: 2 }], months: [{ month: "2027-01", n: 3 }, { month: "2026-12", n: 1 }], since: "2026-12-27" });
    expect(Object.keys((await db.all<object>("SELECT * FROM visits"))[0]).sort()).toEqual(["burst", "day", "minute", "n"]);
  });
  it("leaves out robots, other websites and floods", async () => {
    expect((await visit(NOW, { ...person, "user-agent": "Googlebot/2.1" })).status).toBe(403);
    expect((await visit(NOW, { ...person, origin: "https://evil.test" })).status).toBe(403);
    expect((await visit(NOW, { "user-agent": "Mozilla/5.0" })).status).toBe(403);
    for (let i = 0; i < 650; i++) await visit();
    expect((await ask("visits")).body.total).toBe(600);
    await visit(NOW + 60_000);
    expect((await ask("visits")).body.total).toBe(601);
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
