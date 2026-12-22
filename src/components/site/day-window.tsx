"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { clockText, greetingAt, phaseAt, SLOT_TOOLS, slotAt, type Slot } from "@/lib/day";
import { useProfile } from "@/lib/space";
import { IconTile } from "./icon";
import { Sky } from "./sky";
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
  const name = useProfile()?.name.split(" ")[0];
  const slot = slotAt(time);

  return (
    <div className="day-window" data-phase={phaseAt(time)} data-live={picked === null}>
      <Sky time={time} />

      <div className="day-sill">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-heading text-lg font-semibold">{now === null ? "Hello" : `${greetingAt(time)}${name ? `, ${name}` : ""}`}</p>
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
