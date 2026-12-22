"use client";

import { Download, Printer, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildPeriods, cellColour, resizeCells, subjectColours, subjectCounts, timetableCsv, timetableHtml, WEEK, type Timetable } from "@/engines/text/timetable";
import { Field } from "../parts/controls";
import { downloadText, printHtml, useMounted, useStoredState } from "../parts/live";

const SETUP = { start: "09:00", count: "6", minutes: "45", breakAfter: "3", breakMinutes: "30" };
const periodsFrom = (s: typeof SETUP) => buildPeriods({ start: s.start, count: Number(s.count), minutes: Number(s.minutes), breakAfter: Number(s.breakAfter), breakMinutes: Math.min(180, Math.max(0, Math.round(Number(s.breakMinutes)) || 0)) });
const blank = (): Timetable => { const days = WEEK.slice(0, 6), periods = periodsFrom(SETUP); return { title: "My timetable", days, periods, cells: periods.map(() => days.map(() => "")) }; };
const EXAMPLE = ["Maths", "Physics", "Chemistry", "English", "Computer", "Hindi"];

/** Weekly timetable: set the timings, type the subjects, then print, save as PDF or export CSV. */
export default function TimetableMaker() {
  const mounted = useMounted();
  const [t, setT] = useStoredState<Timetable>("timetable", blank());
  const [setup, setSetup] = useStoredState("timetable-setup", SETUP);
  const [confirming, setConfirming] = useState(false);
  if (!mounted) return <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>;

  const colours = subjectColours(t.cells), counts = subjectCounts(t.cells);
  const change = (p: Partial<typeof SETUP>) => {
    const next = { ...setup, ...p };
    setSetup(next);
    const periods = periodsFrom(next);
    setT((x) => ({ ...x, periods, cells: resizeCells(x, x.days, periods) }));
  };
  const toggleDay = (d: string) => setT((x) => {
    const days = WEEK.filter((w) => (w === d ? !x.days.includes(w) : x.days.includes(w)));
    return days.length ? { ...x, days, cells: resizeCells(x, days, x.periods) } : x;
  });
  const setCell = (p: number, d: number, v: string) => setT((x) => ({ ...x, cells: x.cells.map((r, i) => (i === p ? r.map((c, j) => (j === d ? v : c)) : r)) }));
  const fill = () => setT((x) => ({ ...x, cells: x.periods.map((p, i) => x.days.map((_, d) => (p.breakLabel ? "" : EXAMPLE[(i + d) % EXAMPLE.length]))) }));
  const numField = (k: keyof typeof SETUP, label: string, min: number, max: number) => (
    <Field label={label}>{(id) => <Input id={id} type="number" min={min} max={max} value={setup[k]} onChange={(e) => change({ [k]: e.target.value })} />}</Field>
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Field label="Title" className="sm:col-span-3 lg:col-span-6">{(id) => <Input id={id} value={t.title} placeholder="Class 10-B, Semester 3, Study plan…" onChange={(e) => setT((x) => ({ ...x, title: e.target.value }))} />}</Field>
        <Field label="First period starts">{(id) => <Input id={id} type="time" value={setup.start} onChange={(e) => change({ start: e.target.value })} />}</Field>
        {numField("count", "Periods a day", 1, 14)}
        {numField("minutes", "Minutes each", 5, 240)}
        {numField("breakAfter", "Break after period", 1, 13)}
        {numField("breakMinutes", "Break minutes", 0, 180)}
      </div>
      <div role="group" aria-label="Days" className="flex flex-wrap gap-2">
        {WEEK.map((d) => <Button key={d} size="sm" variant={t.days.includes(d) ? "default" : "outline"} aria-pressed={t.days.includes(d)} onClick={() => toggleDay(d)}>{d}</Button>)}
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-160 border-collapse text-sm">
          <thead><tr className="bg-muted"><th scope="col" className="w-28 p-2 text-left font-medium">Time</th>{t.days.map((d) => <th key={d} scope="col" className="p-2 font-medium">{d}</th>)}</tr></thead>
          <tbody>
            {t.periods.map((p, i) => (
              <tr key={i} className="border-t">
                <th scope="row" className="p-2 text-left text-xs font-medium whitespace-nowrap text-muted-foreground">{p.time}</th>
                {p.breakLabel
                  ? <td colSpan={t.days.length} className="bg-muted/50 p-1 text-center text-xs text-muted-foreground">{p.breakLabel}</td>
                  : t.days.map((d, j) => {
                    const cell = t.cells[i]?.[j] ?? "", bg = cellColour(colours, cell);
                    return (
                      <td key={d} className="border-l p-1">
                        <textarea rows={2} value={cell} aria-label={`${d}, ${p.time}`} onChange={(e) => setCell(i, j, e.target.value)}
                          style={bg ? { background: bg, color: "#111" } : undefined}
                          className="block w-full resize-none rounded-md bg-transparent px-1.5 py-1 text-center text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
                      </td>
                    );
                  })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">Put the subject on the first line and the room or teacher on the second. The same subject always gets the same colour. Saved in this browser.</p>

      {counts.length > 0 && <p className="text-sm"><span className="font-medium">Periods a week:</span> {counts.map(([s, n]) => `${s} ${n}`).join(" · ")}</p>}

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => printHtml(timetableHtml(t))}><Printer aria-hidden="true" /> Print / Save as PDF</Button>
        <Button variant="outline" onClick={() => downloadText(`\ufeff${timetableCsv(t)}`, "timetable.csv", "text/csv")}><Download aria-hidden="true" /> CSV for Excel</Button>
        {counts.length === 0
          ? <Button variant="outline" onClick={fill}>Try an example</Button>
          : confirming
            ? <><Button variant="destructive" onClick={() => { setT((x) => ({ ...x, cells: x.cells.map((r) => r.map(() => "")) })); setConfirming(false); }}>Yes, clear all subjects</Button><Button variant="ghost" onClick={() => setConfirming(false)}>Keep them</Button></>
            : <Button variant="ghost" onClick={() => setConfirming(true)}><RotateCcw aria-hidden="true" /> Clear subjects</Button>}
      </div>
    </div>
  );
}
