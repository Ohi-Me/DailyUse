"use client";

import { Delete, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ALL_LIT, press, type Puzzle } from "@/engines/puzzles/make";
import { NumberPuzzle } from "../number-puzzle";

/** `answer` says whether it was right. A board that is `done` shows its last state and takes no more taps. */
export interface BoardProps<K extends Puzzle["kind"] = Puzzle["kind"]> { puzzle: Extract<Puzzle, { kind: K }>; answer: (a: string) => boolean; done: boolean }

/** Letters and numbers from a keyboard, while nobody is typing in a field. */
function useKeys(on: (key: string) => void) {
  const now = useRef(on);
  useEffect(() => {
    now.current = on;
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.("input,textarea,select,[contenteditable],[role=dialog]")) return;
      if (/^[a-z0-9]$/i.test(e.key) || e.key === "Backspace") now.current(e.key.toLowerCase());
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);
}

export function Board({ puzzle: p, ...rest }: { puzzle: Puzzle; answer: (a: string) => boolean; done: boolean }) {
  switch (p.kind) {
    case "number": return <NumberPuzzle round={{ numbers: p.numbers, target: p.target }} onAnswer={rest.answer} />;
    case "choice": return <Choice puzzle={p} {...rest} />;
    case "letters": return <Letters puzzle={p} {...rest} />;
    case "vowels": return <Vowels puzzle={p} {...rest} />;
    case "spot": return <Spot puzzle={p} {...rest} />;
    case "lights": return <Lights puzzle={p} {...rest} />;
    case "sudoku": return <Sudoku puzzle={p} {...rest} />;
    case "code": return <Code puzzle={p} {...rest} />;
  }
}

