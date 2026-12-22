"use client";

import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Field, SwitchRow } from "../parts/controls";
import { beep, fmtDuration, primeAudio, useKey, useNow, useStoredState, useTitle } from "../parts/live";

type Phase = "focus" | "short" | "long";
interface Settings { focus: number; short: number; long: number; every: number; sound: boolean; autoStart: boolean }
interface Run { phase: Phase; endsAt: number | null; left: number; done: number }

const DEFAULTS: Settings = { focus: 25, short: 5, long: 15, every: 4, sound: true, autoStart: false };
const LABEL: Record<Phase, string> = { focus: "Focus", short: "Short break", long: "Long break" };

/** Pomodoro focus timer. Remaining time is endsAt − now, so it is accurate even when the tab is in the background. */
export default function Pomodoro() {
  const [cfg, setCfg] = useStoredState<Settings>("pomodoro-settings", DEFAULTS);
  const [run, setRun] = useStoredState<Run>("pomodoro-run", { phase: "focus", endsAt: null, left: DEFAULTS.focus * 60_000, done: 0 });
  const running = run.endsAt != null;
  const now = useNow(250, running);
  const left = running && now ? Math.min(cfg[run.phase] * 60_000, Math.max(0, run.endsAt! - now)) : run.left;
  const total = cfg[run.phase] * 60_000;
  useTitle(running ? `${fmtDuration(Math.ceil(left / 1000) * 1000)} · ${LABEL[run.phase]}` : null);

  const next = (r: Run, completed: boolean): Run => {
    const done = r.phase === "focus" && completed ? r.done + 1 : r.done;
    const phase: Phase = r.phase === "focus" ? (done > 0 && done % Math.max(1, cfg.every) === 0 ? "long" : "short") : "focus";
    const ms = cfg[phase] * 60_000;
    return { phase, done, left: ms, endsAt: completed && cfg.autoStart ? Date.now() + ms : null };
  };

  // Phase finished: chime and move on.
  const finishing = useRef(false);
  useEffect(() => {
    if (running && left <= 0 && !finishing.current) {
      finishing.current = true;
      if (cfg.sound) beep(run.phase === "focus" ? 3 : 2, run.phase === "focus" ? 880 : 660);
      setRun((r) => next(r, true));
    } else if (left > 0) finishing.current = false;
  });

  const toggle = () => {
    primeAudio();
    setRun((r) => (r.endsAt != null ? { ...r, left: Math.max(0, r.endsAt - Date.now()), endsAt: null } : { ...r, endsAt: Date.now() + r.left }));
  };
  const skip = () => setRun((r) => next(r, false));
  const reset = () => setRun({ phase: "focus", endsAt: null, left: cfg.focus * 60_000, done: 0 });
  useKey((e) => { if (e.key === " ") { e.preventDefault(); toggle(); } });

  const setMinutes = (k: "focus" | "short" | "long" | "every", v: string) => {
    const n = Math.min(k === "every" ? 12 : 180, Math.max(1, Math.round(Number(v) || 1)));
    setCfg({ ...cfg, [k]: n });
    if (k === run.phase && !running) setRun({ ...run, left: n * 60_000 });
  };

  const pct = total ? 1 - left / total : 0;
  const R = 90, C = 2 * Math.PI * R;
  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3">
        <div className="flex gap-1 rounded-lg bg-muted p-1 text-sm" role="status" aria-label="Current phase">
          {(["focus", "short", "long"] as Phase[]).map((p) => (
            <span key={p} className={p === run.phase ? "rounded-md bg-background px-2.5 py-1 font-medium shadow-sm" : "px-2.5 py-1 text-muted-foreground"}>{LABEL[p]}</span>
          ))}
        </div>
        <div className="relative size-60">
          <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden="true">
            <circle cx="100" cy="100" r={R} fill="none" strokeWidth="10" className="stroke-muted" />
            <circle cx="100" cy="100" r={R} fill="none" strokeWidth="10" strokeLinecap="round" className={run.phase === "focus" ? "stroke-primary" : "stroke-success"} strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: "stroke-dashoffset .25s linear" }} />
          </svg>
          <output aria-label="Time left" className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-5xl font-semibold tabular">{fmtDuration(Math.ceil(left / 1000) * 1000)}</span>
            <span className="text-sm text-muted-foreground">{LABEL[run.phase]}</span>
          </output>
        </div>
        <p className="text-sm text-muted-foreground tabular">Focus sessions completed: <strong className="text-foreground">{run.done}</strong></p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button size="lg" onClick={toggle} className="min-w-32">
            {running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {running ? "Pause" : "Start"}
          </Button>
          <Button size="lg" variant="outline" onClick={skip}><SkipForward aria-hidden="true" /> Skip</Button>
          <Button size="lg" variant="outline" onClick={reset}><RotateCcw aria-hidden="true" /> Reset</Button>
        </div>
      </div>
      <fieldset className="grid gap-4 rounded-lg border p-4 sm:grid-cols-4">
        <legend className="px-1 text-sm font-medium">Settings (saved on this device)</legend>
        {([["focus", "Focus (min)"], ["short", "Short break (min)"], ["long", "Long break (min)"], ["every", "Long break every"]] as const).map(([k, label]) => (
          <Field key={k} label={label}>
            {(id) => <input id={id} type="number" min={1} max={k === "every" ? 12 : 180} value={cfg[k]} onChange={(e) => setMinutes(k, e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 tabular" />}
          </Field>
        ))}
        <div className="flex flex-wrap gap-x-6 gap-y-2 sm:col-span-4">
          <SwitchRow label="Chime when a phase ends" checked={cfg.sound} onChange={(v) => setCfg({ ...cfg, sound: v })} />
          <SwitchRow label="Start the next phase automatically" checked={cfg.autoStart} onChange={(v) => setCfg({ ...cfg, autoStart: v })} />
        </div>
      </fieldset>
    </div>
  );
}
