"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { clockText, greetingAt, phaseAt, skyBody, SLOT_TOOLS, slotAt, type Slot } from "@/lib/day";
import { IconTile } from "./icon";
import type { ToolLite } from "./tool-lite";

const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
const everyMinute = (cb: () => void) => {
  const id = setInterval(cb, 20_000);
  return () => clearInterval(id);
};

/**
 * The home page's window: the sky at the visitor's own time, with tools for that part of the day on the sill.
 * Moving the slider shows another time. The server renders sunrise; the sun then climbs to its real place once.
 */
export function DayWindow({ tools }: { tools: Record<Slot, ToolLite[]> }) {
  const now = useSyncExternalStore(everyMinute, nowMinutes, () => null);
  const [picked, setPicked] = useState<number | null>(null);
  const time = picked ?? now ?? 375;
  const slot = slotAt(time);
  const { body, x, y } = skyBody(time);

  return (
    <div className="day-window" data-phase={phaseAt(time)} data-live={picked === null}>
      <div className="day-sky" aria-hidden="true">
        <div className="day-stars" />
        {/* The outer box moves sideways and the inner one up, so together they follow the arc. */}
        <div key={body} className="day-track" style={{ transform: `translateX(${x * 100}%)` }}>
          <div className="day-climb" style={{ transform: `translateY(${-y * 100}%)` }}>
            <span className={body === "sun" ? "day-sun" : "day-moon"} />
          </div>
        </div>
        <div className="day-cloud" />
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="day-hills">
          <path d="M0 62C70 22 130 26 200 58s140 34 200-8v70H0Z" className="day-hill-far" />
          <path d="M0 92c60-26 120-30 190-8s140 22 210-10v46H0Z" className="day-hill-near" />
        </svg>
      </div>

      <div className="day-sill">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-heading text-lg font-semibold">{now === null ? "Hello" : greetingAt(time)}</p>
          <p className="text-sm tabular text-muted-foreground">{now === null ? "" : clockText(time)}</p>
        </div>
        <input
          type="range"
          min={0}
          max={1439}
          step={15}
          value={time}
          onChange={(e) => setPicked(Number(e.target.value))}
          aria-label="Time of day"
          aria-valuetext={clockText(time)}
          className="day-range"
        />
        <div className="mt-2 flex min-h-5 items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>{SLOT_TOOLS[slot].title}</p>
          {picked !== null && (
            <button type="button" onClick={() => setPicked(null)} className="underline underline-offset-2 hover:text-foreground">
              Back to now
            </button>
          )}
        </div>
        <ul key={slot} className="day-tools mt-2 grid grid-cols-2 gap-1.5">
          {tools[slot].map((t) => (
            <li key={t.slug}>
              <Link href={`/${t.slug}`} className="tool-row h-full items-center p-2" style={{ "--tile-h": t.hue } as React.CSSProperties}>
                <IconTile name={t.icon} hue={t.hue} />
                <span className="line-clamp-2 text-[0.8125rem] leading-tight font-medium">{t.name.replace(/ Calculator.*| \(.*/, "")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