function Choice({ puzzle, answer, done }: BoardProps<"choice">) {
  const [out, setOut] = useState<number[]>([]);
  return (
    <>
      {puzzle.clues && (
        <ul className="game-clues">
          {puzzle.clues.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      <div className="game-choices" role="group" aria-label="Answers">
        {puzzle.options.map((o, i) => (
          <button key={o} type="button" className="game-choice" disabled={out.includes(i) || done} data-state={out.includes(i) ? "wrong" : done && i === puzzle.answer ? "right" : undefined} onClick={() => !answer(String(i)) && setOut([...out, i])}>
            {o}
          </button>
        ))}
      </div>
    </>
  );
}

function Letters({ puzzle, answer, done }: BoardProps<"letters">) {
  /** Places in `puzzle.letters`, in the order they were tapped. */
  const [put, setPut] = useState<number[]>([]);
  const [bad, setBad] = useState(false);
  function add(i: number) {
    if (done || bad || put.includes(i)) return;
    const next = [...put, i];
    setPut(next);
    if (next.length === puzzle.letters.length && !answer(next.map((k) => puzzle.letters[k]).join(""))) {
      setBad(true);
      setTimeout(() => {
        setPut([]);
        setBad(false);
      }, 650);
    }
  }
  const back = (at = put.length - 1) => !done && !bad && setPut(put.filter((_, k) => k !== at));
  useKeys((k) => (k === "backspace" ? back() : add(puzzle.letters.findIndex((l, i) => l === k && !put.includes(i)))));
  return (
    <>
      <div className="game-word" data-state={done ? "right" : bad ? "wrong" : undefined} style={{ "--n": puzzle.letters.length } as React.CSSProperties} role="group" aria-label="Your word">
        {puzzle.letters.map((_, k) => (
          <button key={k} type="button" className="game-slot" disabled={k >= put.length} onClick={() => back(k)} aria-label={k < put.length ? `Take back ${puzzle.letters[put[k]]}` : "Empty place"}>
            {k < put.length && <span key={put[k]}>{puzzle.letters[put[k]]}</span>}
          </button>
        ))}
      </div>
      <div className="game-word" style={{ "--n": puzzle.letters.length } as React.CSSProperties} role="group" aria-label="Letters">
        {puzzle.letters.map((l, i) => (
          <button key={i} type="button" className="game-key" disabled={put.includes(i) || done} onClick={() => add(i)}>
            {l}
          </button>
        ))}
      </div>
    </>
  );
}

function Vowels({ puzzle, answer, done }: BoardProps<"vowels">) {
  const [put, setPut] = useState("");
  const [bad, setBad] = useState(false);
  const all = [...puzzle.answer], gaps = all.filter((c) => "aeiou".includes(c)).length;
  function add(v: string) {
    if (done || bad || put.length >= gaps) return;
    const next = put + v;
    setPut(next);
    if (next.length < gaps) return;
    let k = 0;
    if (!answer(all.map((c) => ("aeiou".includes(c) ? next[k++] : c)).join(""))) {
      setBad(true);
      setTimeout(() => {
        setPut("");
        setBad(false);
      }, 650);
    }
  }
  useKeys((k) => (k === "backspace" ? !done && !bad && setPut(put.slice(0, -1)) : "aeiou".includes(k) && add(k)));
  const nth = all.map((c, i) => ("aeiou".includes(c) ? all.slice(0, i).filter((x) => "aeiou".includes(x)).length : -1));
  return (
    <>
      <p className="game-gaps" data-state={done ? "right" : bad ? "wrong" : undefined} aria-label={all.map((c, i) => (nth[i] < 0 ? c : (put[nth[i]] ?? "blank"))).join(" ")}>
        {puzzle.answer.split(" ").map((word, w, words) => {
          const from = words.slice(0, w).join(" ").length + (w ? 1 : 0);
          return (
            <span key={w} className="inline-flex gap-[0.08em]" aria-hidden="true">
              {[...word].map((c, i) => (nth[from + i] < 0 ? <span key={i}>{c}</span> : <span key={i} className="game-gap" data-on={nth[from + i] === put.length || undefined}>{put[nth[from + i]] ?? ""}</span>))}
            </span>
          );
        })}
      </p>
      <div className="game-word" style={{ "--n": 6 } as React.CSSProperties} role="group" aria-label="Vowels">
        {[..."aeiou"].map((v) => (
          <button key={v} type="button" className="game-key" disabled={done} onClick={() => add(v)}>
            {v}
          </button>
        ))}
        <button type="button" className="game-key game-key-soft" disabled={done || !put} onClick={() => setPut(put.slice(0, -1))} aria-label="Delete">
          <Delete className="size-6" aria-hidden />
        </button>
      </div>
    </>
  );
}

/** None of these looks the same when it is turned or seen in a mirror. */
const SHAPES = ["M13 8v24h14", "M13 32V8h15M13 19h10", "M13 32V8h9a7 7 0 0 1 0 14h-9", "M12 33V7l17 7-17 7", "M26 33V8L11 25h21", "M27 8H16v18a6 6 0 0 1-6 6", "M14 8v24h17v-8h-9V8Z", "M20 32V16m0 9h8m-8-4h5M20 16a5 5 0 1 1 0-10 5 5 0 0 1 0 10"];
const FACING = ["up", "right", "down", "left"];
function Spot({ puzzle: p, answer, done }: BoardProps<"spot">) {
  const [out, setOut] = useState<number[]>([]);
  return (
    <div className="game-spot" style={{ "--n": p.size } as React.CSSProperties} role="group" aria-label="Tiles">
      {Array.from({ length: p.size ** 2 }, (_, i) => {
        const odd = i === p.answer, turn = odd ? p.odd.turn : p.turn, flip = odd && p.odd.flip;
        return (
          <button key={i} type="button" className="game-tile" disabled={out.includes(i) || done} data-state={out.includes(i) ? "wrong" : done && odd ? "right" : undefined} aria-label={`Row ${Math.floor(i / p.size) + 1}, ${(i % p.size) + 1}: points ${FACING[turn]}${flip ? ", mirrored" : ""}`} onClick={() => !answer(String(i)) && setOut([...out, i])}>
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d={SHAPES[p.shape]} transform={`rotate(${turn * 90} 20 20)${flip ? " translate(40 0) scale(-1 1)" : ""}`} />
            </svg>
          </button>
        );
      })}
    </div>
  );
}

function Lights({ puzzle: p, answer, done }: BoardProps<"lights">) {
  const [keys, setKeys] = useState<number[]>([]);
  const lit = keys.reduce(press, p.lit);
  function tap(i: number) {
    const next = [...keys, i].slice(-60);
    setKeys(next);
    if (next.reduce(press, p.lit) === ALL_LIT) answer(next.join(""));
  }
  return (
    <>
      <p className="game-tip">Pressing a window also switches the ones above, below and beside it. It can be done in {p.least} presses.</p>
      <div className="game-house" role="group" aria-label="Windows">
        {Array.from({ length: 9 }, (_, i) => (
          <button key={i} type="button" className="game-window" data-lit={!!(lit & (1 << i)) || undefined} disabled={done} aria-label={`Window ${i + 1}, ${lit & (1 << i) ? "lit" : "dark"}`} onClick={() => tap(i)} />
        ))}
      </div>
      <button type="button" className="puzzle-small" disabled={!keys.length || done} onClick={() => setKeys([])}>
        <RotateCcw aria-hidden /> Start again
      </button>
    </>
  );
}

function Sudoku({ puzzle: p, answer, done }: BoardProps<"sudoku">) {
  const [cells, setCells] = useState(p.given);
  const [at, setAt] = useState(p.given.indexOf("."));
  const [bad, setBad] = useState(false);
  function put(d: string) {
    if (done || bad || p.given[at] !== ".") return;
    const next = cells.slice(0, at) + d + cells.slice(at + 1);
    setCells(next);
    if (next.includes(".")) {
      // Moves on to the next empty square, so that a row can be typed.
      if (d !== ".") setAt([...next].findIndex((c, k) => c === "." && k > at) >= 0 ? [...next].findIndex((c, k) => c === "." && k > at) : next.indexOf("."));
    } else if (!answer(next)) {
      setBad(true);
      setTimeout(() => setBad(false), 650);
    }
  }
  useKeys((k) => (k === "backspace" ? put(".") : /[1-4]/.test(k) && put(k)));
  return (
    <>
      <div className="game-sudoku" data-state={done ? "right" : bad ? "wrong" : undefined} role="group" aria-label="Squares">
        {[...cells].map((c, i) => (
          <button key={i} type="button" className="game-cell" data-given={p.given[i] !== "." || undefined} aria-pressed={at === i} disabled={done || p.given[i] !== "."} aria-label={`Row ${(i >> 2) + 1}, column ${(i % 4) + 1}: ${c === "." ? "empty" : c}`} onClick={() => setAt(i)}>
            {c !== "." && <span key={c}>{c}</span>}
          </button>
        ))}
      </div>
      <div className="game-word" style={{ "--n": 5 } as React.CSSProperties} role="group" aria-label="Numbers">
        {[..."1234"].map((d) => (
          <button key={d} type="button" className="game-key" disabled={done} onClick={() => put(d)}>
            {d}
          </button>
        ))}
        <button type="button" className="game-key game-key-soft" disabled={done} onClick={() => put(".")} aria-label="Clear the square">
          <Delete className="size-6" aria-hidden />
        </button>
      </div>
    </>
  );
}

const some = (n: number, what: string) => (n ? `${n} right ${n > 1 ? "digits" : "digit"} ${what}` : "");
function Code({ puzzle: p, answer, done }: BoardProps<"code">) {
  const [put, setPut] = useState("");
  const [bad, setBad] = useState(false);
  function add(d: string) {
    if (done || bad || put.includes(d) || put.length > 2) return;
    const next = put + d;
    setPut(next);
    if (next.length === 3 && !answer(next)) {
      setBad(true);
      setTimeout(() => {
        setPut("");
        setBad(false);
      }, 650);
    }
  }
  useKeys((k) => (k === "backspace" ? !done && !bad && setPut(put.slice(0, -1)) : /\d/.test(k) && add(k)));
  return (
    <div className="game-safe">
      <ul className="game-tries">
        {p.clues.map((c) => (
          <li key={c.guess}>
            <b>
              {[...c.guess].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </b>
            <span>{[some(c.place, "in the right place"), some(c.other, "in the wrong place")].filter(Boolean).join(", ") || "Nothing is right"}</span>
          </li>
        ))}
      </ul>
      <div className="grid justify-items-start gap-3">
        <div className="game-word" data-state={done ? "right" : bad ? "wrong" : undefined} style={{ "--n": 3 } as React.CSSProperties} role="group" aria-label="Your code">
          {[0, 1, 2].map((k) => (
            <button key={k} type="button" className="game-slot" disabled={k >= put.length || done} onClick={() => setPut(put.slice(0, k))} aria-label={put[k] ? `Take back ${put[k]}` : "Empty place"}>
              {put[k] && <span>{put[k]}</span>}
            </button>
          ))}
        </div>
        <div className="game-pad" role="group" aria-label="Digits">
          {[..."1234567890"].map((d) => (
            <button key={d} type="button" className="game-key" disabled={done || put.includes(d)} onClick={() => add(d)}>
              {d}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
