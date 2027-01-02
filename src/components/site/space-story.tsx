"use client";

import { toast } from "sonner";
import type { SearchDoc } from "@/lib/search/client";
import { saveRemember, useCounts, useDays, usePast, useRemember } from "@/lib/space";
import { Icon } from "./icon";

const PUZZLES = new Set(["daily-puzzles", "daily-number-puzzle"]);

/** What somebody did here so far, worked out in the browser from what it remembers. */
export function SpaceStory({ docOf, saved, kept }: { docOf?: (slug: string) => SearchDoc | undefined; saved: number; kept: number }) {
  const counts = useCounts(), days = useDays(), past = usePast();
  const used = Object.entries(counts).filter(([s]) => !PUZZLES.has(s)), times = used.reduce((a, [, n]) => a + n, 0);
  const kinds = new Map<string, { hue: number; n: number }>();
  for (const [slug, n] of used) {
    const d = docOf?.(slug);
    if (d) kinds.set(d.categoryName, { hue: d.hue, n: (kinds.get(d.categoryName)?.n ?? 0) + n });
  }
  const top = [...kinds].sort((a, b) => b[1].n - a[1].n).slice(0, 4), most = top[0]?.[1].n ?? 1;
  const stamps = [
    { icon: "Wrench", name: "First tool", how: "Use any tool", done: used.length >= 1 },
    { icon: "Map", name: "Explorer", how: "Use 10 different tools", done: used.length >= 10 },
    { icon: "Shapes", name: "All-rounder", how: "Use tools of 5 kinds", done: kinds.size >= 5 },
    { icon: "CalendarDays", name: "Regular", how: "Visit on 7 days", done: days.length >= 7 },
    { icon: "Star", name: "Collector", how: "Save 5 tools", done: saved >= 5 },
    { icon: "FolderArchive", name: "Keeper", how: "Keep a file", done: kept >= 1 },
    { icon: "Dices", name: "Player", how: "Finish a daily round", done: past.length >= 1 },
    { icon: "Trophy", name: "Ten of ten", how: "Solve all ten puzzles", done: past.some((p) => p.solved === 10) },
  ];
  const got = stamps.filter((s) => s.done).length;
  return (
    <section aria-labelledby="story">
      <h2 id="story" className="mb-3 text-2xl font-semibold">
        Your DailyUse so far
      </h2>
      <div className="story">
        <dl className="story-facts">
          {[
            [used.length, used.length === 1 ? "tool tried" : "tools tried"],
            [times, times === 1 ? "time opened" : "times opened"],
            [days.length, days.length === 1 ? "day here" : days.length === 60 ? "days here, or more" : "days here"],
          ].map(([n, l]) => (
            <div key={l}>
              <dt>{l}</dt>
              <dd className="tabular">{n}</dd>
            </div>
          ))}
        </dl>
        <div className="story-kinds">
          <h3 className="font-heading text-lg font-semibold">What you use it for</h3>
          {top.length ? (
            <ul>
              {top.map(([name, k]) => (
                <li key={name} style={{ "--tile-h": k.hue, "--n": k.n / most } as React.CSSProperties}>
                  <span>{name}</span>
                  <span className="tabular">{k.n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Open a few tools, and this fills up.</p>
          )}
        </div>
        <div className="story-stamps">
          <h3 className="font-heading text-lg font-semibold">
            Stamps, {got} of {stamps.length}
          </h3>
          <ul>
            {stamps.map((s) => (
              <li key={s.name} data-done={s.done || undefined}>
                <span className="stamp" aria-hidden="true">
                  <Icon name={s.icon} className="size-6" />
                </span>
                <b>{s.name}</b>
                <span>
                  {s.how}
                  {s.done && <span className="sr-only">: done</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function RememberSwitch() {
  const on = useRemember() === "yes";
  return (
    <label className="flex cursor-pointer items-start gap-4 rounded-xl border bg-card p-4 has-focus-visible:ring-3 has-focus-visible:ring-ring/60">
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(e) => {
          saveRemember(e.target.checked);
          toast(e.target.checked ? "This browser remembers the tools you use" : "Forgotten, and switched off");
        }}
        className="switch"
      />
      <span>
        <b className="block font-medium">Remember the tools I use</b>
        <span className="text-sm text-muted-foreground">For suggestions and stamps. It stays in this browser. Switching it off also forgets what was remembered.</span>
      </span>
    </label>
  );
}
