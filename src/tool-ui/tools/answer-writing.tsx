"use client";

import { Download, Pause, Play, Printer, RotateCcw, Save, Shuffle, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  answerStats, directiveHint, MARK_RULES, practiceSummary, PRACTICE_QUESTIONS, type AnswerRecord,
} from "@/engines/text/personal";
import { Field, NativeSelect, Stat } from "../parts/controls";
import { beep, downloadText, fmtDuration, primeAudio, printHtml, useMounted, useNow, useStoredState, useTitle } from "../parts/live";
import { maybe } from "../parts/shape";

const PAPERS = ["All", "GS1", "GS2", "GS3", "GS4", "Essay"];
const MARKS = [10, 15, 20, 125] as const;
interface Draft { paper: string; question: string; marks: number; limit: number; minutes: number; answer: string }
const FIRST = PRACTICE_QUESTIONS[0];
const START: Draft = { paper: FIRST.paper, question: FIRST.text, marks: FIRST.marks, limit: MARK_RULES[FIRST.marks].words, minutes: MARK_RULES[FIRST.marks].minutes, answer: "" };
const ANSWERS = [{ id: "", date: "", paper: "", question: "", answer: "", words: 0, limit: 0, seconds: 0, allowed: 0, selfScore: maybe("number") }];
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

