"use client";

import { Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Segmented, Stat, SwitchRow } from "../parts/controls";
import { useNow, useStoredState } from "../parts/live";

type Op = "+" | "−" | "×" | "÷";
interface Q { a: number; b: number; op: Op; answer: number }
interface Done { q: Q; given: string; ok: boolean }

const rand = (lo: number, hi: number) => lo + (crypto.getRandomValues(new Uint32Array(1))[0] % (hi - lo + 1));

/** Whole-number questions only: subtraction never goes negative unless allowed; division always divides exactly. */
export function makeQuestion(ops: Op[], max: number, tables: number[] | null, negatives: boolean): Q {
  const op = ops[rand(0, ops.length - 1)];
  if (op === "×" || op === "÷") {
    const a = tables?.length ? tables[rand(0, tables.length - 1)] : rand(2, Math.max(2, Math.min(max, 20)));
    const b = rand(1, tables?.length ? 12 : Math.max(2, Math.min(max, 12)));
    return op === "×" ? { a, b, op, answer: a * b } : { a: a * b, b: a, op, answer: b };
  }
  let a = rand(0, max), b = rand(0, max);
  if (op === "−" && !negatives && b > a) [a, b] = [b, a];
  return { a, b, op, answer: op === "+" ? a + b : a - b };
}

/** "2, 5, 7-9" → [2, 5, 7, 8, 9] (1–30, de-duplicated). */
export function parseTables(s: string): number[] {
  const out = new Set<number>();
  for (const part of s.split(/[,;\s]+/)) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) continue;
    const a = Number(m[1]), b = Number(m[2] ?? m[1]);
    for (let n = Math.min(a, b); n <= Math.min(30, Math.max(a, b)); n++) if (n >= 1) out.add(n);
  }
  return [...out];
}

/** Timed mental-maths practice: choose operations, range or times tables, answer as many as you can. */
export default function MathsDrill() {
  const [ops, setOps] = useState<Op[]>(["+", "−"]);
  const [level, setLevel] = useState<"10" | "20" | "100" | "1000">("20");
  const [tablesOn, setTablesOn] = useState(false);
  const [tables, setTables] = useState("2, 3, 4, 5");
  const [negatives, setNegatives] = useState(false);
  const [secs, setSecs] = useState<"60" | "120" | "300">("60");
  const [q, setQ] = useState<Q | null>(null);
  const [given, setGiven] = useState("");
  const [log, setLog] = useState<Done[]>([]);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [best, setBest] = useStoredState<Record<string, number>>("maths-drill-best", {});
  const box = useRef<HTMLInputElement>(null);
  const now = useNow(250, endsAt != null);
  const left = endsAt ? (now ? Math.min(Number(secs) * 1000, Math.max(0, endsAt - now)) : Number(secs) * 1000) : 0;
  const running = endsAt != null && left > 0;
  const finished = endsAt != null && left <= 0;
  const score = log.filter((d) => d.ok).length;
  const key = `${[...ops].sort().join("")}-${tablesOn ? `t${tables}` : level}-${secs}`;
  const tableList = tablesOn ? parseTables(tables) : null;

  useEffect(() => {
    if (finished && score > (best[key] ?? 0)) setBest({ ...best, [key]: score });
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps -- record once when time is up

  const start = () => {
    setLog([]);
    setGiven("");
    setQ(makeQuestion(ops, Number(level), tableList, negatives));
    setEndsAt(Date.now() + Number(secs) * 1000);
    setTimeout(() => box.current?.focus(), 0);
  };
  const submit = () => {
    if (!q || !running || given.trim() === "") return;
    setLog((l) => [...l, { q, given: given.trim(), ok: Number(given) === q.answer }]);
    setGiven("");
    setQ(makeQuestion(ops, Number(level), tableList, negatives));
  };
  const toggleOp = (o: Op) => setOps((cur) => (cur.includes(o) ? (cur.length > 1 ? cur.filter((x) => x !== o) : cur) : [...cur, o]));
  const mistakes = log.filter((d) => !d.ok);

  return (
    <div className="space-y-5">
      {!running && (
        <fieldset className="space-y-3 rounded-lg border p-4">
          <legend className="px-1 text-sm font-medium">Practice settings</legend>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Operations">
            {(["+", "−", "×", "÷"] as Op[]).map((o) => <Button key={o} size="sm" variant={ops.includes(o) ? "default" : "outline"} aria-pressed={ops.includes(o)} onClick={() => toggleOp(o)} className="min-w-12 text-lg">{o}</Button>)}
          </div>
          <SwitchRow label="Times tables only (× and ÷)" checked={tablesOn} onChange={setTablesOn} />
          {tablesOn ? (
            <Field label="Tables to practise" hint="For example: 6, 7, 8 or 2-12" className="max-w-xs">{(id) => <Input id={id} value={tables} onChange={(e) => setTables(e.target.value)} />}</Field>
          ) : (
            <Segmented label="Numbers up to" value={level} options={[{ value: "10", label: "Up to 10" }, { value: "20", label: "Up to 20" }, { value: "100", label: "Up to 100" }, { value: "1000", label: "Up to 1000" }]} onChange={setLevel} />
          )}
          {ops.includes("−") && <SwitchRow label="Allow negative answers" checked={negatives} onChange={setNegatives} />}
          <Segmented label="Time" value={secs} options={[{ value: "60", label: "1 min" }, { value: "120", label: "2 min" }, { value: "300", label: "5 min" }]} onChange={setSecs} />
        </fieldset>
      )}
      <dl className="grid grid-cols-3 gap-2">
        <Stat label="Time left" value={`${Math.ceil(left / 1000)} s`} />
        <Stat label="Correct" value={`${score} / ${log.length}`} />
        <Stat label="Best (these settings)" value={best[key] ?? "—"} />
      </dl>
      {running && q ? (
        <form className="space-y-3 text-center" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <p className="font-mono text-5xl font-semibold tabular" aria-live="polite">{q.a} {q.op} {q.b} = ?</p>
          <div className="mx-auto flex max-w-xs gap-2">
            <Input ref={box} aria-label="Your answer" inputMode="numeric" value={given} onChange={(e) => setGiven(e.target.value.replace(/[^\d-]/g, ""))} className="h-12 text-center text-2xl tabular" autoComplete="off" />
            <Button type="submit" size="lg" className="h-12">Enter</Button>
          </div>
          {log.length > 0 && <p className={`text-sm ${log[log.length - 1].ok ? "text-success" : "text-danger"}`}>{log[log.length - 1].ok ? "✓ Correct" : `✗ ${log[log.length - 1].q.a} ${log[log.length - 1].q.op} ${log[log.length - 1].q.b} = ${log[log.length - 1].q.answer}`}</p>}
        </form>
      ) : (
        <div className="space-y-3 text-center">
          {finished && <p className="text-xl font-semibold" aria-live="polite">Time! You got {score} right out of {log.length}{log.length ? ` (${Math.round((score / log.length) * 100)}%)` : ""}.</p>}
          <Button size="lg" onClick={start}>{finished ? <RotateCcw aria-hidden="true" /> : <Play aria-hidden="true" />}{finished ? "Play again" : "Start"}</Button>
        </div>
      )}
      {finished && mistakes.length > 0 && (
        <div className="rounded-lg border p-4">
          <p className="mb-2 font-medium">Review your mistakes</p>
          <ul className="grid gap-1 font-mono text-sm tabular sm:grid-cols-2">
            {mistakes.map((d, i) => <li key={i}>{d.q.a} {d.q.op} {d.q.b} = <strong>{d.q.answer}</strong> <span className="text-danger">(you said {d.given})</span></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
