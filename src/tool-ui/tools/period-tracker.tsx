"use client";

import { ChevronLeft, ChevronRight, Download, Droplet, Trash2, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addDays, cycleStats, dayPhase, daysBetween, parsePeriodBackup, periodCsv, type PeriodEntry,
} from "@/engines/text/personal";
import { Field, NativeSelect, Stat } from "../parts/controls";
import { downloadText, useMounted, useStoredState } from "../parts/live";
import { isDay, maybe, maybeTexts } from "../parts/shape";

const SYMPTOMS = ["Cramps", "Headache", "Bloating", "Back pain", "Acne", "Mood swings", "Tired", "Tender breasts", "Nausea", "Spotting"];
const PERIODS = [{ start: isDay, end: (x: unknown) => x === undefined || isDay(x), flow: maybe("string"), symptoms: maybeTexts, note: maybe("string") }];
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmt = (d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, opts);
const PHASE_CLASS: Record<string, string> = {
  period: "bg-danger text-white", predicted: "bg-danger-soft text-danger border border-dashed border-danger",
  fertile: "bg-success-soft text-success", ovulation: "bg-success text-white",
};

/** Log periods, see average cycle and period length, and predicted next periods and fertile days. Stored on this device. */
export default function PeriodTracker() {
  const mounted = useMounted();
  const [entries, setEntries] = useStoredState<PeriodEntry[]>("periods", [], PERIODS);
  const [settings, setSettings] = useStoredState<{ fallback: number }>("period-settings", { fallback: 28 });
  const today = mounted ? localDay() : "2000-01-01";
  const [form, setForm] = useState<PeriodEntry>({ start: "", end: "", flow: undefined, symptoms: [], note: "" });
  const [month, setMonth] = useState<string | null>(null);
  const stats = useMemo(() => cycleStats(entries, today, settings.fallback), [entries, today, settings.fallback]);
  if (!mounted) return <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>;

  const sorted = [...entries].sort((a, b) => b.start.localeCompare(a.start));
  const open = sorted.find((e) => !e.end && daysBetween(e.start, today) < 15);
  const save = (e: PeriodEntry) => {
    const clean: PeriodEntry = { start: e.start, end: e.end && e.end >= e.start ? e.end : undefined, flow: e.flow, symptoms: e.symptoms?.length ? e.symptoms : undefined, note: e.note?.trim() || undefined };
    setEntries([...entries.filter((x) => x.start !== clean.start), clean]);
  };
  const add = () => { if (!form.start) return; save(form); setForm({ start: "", end: "", flow: undefined, symptoms: [], note: "" }); };
  const startToday = () => save({ start: today });
  const endToday = () => open && setEntries(entries.map((e) => (e.start === open.start ? { ...e, end: today } : e)));

  // Month grid (Monday first).
  const m = month ?? today.slice(0, 7);
  const first = `${m}-01`;
  const dow = (new Date(`${first}T12:00:00`).getDay() + 6) % 7;
  const daysIn = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate();
  const cells = [...Array(dow).fill(null), ...Array.from({ length: daysIn }, (_, i) => addDays(first, i))];
  const shiftMonth = (n: number) => { const d = new Date(`${first}T12:00:00`); d.setMonth(d.getMonth() + n); setMonth(localDay(d).slice(0, 7)); };
  const next = stats.next[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Button onClick={startToday} disabled={!!open && open.start === today}><Droplet aria-hidden="true" /> My period started today</Button>
        {open && <Button variant="outline" onClick={endToday}>It ended today</Button>}
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Next period" value={next ? (stats.late ? `${stats.late} days late` : `${fmt(next.start)} (in ${daysBetween(today, next.start)} d)`) : "Log a period"} />
        <Stat label="Cycle day" value={stats.cycleDay ?? "–"} />
        <Stat label="Average cycle" value={stats.average ? `${stats.average} days` : `– (using ${settings.fallback})`} />
        <Stat label="Average period" value={stats.periodLength ? `${stats.periodLength} days` : "–"} />
        <Stat label="Fertile window" value={next ? `${fmt(next.fertileFrom)} – ${fmt(next.fertileTo)}` : "–"} />
        <Stat label="Likely ovulation" value={next ? fmt(next.ovulation) : "–"} />
        <Stat label="Shortest / longest" value={stats.shortest ? `${stats.shortest} / ${stats.longest} days` : "–"} />
        <Stat label="Regularity" value={stats.regular == null ? "–" : stats.regular ? "Regular" : "Irregular"} />
      </dl>
      {stats.notes.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">{stats.notes.map((n) => <li key={n}>{n}</li>)}</ul>}

      <section aria-label="Calendar" className="rounded-xl border p-3">
        <div className="mb-2 flex items-center justify-between">
          <Button size="icon-sm" variant="ghost" aria-label="Previous month" onClick={() => shiftMonth(-1)}><ChevronLeft aria-hidden="true" /></Button>
          <h2 className="font-semibold">{fmt(first, { month: "long", year: "numeric" })}</h2>
          <Button size="icon-sm" variant="ghost" aria-label="Next month" onClick={() => shiftMonth(1)}><ChevronRight aria-hidden="true" /></Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-sm">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <div key={d} className="text-xs text-muted-foreground">{d}</div>)}
          {cells.map((d, i) => {
            if (!d) return <div key={`b${i}`} />;
            const p = dayPhase(d, entries, stats);
            return (
              <button key={d} type="button" onClick={() => setForm((f) => ({ ...f, start: d }))} title={p ?? undefined}
                aria-label={`${fmt(d, { day: "numeric", month: "long" })}${p ? `, ${p === "predicted" ? "predicted period" : p}` : ""}. Select to log a period starting this day.`}
                className={`aspect-square rounded-md tabular outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${p ? PHASE_CLASS[p] : "hover:bg-muted"} ${d === today ? "ring-2 ring-primary" : ""}`}>
                {Number(d.slice(8))}
              </button>
            );
          })}
        </div>
        <p className="mt-2 flex flex-wrap gap-3 text-xs">
          <span><span className="mr-1 inline-block size-3 rounded bg-danger align-middle" />Period</span>
          <span><span className="mr-1 inline-block size-3 rounded border border-dashed border-danger bg-danger-soft align-middle" />Predicted</span>
          <span><span className="mr-1 inline-block size-3 rounded bg-success-soft align-middle" />Fertile</span>
          <span><span className="mr-1 inline-block size-3 rounded bg-success align-middle" />Ovulation (estimate)</span>
        </p>
      </section>

      <fieldset className="space-y-3 rounded-xl border p-3">
        <legend className="px-1 text-sm font-semibold">Log or edit a period</legend>
        <div className="flex flex-wrap gap-3">
          <Field label="Started">{(id) => <Input id={id} type="date" max={today} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />}</Field>
          <Field label="Ended (optional)">{(id) => <Input id={id} type="date" min={form.start} value={form.end ?? ""} onChange={(e) => setForm({ ...form, end: e.target.value })} />}</Field>
          <Field label="Flow">{(id) => <NativeSelect id={id} value={form.flow ?? ""} onChange={(e) => setForm({ ...form, flow: (e.target.value || undefined) as PeriodEntry["flow"] })}><option value="">–</option><option value="light">Light</option><option value="medium">Medium</option><option value="heavy">Heavy</option></NativeSelect>}</Field>
        </div>
        <div role="group" aria-label="Symptoms" className="flex flex-wrap gap-1">
          {SYMPTOMS.map((s) => { const on = form.symptoms?.includes(s); return (
            <button key={s} type="button" aria-pressed={on} onClick={() => setForm({ ...form, symptoms: on ? form.symptoms!.filter((x) => x !== s) : [...(form.symptoms ?? []), s] })}
              className={`rounded-full border px-2.5 py-0.5 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{s}</button>
          ); })}
        </div>
        <Field label="Note">{(id) => <Input id={id} value={form.note ?? ""} maxLength={500} onChange={(e) => setForm({ ...form, note: e.target.value })} />}</Field>
        <Button onClick={add} disabled={!form.start}>Save</Button>
      </fieldset>

      {sorted.length > 0 && (
        <section aria-labelledby="hist" className="space-y-2">
          <h2 id="hist" className="text-lg font-semibold">History</h2>
          <ul className="divide-y rounded-lg border text-sm">
            {sorted.map((e, i) => {
              const prev = sorted[i + 1];
              return (
                <li key={e.start} className="flex items-center gap-2 p-2">
                  <div className="flex-1">
                    <p className="font-medium">{fmt(e.start, { day: "numeric", month: "short", year: "numeric" })}{e.end ? ` – ${fmt(e.end)}` : ""}</p>
                    <p className="text-xs text-muted-foreground">{[e.end ? `${daysBetween(e.start, e.end) + 1} days` : null, prev ? `cycle ${daysBetween(prev.start, e.start)} days` : null, e.flow, e.symptoms?.join(", "), e.note].filter(Boolean).join(" · ")}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setForm({ ...e, end: e.end ?? "", symptoms: e.symptoms ?? [], note: e.note ?? "" })}>Edit</Button>
                  <Button size="icon-sm" variant="ghost" aria-label={`Delete period of ${fmt(e.start)}`} onClick={() => setEntries(entries.filter((x) => x.start !== e.start))}><Trash2 aria-hidden="true" /></Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <Field label="Usual cycle length (until 2+ periods are logged)">{(id) => <Input id={id} type="number" min={20} max={45} className="w-24" value={settings.fallback} onChange={(e) => setSettings({ fallback: Math.min(45, Math.max(20, Number(e.target.value) || 28)) })} />}</Field>
        <Button variant="outline" disabled={!entries.length} onClick={() => downloadText("period-log.csv", periodCsv(entries), "text/csv;charset=utf-8")}><Download aria-hidden="true" /> CSV</Button>
        <Button variant="outline" disabled={!entries.length} onClick={() => downloadText("period-backup.json", JSON.stringify({ entries }, null, 1), "application/json")}><Download aria-hidden="true" /> Backup</Button>
        <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-3 text-sm hover:bg-muted"><Upload aria-hidden="true" className="size-4" /> Restore
          <input type="file" accept=".json,application/json" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const got = parsePeriodBackup(await f.text()); setEntries([...entries.filter((x) => !got.some((g) => g.start === x.start)), ...got]); } catch (err) { alert((err as Error).message); } }} />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Your log is saved only in this browser on this device and is never uploaded. Predictions are estimates, not medical advice, and must not be used as birth control.</p>
    </div>
  );
}
