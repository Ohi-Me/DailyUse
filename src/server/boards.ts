import { dailySet, PER_DAY, puzzleDay, weekStart, WRONG_MS } from "@/engines/puzzles/daily";
import { check } from "@/engines/puzzles/make";
import { isCharacter } from "@/lib/cast";
import { hasLink, isRude, publicMessage, publicName } from "@/lib/public-name";
import { COFFEE_IDS } from "@/lib/site";
import type { Db } from "./db";

/**
 * The only part of DailyUse that keeps something for other people to see: the puzzle leaderboard and the supporters'
 * shelf. It knows nothing about Next.js, so the same function can answer on any host (docs/DEPLOY.md).
 *
 * What the leaderboard keeps: the name and picture a player chose to show, how many puzzles, and the time. Players are
 * told apart by a random number made in their browser, and only its fingerprint is stored. Rows go after two weeks.
 */
const DAY = 86_400_000, KEEP_DAYS = 14, TOP = 20;
/** A round has to be finished within this time. */
const ROUND_MS = 3 * 3_600_000;
/** Nobody reads and answers a puzzle faster than this on average. */
const LEAST_MS = 1_500;
const PER_MINUTE = 300, NOTES_PER_MINUTE = 30;

export interface Row { name: string; face: string; solved: number; ms: number; days?: number; you?: boolean }
export interface Boards { day: string; today: Row[]; week: Row[]; you: { today?: Row & { rank: number }; week?: Row & { rank: number } }; players: { today: number; week: number } }
export interface Supporter { name: string; message: string; coffee: string; at: number }

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const no = (status: number, error: string) => reply({ error }, status);
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const fingerprint = async (id: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`dailyuse player ${id}`)));
const isId = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f]{32}$/.test(x);

