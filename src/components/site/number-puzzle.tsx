"use client";

import { Lightbulb, RotateCcw, Share2, Undo2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { join, OPS, puzzleFor, type Op } from "@/engines/calc/number-puzzle";
import { countUse, savePuzzleDay, usePuzzleDay } from "@/lib/space";

type Tiles = (number | null)[];
const BLANK: Tiles = [null, null, null, null];
const OP_NAMES: Record<Op, string> = { "+": "Plus", "−": "Minus", "×": "Times", "÷": "Divided by" };

/**
 * The board for one seed. Give it a new `key` for each puzzle. The daily one remembers that it was solved. In the round of
 * ten it gets the numbers as `round`, and hands over the moves each time a single number is left.
 */
export function NumberPuzzle({ seed, daily, round, onAnswer }: { seed?: string | null; daily?: boolean; round?: { numbers: number[]; target: number }; onAnswer?: (moves: string) => void }) {
  const [puzzle] = useState(() => (round ? { ...round, steps: [] } : seed ? puzzleFor(seed) : null));
  const [past, setPast] = useState<Tiles[]>([]);
  const [moves, setMoves] = useState<string[]>([]);
  const [tiles, setTiles] = useState<Tiles>(puzzle?.numbers ?? BLANK);
  const [picked, setPicked] = useState<number | null>(null);
  const [op, setOp] = useState<Op | null>(null);
  const [hint, setHint] = useState("");
  const [answer, setAnswer] = useState(false);
  const solvedDay = usePuzzleDay();
  const before = !!daily && !!seed && solvedDay === seed;

  const left = tiles.filter((t) => t !== null);
  const won = !!puzzle && left.length === 1 && left[0] === puzzle.target;
  const missed = !!puzzle && left.length === 1 && !won;

  function tap(i: number) {
    const b = tiles[i], a = picked === null ? null : tiles[picked];
    if (b === null || won || !puzzle) return;
    setHint("");
    if (a === null || op === null || picked === i) return setPicked(picked === i && op === null ? null : i);
    const r = join(a, op, b);
    if (r === null) {
      setHint(op === "÷" ? `${a} ÷ ${b} isn’t a whole number.` : op === "−" ? "Take the smaller number from the bigger one." : "That gets too big.");
      return;
    }
    const next = tiles.map((t, k) => (k === i ? r : k === picked ? null : t));
    const made = [...moves, `${a} ${op} ${b}`];
    setPast([...past, tiles]);
    setMoves(made);
    setTiles(next);
    setPicked(i);
    setOp(null);
    if (made.length === 3) onAnswer?.(made.join(";"));
    if (daily && seed && r === puzzle.target && next.filter((t) => t !== null).length === 1) {
      savePuzzleDay(seed);
      countUse("daily-number-puzzle");
    }
  }
  function back(all?: boolean) {
    if (!past.length) return;
    setTiles(all ? past[0] : past[past.length - 1]);
    setPast(all ? [] : past.slice(0, -1));
    setMoves(all ? [] : moves.slice(0, -1));
    setPicked(null);
    setOp(null);
    setHint("");
  }
  async function challenge() {
    const text = `Can you make ${puzzle!.target} from ${puzzle!.numbers.join(", ")}? Today’s puzzle: ${location.origin}/daily-number-puzzle`;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ text });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied. Paste it to a friend.");
    } catch {
      toast.error("This browser didn’t allow copying.");
    }
  }

  const say = won
    ? daily
      ? "You got it! The next one comes tomorrow."
      : "You got it!"
    : missed
      ? `That makes ${left[0]}. Undo and try another way.`
      : hint || (before ? "Solved today. Play it again, or find another way." : "Use all four numbers. Tap a number, a sign, then another number.");

  return (
    <div className="puzzle" data-won={won || undefined} aria-busy={!puzzle}>
      {!round && (
        <p className="puzzle-goal">
          Make <strong>{puzzle?.target ?? "··"}</strong>
        </p>
      )}
      <div className="puzzle-tiles" role="group" aria-label="Numbers">
        {tiles.map((t, i) => (
          <button key={i} type="button" className="puzzle-tile" onClick={() => tap(i)} aria-pressed={picked === i} disabled={t === null} aria-label={t === null ? "Used" : String(t)}>
            {t !== null && (
              <span key={`${t}-${past.length}`} className={past.length && picked === i ? "puzzle-new" : undefined}>
                {t}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="puzzle-ops" role="group" aria-label="Signs">
        {OPS.map((o) => (
          <button
            key={o}
            type="button"
            className="puzzle-op"
            aria-label={OP_NAMES[o]}
            aria-pressed={op === o}
            disabled={picked === null || won || missed}
            onClick={() => {
              setHint("");
              setOp(o);
            }}
          >
            {o}
          </button>
        ))}
      </div>
      <p className="puzzle-say" aria-live="polite">
        {say}
      </p>
      {answer && puzzle && <p className="puzzle-say tabular">
          {puzzle.steps.map((s, i) => (
            <span key={s} className="inline-block whitespace-pre">
              {s}
              {i < 2 && ", then "}
            </span>
          ))}
        </p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="puzzle-small" onClick={() => back()} disabled={!past.length}>
          <Undo2 aria-hidden /> Undo
        </button>
        <button type="button" className="puzzle-small" onClick={() => back(true)} disabled={!past.length}>
          <RotateCcw aria-hidden /> Start again
        </button>
        {daily && (won || before) ? (
          <button type="button" className="puzzle-small" onClick={challenge}>
            <Share2 aria-hidden /> Challenge a friend
          </button>
        ) : (
          !won &&
          !round && (
            <button type="button" className="puzzle-small" onClick={() => setAnswer(true)} disabled={!puzzle || answer}>
              <Lightbulb aria-hidden /> Show an answer
            </button>
          )
        )}
      </div>
    </div>
  );
}
