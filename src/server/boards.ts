import { dailySet, PER_DAY, puzzleDay, weekStart, WRONG_MS } from "@/engines/puzzles/daily";
import { check } from "@/engines/puzzles/make";
import { isCharacter } from "@/lib/cast";
import { publicName } from "@/lib/public-name";
import { confirm, menu, pay } from "./coffee";
import type { Db } from "./db";
import { fromElsewhere, hex, isId, jsonOf, no, reply } from "./http";
import { addVisit, visits } from "./visits";

/**
 * Everything that DailyUse keeps on a server: the puzzle leaderboard, the supporters' shelf and the number of visits a
 * day. It knows nothing about Next.js, so the same function can answer on any host (docs/DEPLOY.md).
 *
 * What the leaderboard keeps: the name and picture a player chose to show, how many puzzles, and the time. Players are
 * told apart by a random number made in their browser, and only its fingerprint is stored. Rows go after two weeks.
 */
const DAY = 86_400_000, KEEP_DAYS = 14, TOP = 20;
/** A round has to be finished within this time. */
const ROUND_MS = 3 * 3_600_000;
/** Nobody reads and answers a puzzle faster than this on average. */
const LEAST_MS = 1_500;
const PER_MINUTE = 300;

export interface Row { name: string; face: string; solved: number; ms: number; days?: number; you?: boolean }
export interface Boards { day: string; today: Row[]; week: Row[]; you: { today?: Row & { rank: number }; week?: Row & { rank: number } }; players: { today: number; week: number } }
export interface Supporter { name: string; message: string; coffee: string; at: number }

const fingerprint = async (id: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`dailyuse player ${id}`)));

/** The server-only settings it reads. */
export type Env = Readonly<Record<string, string | undefined>>;

export async function handleBoards(req: Request, path: string, db: Db | null, now = Date.now(), env: Env = process.env): Promise<Response> {
  const route = `${req.method} ${path}`;
  const known = ["GET board", "POST board/start", "POST board/finish", "POST board/remove", "GET supporters", "GET coffee", "POST coffee/pay", "POST stripe", "POST razorpay", "GET visits", "POST visits"];
  if (!known.includes(route)) return no(404, "There is nothing here.");
  if (!db) return no(503, "The boards are not open yet.");
  if (route === "POST stripe") return confirm("Stripe", req, db, now, env);
  if (route === "POST razorpay") return confirm("Razorpay", req, db, now, env);
  if (req.method === "POST" && fromElsewhere(req)) return no(403, "Please use the DailyUse page.");
  if (route === "GET board") return board(req, db, now);
  if (route === "GET visits") return visits(db, now);
  if (route === "POST visits") return addVisit(req, db, now);
  if (route === "GET coffee") return menu(env);
  if (route === "GET supporters") return reply({ supporters: await db.all<Supporter>("SELECT name, message, coffee, at FROM supporters WHERE paid = 1 AND shown = 1 ORDER BY at DESC LIMIT 24") });
  const body = await jsonOf(req);
  if (!body) return no(400, "That request could not be read.");
  if (route === "POST coffee/pay") return pay(req, body, db, now, env);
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
