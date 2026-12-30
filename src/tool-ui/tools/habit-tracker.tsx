"use client";

import { Download, Flame, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "../parts/controls";
import { downloadText, useMounted, useStoredState } from "../parts/live";
import { isDay } from "../parts/shape";

interface Habit { id: string; name: string; days: string[] }

/** Local calendar day as YYYY-MM-DD. */
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const shift = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/** Current streak: consecutive done days ending today (or yesterday, if today isn't ticked yet). */
export function streak(days: Set<string>, today: Date): number {
  let d = days.has(dayKey(today)) ? today : shift(today, -1);
  let n = 0;
  while (days.has(dayKey(d))) { n++; d = shift(d, -1); }
  return n;
}
export function bestStreak(days: string[]): number {
  const sorted = [...new Set(days)].sort();
  let best = 0, run = 0, prev: Date | null = null;
  for (const k of sorted) {
    const d = new Date(`${k}T12:00:00`);
    run = prev && Math.round((d.getTime() - prev.getTime()) / 86_400_000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** Tick habits off each day and watch streaks grow. Everything is stored in this browser only. */
export default function HabitTracker() {
  const mounted = useMounted();
  const [habits, setHabits] = useStoredState<Habit[]>("habits", [], [{ id: "", name: "", days: [isDay] }]);
  const [name, setName] = useState("");
  const [span, setSpan] = useState<"7" | "30">("7");
  if (!mounted) return <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>;
  const today = new Date();
  const days = Array.from({ length: Number(span) }, (_, i) => shift(today, i - Number(span) + 1));
  const toggle = (id: string, k: string) => setHabits((all) => all.map((h) => (h.id === id ? { ...h, days: h.days.includes(k) ? h.days.filter((x) => x !== k) : [...h.days, k] } : h)));
  const add = () => { const n = name.trim(); if (n) { setHabits([...habits, { id: crypto.randomUUID(), name: n.slice(0, 60), days: [] }]); setName(""); } };
  const fmtDay = (d: Date) => new Intl.DateTimeFormat(undefined, { weekday: "narrow" }).format(d);

  return (
    <div className="space-y-4">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <Input aria-label="New habit" value={name} onChange={(e) => setName(e.target.value)} placeholder="Drink 8 glasses of water, read 20 pages, walk 30 min…" />
        <Button type="submit" disabled={!name.trim()}><Plus aria-hidden="true" /> Add habit</Button>
      </form>
      <Segmented label="Days shown" value={span} options={[{ value: "7", label: "Last 7 days" }, { value: "30", label: "Last 30 days" }]} onChange={setSpan} />
      {habits.length === 0 ? (
        <p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">Add a habit to start. Tick a day when you did it; streaks count up automatically.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="px-3 py-2 text-left">Habit</th>
                {days.map((d) => <th key={dayKey(d)} className="px-0.5 py-2 text-center text-xs font-normal text-muted-foreground" title={d.toDateString()}>{span === "7" ? fmtDay(d) : d.getDate()}</th>)}
                <th className="px-3 py-2 text-right">Streak</th>
                <th className="px-1"><span className="sr-only">Delete</span></th>
              </tr>
            </thead>
            <tbody>
              {habits.map((h) => {
                const set = new Set(h.days);
                const s = streak(set, today);
                const done30 = Array.from({ length: 30 }, (_, i) => dayKey(shift(today, -i))).filter((k) => set.has(k)).length;
                return (
                  <tr key={h.id} className="border-t">
                    <td className="px-3 py-2"><p className="font-medium">{h.name}</p><p className="text-xs text-muted-foreground tabular">{Math.round((done30 / 30) * 100)}% of last 30 days · best {bestStreak(h.days)}</p></td>
                    {days.map((d) => {
                      const k = dayKey(d), on = set.has(k);
                      return (
                        <td key={k} className="px-0.5 py-2 text-center">
                          <button type="button" aria-pressed={on} aria-label={`${h.name}, ${d.toDateString()}: ${on ? "done" : "not done"}`} onClick={() => toggle(h.id, k)}
                            className={`size-7 rounded-md border text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${on ? "border-success bg-success text-white" : "hover:bg-muted"} ${k === dayKey(today) ? "ring-1 ring-primary" : ""}`}>
                            {on ? "✓" : ""}
                          </button>
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-right font-semibold tabular"><span className="inline-flex items-center gap-1">{s > 0 && <Flame aria-hidden="true" className="size-4 text-warning" />}{s} {s === 1 ? "day" : "days"}</span></td>
                    <td className="px-1"><Button size="icon-sm" variant="ghost" aria-label={`Delete ${h.name}`} onClick={() => setHabits(habits.filter((x) => x.id !== h.id))}><Trash2 aria-hidden="true" /></Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={!habits.length} onClick={() => downloadText("habits.csv", ["Habit,Date", ...habits.flatMap((h) => [...h.days].sort().map((d) => `"${h.name.replace(/"/g, '""')}",${d}`))].join("\n"), "text/csv;charset=utf-8")}><Download aria-hidden="true" /> Export CSV</Button>
      </div>
      <p className="text-xs text-muted-foreground">Your habits are saved in this browser only. Export them now and then as a backup.</p>
    </div>
  );
}
