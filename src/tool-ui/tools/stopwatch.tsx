"use client";

import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "../parts/controls";
import { fmtDuration, useKey, useNow, useTitle } from "../parts/live";

interface State { startedAt: number | null; banked: number; laps: number[] }

/** Stopwatch with laps. Time comes from Date.now() differences, so it stays right even if the tab sleeps. */
export default function Stopwatch() {
  const [s, setS] = useState<State>({ startedAt: null, banked: 0, laps: [] });
  const running = s.startedAt != null;
  const now = useNow(31, running);
  const elapsed = s.banked + (running && now ? Math.max(0, now - s.startedAt!) : 0);
  useTitle(running ? `${fmtDuration(elapsed)} · Stopwatch` : null);

  const toggle = () => setS((p) => (p.startedAt != null ? { ...p, banked: p.banked + Date.now() - p.startedAt, startedAt: null } : { ...p, startedAt: Date.now() }));
  const lap = () => setS((p) => (p.startedAt == null ? p : { ...p, laps: [...p.laps, p.banked + Date.now() - p.startedAt] }));
  const reset = () => setS({ startedAt: null, banked: 0, laps: [] });
  useKey((e) => {
    if (e.key === " ") { e.preventDefault(); toggle(); }
    else if (e.key.toLowerCase() === "l") lap();
    else if (e.key.toLowerCase() === "r" && !running) reset();
  });

  const splits = s.laps.map((t, i) => t - (s.laps[i - 1] ?? 0));
  const fastest = splits.length > 1 ? splits.indexOf(Math.min(...splits)) : -1;
  const slowest = splits.length > 1 ? splits.indexOf(Math.max(...splits)) : -1;
  const csv = ["Lap,Lap time,Total", ...s.laps.map((t, i) => `${i + 1},${fmtDuration(splits[i], true)},${fmtDuration(t, true)}`)].join("\n");

  return (
    <div className="space-y-5">
      <output aria-label="Elapsed time" className="block rounded-2xl border bg-muted/50 py-8 text-center font-mono text-5xl font-semibold tabular sm:text-7xl">
        {fmtDuration(elapsed, true)}
      </output>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="lg" onClick={toggle} className="min-w-32">
          {running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          {running ? "Pause" : elapsed ? "Resume" : "Start"}
        </Button>
        <Button size="lg" variant="outline" onClick={lap} disabled={!running}>
          <Flag aria-hidden="true" /> Lap
        </Button>
        <Button size="lg" variant="outline" onClick={reset} disabled={running || !elapsed}>
          <RotateCcw aria-hidden="true" /> Reset
        </Button>
      </div>
      <p className="text-center text-xs text-muted-foreground">Keyboard: Space start/pause · L lap · R reset</p>
      {s.laps.length > 0 && (
        <div className="space-y-2">
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm tabular">
              <thead className="bg-muted text-left">
                <tr><th className="px-3 py-2">Lap</th><th className="px-3 py-2">Lap time</th><th className="px-3 py-2">Total</th><th className="px-3 py-2"><span className="sr-only">Note</span></th></tr>
              </thead>
              <tbody>
                {s.laps.map((_, k) => s.laps.length - 1 - k).map((i) => (
                  <tr key={i} className="border-t">
                    <td className="px-3 py-1.5">{i + 1}</td>
                    <td className="px-3 py-1.5 font-mono">{fmtDuration(splits[i], true)}</td>
                    <td className="px-3 py-1.5 font-mono">{fmtDuration(s.laps[i], true)}</td>
                    <td className="px-3 py-1.5 text-xs">{i === fastest ? <span className="text-success">Fastest</span> : i === slowest ? <span className="text-danger">Slowest</span> : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <CopyButton text={csv} label="Copy laps (CSV)" />
        </div>
      )}
    </div>
  );
}
