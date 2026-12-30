"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented, Stat } from "../parts/controls";
import { useNow, useStoredState } from "../parts/live";

/** Original practice passages (written for DailyUse), easy to hard. */
const PASSAGES = {
  easy: [
    "the sun came up over the hills and the birds began to sing. we packed a small lunch and walked down to the river. the water was cold and clear, and we could see the fish moving near the stones.",
    "my mother keeps a small garden behind the house. every morning she waters the plants and picks a few leaves of mint for tea. on weekends we sit outside and talk about our plans for the week.",
    "reading every day is a simple habit that makes a big difference. start with ten minutes before bed and choose books you enjoy. soon you will find that you read faster and remember more.",
  ],
  medium: [
    "A good morning routine does not need to be complicated. Drink a glass of water, open the window, and write down the three most important tasks for the day. Small, steady habits often beat big plans.",
    "When you travel by train, arrive at the station early, keep your ticket handy, and check the platform number twice. Long journeys are easier with a book, a bottle of water, and a fully charged phone.",
    "Learning to type quickly is mostly about accuracy. Keep your fingers on the home row, look at the screen instead of the keys, and slow down whenever you make mistakes. Speed follows naturally.",
  ],
  hard: [
    "On 14 March, the committee approved a budget of Rs. 2,45,000 (about $2,950) for repairs; however, 3 of its 11 members asked for a second quote before work starts. Their reason? \"Prices rose 18% since last year.\"",
    "Email the report to team@example.com by 5:30 p.m. on Friday, 22/11. Include: (a) the Q3 totals, (b) a chart comparing 2023 vs. 2024, and (c) any risks, especially delays above 10 days.",
    "Passwords like \"Tr0ub4dor&3\" are hard to remember yet easy to crack; four random words (e.g., \"correct-horse-battery-staple\") are often stronger. Use a manager, enable 2FA, and never reuse a password!",
  ],
};
type Level = keyof typeof PASSAGES;
interface Best { wpm: number; accuracy: number; at: string }

export default function TypingTest() {
  const [level, setLevel] = useState<Level>("medium");
  const [secs, setSecs] = useState<"30" | "60" | "120">("60");
  const [round, setRound] = useState(0);
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [best, setBest] = useStoredState<Best | null>("typing-best", null, { wpm: 0, accuracy: 0, at: "" });
  const input = useRef<HTMLTextAreaElement>(null);
  const target = useMemo(() => {
    const list = PASSAGES[level];
    // Repeat passages so even fast typists don't run out of text.
    return Array.from({ length: 4 }, (_, i) => list[(round + i) % list.length]).join(" ");
  }, [level, round]);

  const now = useNow(200, startedAt != null && !finished);
  const limit = Number(secs) * 1000;
  const elapsed = finished ? limit : startedAt && now ? Math.min(limit, Math.max(0, now - startedAt)) : 0;
  const correct = [...typed].filter((c, i) => c === target[i]).length;
  const errors = typed.length - correct;
  const minutes = Math.max(elapsed, 1000) / 60000;
  const wpm = Math.round(correct / 5 / minutes);
  const rawWpm = Math.round(typed.length / 5 / minutes);
  const accuracy = typed.length ? Math.round((correct / typed.length) * 100) : 100;

  useEffect(() => {
    if (startedAt && !finished && (elapsed >= limit || typed.length >= target.length)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the test ends when time or text runs out
      setFinished(true);
      if (!best || wpm > best.wpm) setBest({ wpm, accuracy, at: new Date().toISOString().slice(0, 10) });
    }
  }, [elapsed, limit, startedAt, finished, typed.length, target.length, wpm, accuracy, best, setBest]);

  const restart = (nextRound = round + 1) => {
    setRound(nextRound);
    setTyped("");
    setStartedAt(null);
    setFinished(false);
    setTimeout(() => input.current?.focus(), 0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented label="Difficulty" value={level} options={[{ value: "easy", label: "Easy" }, { value: "medium", label: "Medium" }, { value: "hard", label: "Hard (numbers & symbols)" }]} onChange={(v) => { setLevel(v); restart(0); }} />
        <Segmented label="Duration" value={secs} options={[{ value: "30", label: "30 s" }, { value: "60", label: "1 min" }, { value: "120", label: "2 min" }]} onChange={(v) => { setSecs(v); restart(round); }} />
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Time left" value={`${Math.ceil((limit - elapsed) / 1000)} s`} />
        <Stat label="Speed" value={`${startedAt ? wpm : 0} WPM`} />
        <Stat label="Accuracy" value={`${accuracy}%`} />
        <Stat label="Personal best" value={best ? `${best.wpm} WPM` : "—"} />
      </dl>
      <div className="relative rounded-xl border bg-muted/40 p-4 font-mono text-lg leading-relaxed" onClick={() => input.current?.focus()}>
        <p aria-hidden="true" className="select-none break-words">
          {[...target.slice(0, Math.max(typed.length + 160, 220))].map((ch, i) => {
            const t = typed[i];
            const cls = i === typed.length ? "border-b-2 border-primary" : t == null ? "text-muted-foreground" : t === ch ? "text-foreground" : "rounded-sm bg-danger-soft text-danger";
            return <span key={i} className={cls}>{ch}</span>;
          })}
        </p>
        <textarea
          ref={input}
          aria-label="Type the passage here"
          value={typed}
          disabled={finished}
          autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false}
          onPaste={(e) => e.preventDefault()}
          onChange={(e) => {
            const v = e.target.value.replace(/\n/g, " ");
            if (!startedAt && v) setStartedAt(Date.now());
            setTyped(v.slice(0, target.length));
          }}
          className="absolute inset-0 resize-none opacity-0"
        />
      </div>
      <p className="sr-only" aria-live="polite">{finished ? `Finished: ${wpm} words per minute, ${accuracy} percent accuracy.` : ""}</p>
      {finished ? (
        <div className="rounded-xl border border-success bg-success-soft p-4">
          <p className="text-lg font-semibold">Result: {wpm} WPM at {accuracy}% accuracy</p>
          <p className="text-sm text-muted-foreground">Raw speed {rawWpm} WPM · {correct} correct and {errors} wrong characters. {best && best.wpm === wpm ? "New personal best!" : ""}</p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{startedAt ? "Keep going…" : "Click the text and start typing; the timer starts with your first key."}</p>
      )}
      <Button variant="outline" onClick={() => restart()}><RotateCcw aria-hidden="true" /> {finished ? "Try another passage" : "Restart"}</Button>
      <p className="text-xs text-muted-foreground">WPM counts five correct characters as one word. Your best score is kept on this device.</p>
    </div>
  );
}