/** Timed answer-writing practice with a live word count against the limit, structure tips and a local history. */
export default function AnswerWriting() {
  const mounted = useMounted();
  const [draft, setDraft] = useStoredState<Draft>("upsc-draft", START);
  const [history, setHistory] = useStoredState<AnswerRecord[]>("upsc-answers", [], ANSWERS);
  const [filter, setFilter] = useState("All");
  const [score, setScore] = useState("");
  // Timer: elapsed ms before the current run + start time of the current run.
  const [banked, setBanked] = useState(0);
  const [runFrom, setRunFrom] = useState<number | null>(null);
  const now = useNow(250, runFrom != null);
  const elapsed = banked + (runFrom != null && now ? Math.max(0, now - runFrom) : 0);
  const allowed = draft.minutes * 60_000;
  const left = allowed - elapsed;
  const beeped = useRef(false);
  useEffect(() => {
    if (runFrom != null && left <= 0 && !beeped.current) { beeped.current = true; beep(3); }
  }, [left, runFrom]);
  useTitle(runFrom != null ? `${left >= 0 ? fmtDuration(left) : `+${fmtDuration(-left)}`} · Answer practice` : null);

  const stats = useMemo(() => answerStats(draft.answer, draft.limit, draft.question), [draft.answer, draft.limit, draft.question]);
  const summary = useMemo(() => practiceSummary(history), [history]);
  const hint = directiveHint(draft.question);
  const pool = PRACTICE_QUESTIONS.filter((q) => filter === "All" || q.paper === filter);

  if (!mounted) return <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>;

  const set = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const setMarks = (m: number) => set({ marks: m, limit: MARK_RULES[m].words, minutes: MARK_RULES[m].minutes });
  const resetTimer = () => { setBanked(0); setRunFrom(null); beeped.current = false; };
  const pick = (i: number) => {
    const q = pool[i];
    if (!q) return;
    setDraft((d) => ({ ...d, paper: q.paper, question: q.text, marks: q.marks, limit: MARK_RULES[q.marks].words, minutes: MARK_RULES[q.marks].minutes, answer: "" }));
    resetTimer();
  };
  const toggle = () => {
    primeAudio();
    if (runFrom != null) { setBanked(elapsed); setRunFrom(null); } else setRunFrom(Date.now());
  };
  const save = () => {
    const n = Number(score);
    const rec: AnswerRecord = {
      id: crypto.randomUUID(), date: new Date().toISOString(), paper: draft.paper, question: draft.question, answer: draft.answer,
      words: stats.words, limit: draft.limit, seconds: Math.round(elapsed / 1000), allowed: draft.minutes * 60,
      selfScore: score !== "" && Number.isFinite(n) ? Math.min(Math.max(n, 0), draft.marks) : undefined,
    };
    setHistory([rec, ...history].slice(0, 300));
    set({ answer: "" });
    setScore("");
    resetTimer();
  };
  const print = () => printHtml(`<!doctype html><html><head><meta charset="utf-8"><title>Answer</title><style>@page{size:A4;margin:18mm}body{font:12pt/1.6 Georgia,serif}h1{font-size:13pt}p{white-space:pre-wrap}.m{color:#555;font-size:10pt}</style></head><body><h1>${esc(draft.question)}</h1><p class="m">${esc(draft.paper)} · ${draft.marks} marks · ${stats.words}/${draft.limit} words · ${fmtDuration(elapsed)}</p><p>${esc(draft.answer)}</p></body></html>`);
  const bar = stats.status === "long" ? "bg-danger" : stats.status === "good" ? "bg-success" : "bg-primary";

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-[auto_1fr_auto] sm:items-end">
        <Field label="Paper">{(id) => <NativeSelect id={id} value={filter} onChange={(e) => setFilter(e.target.value)}>{PAPERS.map((p) => <option key={p}>{p}</option>)}</NativeSelect>}</Field>
        <Field label="Practice question">{(id) => (
          <NativeSelect id={id} value={pool.findIndex((q) => q.text === draft.question)} onChange={(e) => pick(Number(e.target.value))} className="w-full">
            <option value={-1}>Your own question (type below)</option>
            {pool.map((q, i) => <option key={q.text} value={i}>{q.paper} · {q.marks}m · {q.text.slice(0, 90)}</option>)}
          </NativeSelect>
        )}</Field>
        <Button variant="outline" onClick={() => pick(Math.floor(Math.random() * pool.length))}><Shuffle aria-hidden="true" /> Random</Button>
      </div>
      <Field label="Question" hint="Paste a question from a test series or past paper, or keep the practice question.">{(id) => (
        <Textarea id={id} rows={2} value={draft.question} onChange={(e) => set({ question: e.target.value })} />
      )}</Field>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Marks">{(id) => <NativeSelect id={id} value={draft.marks} onChange={(e) => setMarks(Number(e.target.value))}>{MARKS.map((m) => <option key={m} value={m}>{m === 125 ? "125 (essay)" : m}</option>)}</NativeSelect>}</Field>
        <Field label="Word limit">{(id) => <Input id={id} type="number" min={20} max={3000} className="w-24" value={draft.limit} onChange={(e) => set({ limit: Math.max(1, Number(e.target.value) || 0) })} />}</Field>
        <Field label="Minutes">{(id) => <Input id={id} type="number" min={1} max={240} className="w-20" value={draft.minutes} onChange={(e) => set({ minutes: Math.max(1, Number(e.target.value) || 1) })} />}</Field>
        <div className="ml-auto flex items-center gap-2">
          <p className={`font-mono text-3xl font-semibold tabular ${left < 0 ? "text-danger" : left < 60_000 ? "text-warning" : ""}`} aria-live="off" aria-label="Time left">{left >= 0 ? fmtDuration(left) : `+${fmtDuration(-left)}`}</p>
          <Button onClick={toggle}>{runFrom != null ? <><Pause aria-hidden="true" /> Pause</> : <><Play aria-hidden="true" /> {elapsed ? "Resume" : "Start timer"}</>}</Button>
          <Button variant="ghost" size="icon" aria-label="Reset timer" onClick={resetTimer}><RotateCcw aria-hidden="true" /></Button>
        </div>
      </div>
      {hint && <p className="rounded-lg bg-muted px-3 py-2 text-sm"><strong>{hint.word}:</strong> {hint.hint}</p>}

      <Field label="Your answer" hint="Write as you would in the exam: introduction, body in points or short paragraphs, conclusion. Leave a blank line between parts.">{(id) => (
        <Textarea id={id} rows={14} value={draft.answer} onChange={(e) => { set({ answer: e.target.value }); if (runFrom == null && !elapsed && e.target.value) { primeAudio(); setRunFrom(Date.now()); } }} className="font-serif text-base leading-relaxed" />
      )}</Field>
      <div>
        <div className="mb-1 flex justify-between text-sm"><span><strong className="tabular">{stats.words}</strong> / {draft.limit} words ({stats.percent}%)</span><span className="text-muted-foreground">{stats.status === "good" ? "Within the limit" : stats.status === "long" ? "Over the limit" : "Below 80% of the limit"}</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Words used" aria-valuemin={0} aria-valuemax={draft.limit} aria-valuenow={stats.words}>
          <div className={`h-full ${bar}`} style={{ width: `${Math.min(100, stats.percent)}%` }} />
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Paragraphs / parts" value={stats.paragraphs} />
        <Stat label="Sentences" value={stats.sentences} />
        <Stat label="Words per sentence" value={stats.avgSentence} />
        <Stat label="Time used" value={fmtDuration(elapsed)} />
      </dl>
      {(stats.covered.length > 0 || stats.missing.length > 0) && draft.answer.trim() && (
        <div className="text-sm"><p className="mb-1 font-medium">Key terms of the question</p>
          <div className="flex flex-wrap gap-1">
            {stats.covered.map((k) => <span key={k} className="rounded bg-success-soft px-2 py-0.5 text-success">✓ {k}</span>)}
            {stats.missing.map((k) => <span key={k} className="rounded bg-muted px-2 py-0.5 text-muted-foreground">{k}</span>)}
          </div>
        </div>
      )}
      {stats.tips.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm">{stats.tips.map((t) => <li key={t}>{t}</li>)}</ul>}

      <div className="flex flex-wrap items-end gap-2">
        <Field label={`Self-score (out of ${draft.marks}, optional)`}>{(id) => <Input id={id} type="number" min={0} max={draft.marks} step={0.5} className="w-28" value={score} onChange={(e) => setScore(e.target.value)} />}</Field>
        <Button onClick={save} disabled={!stats.words}><Save aria-hidden="true" /> Save attempt</Button>
        <Button variant="outline" onClick={print} disabled={!stats.words}><Printer aria-hidden="true" /> Print</Button>
      </div>

      <section aria-labelledby="hist" className="space-y-3 border-t pt-4">
        <h2 id="hist" className="text-lg font-semibold">Your practice</h2>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Answers written" value={summary.total} />
          <Stat label="Finished in time" value={summary.total ? `${Math.round((summary.onTime / summary.total) * 100)}%` : "–"} />
          <Stat label="Within word limit" value={summary.total ? `${Math.round((summary.withinLimit / summary.total) * 100)}%` : "–"} />
          <Stat label="Daily streak" value={`${summary.streak} ${summary.streak === 1 ? "day" : "days"}`} />
        </dl>
        {history.length > 0 && (
          <>
            <ul className="divide-y rounded-lg border text-sm">
              {history.slice(0, 20).map((r) => (
                <li key={r.id} className="flex items-start gap-2 p-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{r.question}</p>
                    <p className="text-xs text-muted-foreground tabular">{new Date(r.date).toLocaleDateString()} · {r.paper} · {r.words}/{r.limit} words · {fmtDuration(r.seconds * 1000)} of {fmtDuration(r.allowed * 1000)}{r.selfScore != null ? ` · scored ${r.selfScore}` : ""}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setDraft((d) => ({ ...d, question: r.question, answer: r.answer, paper: r.paper }))}>Open</Button>
                  <Button size="icon-sm" variant="ghost" aria-label="Delete attempt" onClick={() => setHistory(history.filter((x) => x.id !== r.id))}><Trash2 aria-hidden="true" /></Button>
                </li>
              ))}
            </ul>
            <Button variant="outline" onClick={() => downloadText("answer-practice.csv", ["Date,Paper,Words,Limit,Seconds,Allowed,Self score,Question", ...history.map((r) => [r.date.slice(0, 10), r.paper, r.words, r.limit, r.seconds, r.allowed, r.selfScore ?? "", `"${r.question.replace(/"/g, '""')}"`].join(","))].join("\n"), "text/csv;charset=utf-8")}><Download aria-hidden="true" /> Export CSV</Button>
          </>
        )}
        <p className="text-xs text-muted-foreground">Answers and history are saved in this browser only and never uploaded.</p>
      </section>
    </div>
  );
}