/** Reads at most `limit` bytes, whatever the sender says about the length. */
async function textOf(req: Request, limit: number): Promise<string | null> {
  const reader = req.body?.getReader();
  if (!reader) return "";
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return new TextDecoder().decode(all);
}
async function jsonOf(req: Request): Promise<Record<string, unknown> | null> {
  if (!/^application\/json\b/i.test(req.headers.get("content-type") ?? "")) return null;
  const text = await textOf(req, 6_000);
  try {
    const x: unknown = JSON.parse(text ?? "");
    return typeof x === "object" && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
/** Browsers say where a request comes from; other websites may not write to the boards. */
function fromElsewhere(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return true;
  const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export async function handleBoards(req: Request, path: string, db: Db | null, now = Date.now(), secret = process.env.STRIPE_WEBHOOK_SECRET ?? ""): Promise<Response> {
  const route = `${req.method} ${path}`;
  const known = ["GET board", "POST board/start", "POST board/finish", "POST board/remove", "GET supporters", "POST supporters/note", "POST stripe"];
  if (!known.includes(route)) return no(404, "There is nothing here.");
  if (!db) return no(503, "The boards are not open yet.");
  if (route === "POST stripe") return stripe(req, db, now, secret);
  if (req.method === "POST" && fromElsewhere(req)) return no(403, "Please use the DailyUse page.");
  if (route === "GET board") return board(req, db, now);
  if (route === "GET supporters") return reply({ supporters: await db.all<Supporter>("SELECT name, message, coffee, at FROM supporters WHERE paid = 1 AND shown = 1 ORDER BY at DESC LIMIT 24") });
  const body = await jsonOf(req);
  if (!body) return no(400, "That request could not be read.");
  if (route === "POST supporters/note") return note(body, db, now);
  if (!isId(body.id)) return no(400, "That request could not be read.");
  const player = await fingerprint(body.id);
  if (route === "POST board/start") return start(body, player, db, now);
  if (route === "POST board/finish") return finish(body, player, db, now);
  await db.run("DELETE FROM plays WHERE player = ?", player);
  return reply({ ok: true });
}

async function start(body: Record<string, unknown>, player: string, db: Db, now: number) {
  const day = puzzleDay(now), name = publicName(body.name);
  if (!name) return no(400, "That name can’t be shown. Use letters, and up to 20 of them.");
  const face = typeof body.face === "string" && isCharacter(body.face) ? body.face : "";
  const [mine] = await db.all<{ started: number; solved: number | null }>("SELECT started, solved FROM plays WHERE day = ? AND player = ?", day, player);
  if (mine) {
    // The first start counts, so starting again does not give a fresh clock.
    if (mine.solved !== null) return no(409, "You have already played today.");
    if (now - mine.started > ROUND_MS) return no(410, "Your round for the board has run out. You can still play for fun.");
    return reply({ day, started: mine.started, now });
  }
  const [busy] = await db.all<{ n: number }>("SELECT COUNT(*) AS n FROM plays WHERE day = ? AND started > ?", day, now - 60_000);
  if (busy.n >= PER_MINUTE) return no(429, "Too many people are starting right now. Try again in a minute.");
  await db.run("DELETE FROM plays WHERE day < ?", puzzleDay(now - KEEP_DAYS * DAY));
  await db.run("INSERT INTO plays (day, player, name, face, started) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING", day, player, name, face, now);
  return reply({ day, started: now, now });
}

async function finish(body: Record<string, unknown>, player: string, db: Db, now: number) {
  const { day, answers, wrong } = body;
  if (day !== puzzleDay(now) && day !== puzzleDay(now - DAY)) return no(400, "That day is over.");
  if (!Array.isArray(answers) || answers.length !== PER_DAY || !answers.every((a) => typeof a === "string" && a.length <= 80) || !Number.isInteger(wrong) || (wrong as number) < 0 || (wrong as number) > 999)
    return no(400, "That request could not be read.");
  const [mine] = await db.all<{ started: number; solved: number | null }>("SELECT started, solved FROM plays WHERE day = ? AND player = ?", day, player);
  if (!mine) return no(404, "This round was not started for the board.");
  if (mine.solved !== null) return no(409, "You have already played today.");
  const spent = now - mine.started;
  if (spent > ROUND_MS) return no(410, "This round took too long for the board.");
  const solved = dailySet(day).filter((p, i) => check(p, answers[i])).length;
  if (!solved) return no(400, "Solve at least one puzzle to get on the board.");
  if (spent < solved * LEAST_MS) return no(400, "That was faster than anyone can read.");
  // The server's own clock counts, and every wrong answer adds to it.
  const ms = spent + (wrong as number) * WRONG_MS;
  const done = await db.run("UPDATE plays SET solved = ?, ms = ? WHERE day = ? AND player = ? AND solved IS NULL", solved, ms, day, player);
  return done ? reply({ solved, ms }) : no(409, "You have already played today.");
}

const TODAY = "SELECT player, name, face, solved, ms, 1 AS days FROM plays WHERE day = ? AND solved IS NOT NULL";
// SQLite takes the other columns from the row that holds the MAX, so a player shows their newest name.
const WEEK = "SELECT player, name, face, SUM(solved) AS solved, SUM(ms) AS ms, COUNT(*) AS days, MAX(day) AS last FROM plays WHERE day >= ? AND day <= ? AND solved IS NOT NULL GROUP BY player";
type Full = Row & { player: string; days: number };

async function board(req: Request, db: Db, now: number) {
  const day = puzzleDay(now), id = req.headers.get("x-player"), me = isId(id) ? await fingerprint(id) : "";
  const strip = (r: Full): Row => ({ name: r.name, face: r.face, solved: r.solved, ms: r.ms, days: r.days, ...(r.player === me ? { you: true } : {}) });
  async function one(sql: string, ...args: string[]) {
    const top = await db.all<Full>(`SELECT * FROM (${sql}) ORDER BY solved DESC, ms ASC, player LIMIT ${TOP}`, ...args);
    const [{ n }] = await db.all<{ n: number }>(`SELECT COUNT(*) AS n FROM (${sql})`, ...args);
    let you: (Row & { rank: number }) | undefined;
    if (me) {
      const [mine] = await db.all<Full>(`SELECT * FROM (${sql}) WHERE player = ?`, ...args, me);
      if (mine) {
        const [{ n: ahead }] = await db.all<{ n: number }>(`SELECT COUNT(*) AS n FROM (${sql}) WHERE solved > ? OR (solved = ? AND (ms < ? OR (ms = ? AND player < ?)))`, ...args, mine.solved, mine.solved, mine.ms, mine.ms, me);
        you = { ...strip(mine), rank: ahead + 1 };
      }
    }
    return { rows: top.map(strip), n, you };
  }
  const today = await one(TODAY, day), week = await one(WEEK, weekStart(day), day);
  return reply({ day, today: today.rows, week: week.rows, you: { today: today.you, week: week.you }, players: { today: today.n, week: week.n } } satisfies Boards);
}

/** Someone wrote a name and a message and is about to pay. It is shown only once Stripe says that they did. */
async function note(body: Record<string, unknown>, db: Db, now: number) {
  const coffee = typeof body.coffee === "string" && (COFFEE_IDS as readonly string[]).includes(body.coffee) ? body.coffee : null;
  if (!coffee) return no(400, "Pick a coffee first.");
  const wanted = typeof body.name === "string" ? body.name.trim() : "", name = wanted ? publicName(wanted) : "Someone kind";
  if (!name) return no(400, "That name can’t be shown. Use letters, and up to 20 of them.");
  const message = publicMessage(body.message);
  if (isRude(message) || hasLink(message)) return no(400, "Please leave out links and rude words.");
  const [busy] = await db.all<{ n: number }>("SELECT COUNT(*) AS n FROM supporters WHERE paid = 0 AND at > ?", now - 60_000);
  if (busy.n >= NOTES_PER_MINUTE) return no(429, "It is busy at the counter. Try again in a minute.");
  await db.run("DELETE FROM supporters WHERE paid = 0 AND at < ?", now - 2 * DAY);
  const ref = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  await db.run("INSERT INTO supporters (id, name, message, coffee, at) VALUES (?, ?, ?, ?, ?)", ref, name, message, coffee, now);
  return reply({ ref });
}

/** Checks Stripe's signature: an HMAC over the time and the exact text, not older than five minutes. */
export async function signedByStripe(text: string, header: string, secret: string, now: number): Promise<boolean> {
  const parts = header.split(",").map((p) => p.trim().split("=")), t = parts.find(([k]) => k === "t")?.[1] ?? "";
  if (!secret || !/^\d{1,12}$/.test(t) || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  for (const [k, v] of parts) {
    if (k !== "v1" || !/^[0-9a-f]{64}$/.test(v ?? "")) continue;
    if (await crypto.subtle.verify("HMAC", key, Uint8Array.from(v.match(/../g)!, (h) => parseInt(h, 16)), new TextEncoder().encode(`${t}.${text}`))) return true;
  }
  return false;
}

async function stripe(req: Request, db: Db, now: number, secret: string) {
  if (!secret) return no(503, "Payments are not connected.");
  const text = await textOf(req, 200_000);
  if (text === null || !(await signedByStripe(text, req.headers.get("stripe-signature") ?? "", secret, now))) return no(400, "Not signed by Stripe.");
  let event: { type?: unknown; data?: { object?: { payment_status?: unknown; client_reference_id?: unknown } } };
  try {
    event = JSON.parse(text);
  } catch {
    return no(400, "Not readable.");
  }
  const session = event?.data?.object;
  if ((event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") && session?.payment_status === "paid" && isId(session.client_reference_id))
    await db.run("UPDATE supporters SET paid = 1, at = ? WHERE id = ? AND paid = 0", now, session.client_reference_id);
  return reply({ received: true });
}
