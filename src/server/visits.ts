import { puzzleDay } from "@/engines/puzzles/day";
import type { Db } from "./db";
import { no, reply } from "./http";

/**
 * How many visits the site gets, as one number for each day and nothing else: no address, no browser, no page and no
 * number that could tell two visitors apart. A browser remembers by itself that it was counted today.
 */
const PER_MINUTE = 600;
const ROBOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python/i;

export interface Visits { month: string; total: number; days: { day: string; n: number }[]; months: { month: string; n: number }[]; since: string }

export async function visits(db: Db, now: number): Promise<Response> {
  const month = puzzleDay(now).slice(0, 7);
  const days = await db.all<{ day: string; n: number }>("SELECT day, n FROM visits WHERE day LIKE ? ORDER BY day", `${month}-%`);
  const months = await db.all<{ month: string; n: number }>("SELECT substr(day, 1, 7) AS month, SUM(n) AS n FROM visits GROUP BY month ORDER BY month DESC LIMIT 12");
  const [first] = await db.all<{ since: string | null }>("SELECT MIN(day) AS since FROM visits");
  return reply({ month, total: days.reduce((a, d) => a + d.n, 0), days, months, since: first?.since ?? "" } satisfies Visits);
}

export async function addVisit(req: Request, db: Db, now: number): Promise<Response> {
  if (!req.headers.get("origin") || ROBOT.test(req.headers.get("user-agent") ?? "bot")) return no(403, "Only visits of people are counted.");
  const minute = Math.floor(now / 60_000);
  // Above this many in a minute it is a machine, and the rest of that minute is not counted.
  await db.run(
    `INSERT INTO visits (day, n, minute, burst) VALUES (?, 1, ?, 1) ON CONFLICT (day) DO UPDATE SET n = n + 1, burst = CASE WHEN minute = excluded.minute THEN burst + 1 ELSE 1 END, minute = excluded.minute WHERE minute <> excluded.minute OR burst < ${PER_MINUTE}`,
    puzzleDay(now), minute,
  );
  return reply({ ok: true });
}
