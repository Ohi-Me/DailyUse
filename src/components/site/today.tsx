"use client";

import Link from "next/link";
import { useToday } from "@/lib/use-minutes";
import { IconTile } from "./icon";
import { DailyPuzzles } from "./daily/daily-puzzles";
import { Leaderboard } from "./daily/leaderboard";
import type { ToolLite } from "./tool-lite";

/** The part of the front page that is different every morning: the date, one tool to meet, and ten puzzles. */
export function Today({ picks, watcher }: { picks: ToolLite[]; watcher?: React.ReactNode }) {
  const day = useToday();
  const date = day ? new Date(`${day}T12:00:00`) : null;
  const say = (o: Intl.DateTimeFormatOptions) => date?.toLocaleDateString("en", o) ?? "\u00a0";
  const tool = date && picks.length ? picks[(date.getDate() - 1) % picks.length] : null;

  return (
    <div className="today">
      <div className="leaf">
        <p className="leaf-top">{say({ weekday: "long" })}</p>
        <p className="leaf-day" key={day}>
          {date?.getDate() ?? "\u00a0"}
        </p>
        <p className="leaf-month">{say({ month: "long", year: "numeric" })}</p>
        <div className="leaf-tool">
          <h3>Tool of the day</h3>
          {tool ? (
            <Link href={`/${tool.slug}`} className="leaf-link">
              <IconTile name={tool.icon} hue={tool.hue} />
              <span className="min-w-0">
                <span className="block font-semibold underline underline-offset-4">{tool.name}</span>
                <span className="line-clamp-2 text-sm opacity-80">{tool.summary}</span>
              </span>
            </Link>
          ) : (
            <span className="block h-16" />
          )}
        </div>
      </div>
      <div className="today-play">
        <h3 className="game-title">Today’s ten puzzles</h3>
        <DailyPuzzles />
        {watcher}
      </div>
      <div className="today-board">
        <Leaderboard compact />
      </div>
    </div>
  );
}
