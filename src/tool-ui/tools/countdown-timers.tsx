"use client";

import { Pause, Play, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "../parts/controls";
import { beep, fmtDuration, primeAudio, useNow, useStoredState, useTitle } from "../parts/live";
import { maybe } from "../parts/shape";

interface Timer { id: string; name: string; duration: number; left: number; endsAt: number | null; rang?: boolean }

const PRESETS: [string, number][] = [["1 min", 60], ["3 min", 180], ["5 min", 300], ["10 min", 600], ["15 min", 900], ["30 min", 1800], ["1 hour", 3600]];

/** Several named countdowns at once, kept on this device so they survive a reload. */
export default function CountdownTimers() {
  const [timers, setTimers] = useStoredState<Timer[]>("countdown-timers", [], [{ id: "", name: "", duration: 0, left: 0, endsAt: maybe("number"), rang: maybe("boolean") }]);
  const [name, setName] = useState("");
  const [h, setH] = useState("0"), [m, setM] = useState("5"), [s, setS] = useState("0");
  const anyRunning = timers.some((t) => t.endsAt != null);
  const now = useNow(250, anyRunning) || 0;
  const leftOf = (t: Timer) => (t.endsAt != null && now ? Math.min(t.duration, Math.max(0, t.endsAt - now)) : t.left);
  const soonest = timers.filter((t) => t.endsAt != null && leftOf(t) > 0).sort((a, b) => leftOf(a) - leftOf(b))[0];
  useTitle(soonest ? `${fmtDuration(Math.ceil(leftOf(soonest) / 1000) * 1000)} · ${soonest.name}` : null);

  // Ring each finished timer once.
  const rung = useRef(new Set<string>());
  useEffect(() => {
    for (const t of timers) {
      if (t.endsAt != null && leftOf(t) <= 0 && !rung.current.has(t.id)) {
        rung.current.add(t.id);
        beep(4);
        setTimers((all) => all.map((x) => (x.id === t.id ? { ...x, endsAt: null, left: 0, rang: true } : x)));
      }
    }
  });

  const add = (secs: number, label?: string) => {
    if (secs <= 0) return;
    primeAudio();
    const id = crypto.randomUUID();
    const n = (label ?? name).trim() || `Timer ${timers.length + 1}`;
    setTimers((all) => [...all, { id, name: n.slice(0, 60), duration: secs * 1000, left: secs * 1000, endsAt: Date.now() + secs * 1000 }]);
    setName("");
  };
  const custom = (Number(h) || 0) * 3600 + (Number(m) || 0) * 60 + (Number(s) || 0);
  const update = (id: string, f: (t: Timer) => Timer) => setTimers((all) => all.map((t) => (t.id === id ? f(t) : t)));

  return (
    <div className="space-y-6">
      <form className="space-y-3 rounded-lg border p-4" onSubmit={(e) => { e.preventDefault(); add(Math.min(custom, 99 * 3600)); }}>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-end">
          <Field label="Name (optional)">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Tea, oven, exam…" maxLength={60} />}</Field>
          {([["Hours", h, setH, 99], ["Minutes", m, setM, 59], ["Seconds", s, setS, 59]] as const).map(([l, v, set, max]) => (
            <Field key={l} label={l} className="w-20">{(id) => <Input id={id} type="number" min={0} max={max} value={v} onChange={(e) => set(e.target.value)} className="tabular" />}</Field>
          ))}
          <Button type="submit" disabled={custom <= 0}><Plus aria-hidden="true" /> Start timer</Button>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick timers">
          {PRESETS.map(([l, secs]) => <Button key={l} type="button" size="sm" variant="outline" onClick={() => add(secs, name.trim() || l)}>{l}</Button>)}
        </div>
      </form>

      {timers.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">No timers yet. Add one above; you can run as many as you like.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {timers.map((t) => {
            const left = leftOf(t), running = t.endsAt != null, done = !running && left <= 0;
            return (
              <li key={t.id} className={`rounded-xl border p-4 ${done ? "border-success bg-success-soft" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium break-words">{t.name}</p>
                  <Button size="icon-sm" variant="ghost" aria-label={`Delete ${t.name}`} onClick={() => { rung.current.delete(t.id); setTimers((all) => all.filter((x) => x.id !== t.id)); }}><Trash2 aria-hidden="true" /></Button>
                </div>
                <p className="font-mono text-4xl font-semibold tabular" aria-live={done ? "assertive" : "off"}>{done ? "Done!" : fmtDuration(Math.ceil(left / 1000) * 1000)}</p>
                <div className="my-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full bg-primary transition-[width]" style={{ width: `${(1 - left / t.duration) * 100}%` }} /></div>
                <div className="flex gap-2">
                  {!done && (
                    <Button size="sm" variant="outline" onClick={() => { primeAudio(); update(t.id, (x) => (x.endsAt != null ? { ...x, left: Math.max(0, x.endsAt - Date.now()), endsAt: null } : { ...x, endsAt: Date.now() + x.left })); }}>
                      {running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}{running ? "Pause" : "Resume"}
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => { rung.current.delete(t.id); update(t.id, (x) => ({ ...x, left: x.duration, endsAt: null, rang: false })); }}><RotateCcw aria-hidden="true" /> Reset</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">Timers are saved in this browser, so they keep counting if you reload. Keep the tab open to hear the alarm; some phones pause sound in background tabs.</p>
    </div>
  );
}
