import type { Metadata } from "next";
import { Portrait } from "@/components/site/art";
import { DailyPuzzles, NextPuzzles } from "@/components/site/daily/daily-puzzles";
import { Leaderboard } from "@/components/site/daily/leaderboard";
import { Gaze } from "@/components/site/gaze";
import { TOTAL, TYPES } from "@/engines/puzzles/make";
import { castOf } from "@/lib/cast";

export const metadata: Metadata = {
  title: "Ten Daily Puzzles, the Same for Everyone",
  description: "Ten free puzzles every day: riddles, words, logic, sharp eyes, sudoku and maths. One clock, one leaderboard, and no sign-up.",
  alternates: { canonical: "/puzzles" },
};

export default function PuzzlesPage() {
  return (
    <div className="mx-auto w-full max-w-content px-4 py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <h1 className="text-5xl font-bold text-balance sm:text-6xl">Ten puzzles a day</h1>
        <p className="font-medium text-muted-foreground">
          <NextPuzzles />
        </p>
      </div>
      <div className="puzzles">
        <section aria-label="Today’s puzzles" className="today-play">
          <DailyPuzzles />
          <Gaze className="today-watcher">
            <span className="gaze">
              <Portrait id="owl" stock={castOf("owl").stock} />
            </span>
          </Gaze>
        </section>
        <section id="board" aria-label="Leaderboard">
          <Leaderboard />
        </section>
        <div className="puzzles-how mt-6 grid content-start gap-8 md:grid-cols-2">
          <section>
            <h2 className="text-2xl font-semibold">How it works</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li>Everyone gets the same ten puzzles, in the same order, until the next ten arrive.</li>
              <li>The clock runs from the start to the last answer. A wrong answer adds 10 seconds.</li>
              <li>You may pass a puzzle. More solved puzzles always beat a faster time.</li>
              <li>The week runs from Monday to Sunday and adds up every day you played.</li>
            </ul>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">What turns up</h2>
            <p className="mt-3">
              {TOTAL.toLocaleString("en")} puzzles of {TYPES.length} kinds, and each one waits weeks before it can come back.
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <li key={t.id} className="chip" style={{ "--tile-h": t.hue } as React.CSSProperties}>
                  {t.name}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
