"use client";

import { ArrowRight, CaseSensitive, Check, Eye, Globe, Grid2x2, Lamp, Link2, LockKeyhole, MessageCircleQuestion, Minus, Share2, Shapes, Shuffle, TrendingUp, Users, Calculator } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { dailySet, dailyTypes, PER_DAY, WRONG_MS, clock } from "@/engines/puzzles/daily";
import { check, TYPES, type Puzzle, type TypeId } from "@/engines/puzzles/make";
import { boardChanged, call } from "@/lib/boards";
import { burst } from "@/lib/burst";
import { isCharacter, type CharacterId } from "@/lib/cast";
import { NAME_MAX, publicName } from "@/lib/public-name";
import { addPast, countUse, savePlayer, saveRound, usePlayer, useProfile, useRound, type Player, type Round } from "@/lib/space";
import { usePuzzleDate } from "@/lib/use-minutes";
import { Character } from "../characters";
import { Board } from "./boards";

const ICONS: Record<TypeId, typeof Eye> = { numbers: Calculator, scramble: Shuffle, vowels: CaseSensitive, riddle: MessageCircleQuestion, odd: Shapes, links: Link2, world: Globe, next: TrendingUp, order: Users, spot: Eye, lights: Lamp, sudoku: Grid2x2, code: LockKeyhole };
const nameOf = (id: TypeId) => TYPES.find((t) => t.id === id)!.name;
const FACES: CharacterId[] = ["owl", "tiger", "panda", "robot", "rabbit", "astronaut", "ninja", "elephant"];
/** How long a right answer is celebrated before the next puzzle comes. */
const CHEER_MS = 1_150;
const place = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

/** Puzzles differ in height, so the page may have moved past the top of the next one. */
function bringBack(el: Element | null | undefined) {
  const top = el?.getBoundingClientRect().top ?? 100;
  if (top < 90) window.scrollBy({ top: top - 110, behavior: "smooth" });
}

/** The ten puzzles of the day: a start, ten boards on one clock, and a result. A round is kept, so it survives a reload. */
export default function DailyGame() {
  const day = usePuzzleDate(), saved = useRound();
  /** The board stays for a moment after the last answer, to celebrate it. */
  const [cheering, setCheering] = useState(false);
  const set = useMemo(() => (day ? dailySet(day) : []), [day]);
  if (!day || saved === undefined) return <div className="game" aria-busy="true" />;
  const round = saved?.day === day ? saved : null;
  if (!round) return <Start day={day} />;
  if (round.answers.length < PER_DAY || cheering) return <Play key={day} set={set} round={round} onCheer={setCheering} />;
  return <Result set={set} round={round} />;
}

/** Ten small windows, one for each puzzle. They light up when it is solved. */
function Progress({ types, round, at }: { types: TypeId[]; round?: { answers: string[] }; at?: number }) {
  return (
    <ol className="game-row" aria-label="Today’s puzzles">
      {types.map((t, i) => {
        const Icon = ICONS[t], a = round?.answers[i], state = a === undefined ? undefined : a ? "right" : "passed";
        return (
          <li key={t} data-state={state} data-now={i === at || undefined} title={nameOf(t)}>
            <Icon aria-hidden />
            <span className="sr-only">
              {nameOf(t)}
              {state === "right" ? ", solved" : state ? ", passed" : ""}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Start({ day }: { day: string }) {
  const player = usePlayer(), profile = useProfile();
  const [name, setName] = useState<string>();
  const [face, setFace] = useState<string>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const mine = profile && isCharacter(profile.pic) ? profile.pic : null;
  const shownName = name ?? player?.name ?? profile?.name.slice(0, NAME_MAX) ?? "";
  const shownFace = face ?? (player?.face || mine || FACES[0]);
  const faces = mine && !FACES.includes(mine) ? [mine, ...FACES.slice(0, 7)] : FACES;

  function begin(ranked: boolean, started = Date.now()) {
    if (!saveRound({ day, started, ranked, answers: [], times: [], wrong: 0 })) toast.error("This browser is blocking storage, so the round can’t be kept.");
  }
  async function rank(e: React.FormEvent) {
    e.preventDefault();
    const good = publicName(shownName);
    if (!good) return setError("Please use a name with letters, up to 20 of them. Everyone can see it.");
    setBusy(true);
    const me: Player = { id: player?.id ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join(""), name: good, face: shownFace };
    const r = await call<{ started: number; now: number }>("board/start", me);
    setBusy(false);
    if (!r.ok && r.status !== 0 && r.status !== 503) return setError(r.error);
    if (r.ok) savePlayer(me);
    else toast("The leaderboard isn’t open right now, so this round is just for you.");
    begin(r.ok, r.ok ? Date.now() - (r.data.now - r.data.started) : undefined);
  }

  return (
    <div className="game">
      <Progress types={dailyTypes(day).map((t) => t.id)} />
      <p className="game-lead">Words, logic, sharp eyes and a little maths. Everyone gets the same ten today, on one clock.</p>
      <form onSubmit={rank} className="game-start">
        <fieldset>
          <legend className="sr-only">Your face on the leaderboard</legend>
          <div className="game-faces">
            {faces.map((f) => (
              <label key={f} className="game-face">
                <input type="radio" name="face" value={f} checked={shownFace === f} onChange={() => setFace(f)} className="sr-only" aria-label={f} />
                {isCharacter(f) && <Character id={f} close />}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <input value={shownName} onChange={(e) => (setName(e.target.value), setError(""))} maxLength={40} autoComplete="nickname" placeholder="Name to show" aria-label="Name to show on the leaderboard" aria-invalid={!!error} className="game-name" />
          <button type="submit" className="game-go" disabled={busy}>
            {busy ? "Starting…" : "Play for the leaderboard"}
          </button>
        </div>
        {error && (
          <p role="alert" className="font-medium">
            {error}
          </p>
        )}
        <p className="text-sm">
          The clock starts at once. A wrong answer adds 10 seconds. Your name, face and time are shown to everyone for up to two weeks.{" "}
          <button type="button" className="font-semibold underline underline-offset-4" onClick={() => begin(false)}>
            Or just play
          </button>
          , and nothing leaves this browser.
        </p>
      </form>
    </div>
  );
}

function Clock({ from, extra, still }: { from: number; extra: number; still?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [still]);
  return (
    <span className="game-clock tabular" role="timer" aria-label="Time so far">
      {clock(Math.max(0, now - from) + extra)}
      {extra > 0 && (
        <i key={extra} aria-hidden="true">
          +10
        </i>
      )}
    </span>
  );
}

function Play({ set, round, onCheer }: { set: Puzzle[]; round: Round; onCheer: (on: boolean) => void }) {
  const [at, setAt] = useState(round.answers.length);
  const [mood, setMood] = useState<"right" | "wrong">();
  const [say, setSay] = useState("");
  /** When this puzzle came up, counted from the start of the round. */
  const [since, setSince] = useState(() => round.times.reduce((a, b) => a + b, 0));
  const stage = useRef<HTMLDivElement>(null), head = useRef<HTMLHeadingElement>(null), timer = useRef(0);
  const p = set[at], last = at === PER_DAY - 1;
  useEffect(() => () => clearTimeout(timer.current), []);

  function keep(a: string): Round {
    const spent = Date.now() - round.started, answers = [...round.answers, a], times = [...round.times, Math.max(0, spent - since)];
    const next: Round = { ...round, answers, times };
    if (answers.length === PER_DAY) next.ms = spent + round.wrong * WRONG_MS;
    saveRound(next);
    setSince(spent);
    if (answers.length === PER_DAY) void finish(next);
    return next;
  }
  function go() {
    setMood(undefined);
    setSay("");
    if (last) return onCheer(false);
    setAt(at + 1);
    // Tells a screen reader about the new puzzle, without moving the page.
    requestAnimationFrame(() => {
      head.current?.focus({ preventScroll: true });
      bringBack(head.current?.closest(".game"));
    });
  }
  function answer(a: string): boolean {
    if (mood === "right") return true;
    clearTimeout(timer.current);
    if (!check(p, a)) {
      saveRound({ ...round, wrong: round.wrong + 1 });
      setMood(undefined);
      requestAnimationFrame(() => setMood("wrong"));
      setSay("Not that one. 10 seconds added.");
      navigator.vibrate?.(60);
      timer.current = window.setTimeout(() => setMood(undefined), 700);
      return false;
    }
    if (last) onCheer(true);
    const next = keep(a);
    setMood("right");
    setSay(["Yes!", "Got it!", "Lovely.", "Spot on.", "Sharp!"][at % 5]);
    if (stage.current) burst(stage.current, last ? 70 : 24, last ? 1.5 : 1);
    timer.current = window.setTimeout(go, last ? 1_700 : CHEER_MS);
    return !!next;
  }
  function pass() {
    if (mood === "right") return;
    clearTimeout(timer.current);
    keep("");
    go();
  }

  return (
    <div className="game" data-mood={mood}>
      <div className="game-bar">
        <Progress types={set.map((x) => x.type)} round={round} at={at} />
        <Clock from={round.started} extra={round.wrong * WRONG_MS} />
      </div>
      <div ref={stage} className="game-stage" key={at}>
        <p className="game-kind">
          {at + 1} of {PER_DAY}: {nameOf(p.type)}
        </p>
        <h4 ref={head} tabIndex={-1} className="game-ask" data-long={p.ask.length > 60 || undefined}>
          {p.type === "links" ? p.ask.split(", ").map((w) => <span key={w}>{w}</span>) : p.ask}
        </h4>
        {p.type === "links" && <p className="game-tip">Which word goes with all three?</p>}
        {p.type === "vowels" && <p className="game-tip">Put the vowels back.</p>}
        {p.type === "scramble" && <p className="game-tip">Put the letters in order.</p>}
        <Board puzzle={p} answer={answer} done={mood === "right"} />
        {mood === "right" && (
          <span className="game-stamp" aria-hidden="true">
            <Check /> {clock(round.times[at] ?? 0)}
          </span>
        )}
      </div>
      <div className="flex min-h-10 items-center gap-4">
        <p className="font-semibold" aria-live="polite">
          {say}
        </p>
        {mood !== "right" && (
          <button type="button" className="puzzle-small ml-auto" onClick={pass}>
            Pass <ArrowRight aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

/** Keeps the result, and hands it to the leaderboard when the round was played for it. */
async function finish(r: Round) {
  countUse("daily-puzzles");
  addPast({ day: r.day, solved: r.answers.filter(Boolean).length, ms: r.ms! });
  if (r.ranked) await send(r);
}
async function send(r: Round) {
  const id = JSON.parse(localStorage.getItem("du-player") ?? "{}").id;
  const a = await call<{ solved: number; ms: number }>("board/finish", { id, day: r.day, answers: r.answers, wrong: r.wrong });
  // The answer may have been stored although its reply got lost.
  const done = a.ok || a.status === 409;
  saveRound({ ...r, ms: a.ok ? a.data.ms : r.ms, sent: done || a.error });
  if (done) boardChanged();
}

function Result({ set, round }: { set: Puzzle[]; round: Round }) {
  const player = usePlayer(), box = useRef<HTMLDivElement>(null);
  const [rank, setRank] = useState<{ n: number; of: number }>();
  const [open, setOpen] = useState(false);
  const solved = round.answers.filter(Boolean).length;
  useEffect(() => {
    if (round.sent !== true) return;
    let on = true;
    void call<{ you: { today?: { rank: number } }; players: { today: number } }>("board").then((r) => on && r.ok && r.data.you.today && setRank({ n: r.data.you.today.rank, of: r.data.players.today }));
    return () => {
      on = false;
    };
  }, [round.sent]);
  useEffect(() => {
    if (Date.now() - round.started - round.ms! < 30_000) bringBack(box.current);
    // Only when the result appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (rank && rank.n <= 3 && box.current && Date.now() - round.started - round.ms! < 60_000) burst(box.current, 50, 1.3);
  }, [rank, round]);

  async function share() {
    const text = `DailyUse, ten puzzles of ${round.day}: ${solved} of 10 in ${clock(round.ms!)}\n${round.answers.map((a) => (a ? "🟨" : "⬛")).join("")}\n${location.origin}/puzzles`;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        return await navigator.share({ text });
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

  return (
    <div ref={box} className="game" data-mood={solved === PER_DAY ? "won" : undefined}>
      <div className="game-ticket">
        {round.ranked && player && isCharacter(player.face) && (
          <span className="game-winner" aria-hidden="true">
            <Character id={player.face} />
          </span>
        )}
        <div>
          <p className="font-medium">{round.ranked && player ? player.name : solved === PER_DAY ? "All ten" : "Done for today"}</p>
          <p className="game-total tabular">{clock(round.ms!)}</p>
          <p>
            {solved} of {PER_DAY} solved{round.wrong > 0 && `, ${round.wrong} wrong ${round.wrong > 1 ? "answers" : "answer"}`}
            {rank && (
              <>
                . <strong>{rank.n === 1 ? "You lead today." : `You are ${place(rank.n)} of ${rank.of} today.`}</strong>
              </>
            )}
          </p>
        </div>
      </div>
      {typeof round.sent === "string" && (
        <p role="alert" className="font-medium">
          Your time isn’t on the leaderboard. {round.sent}{" "}
          <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void send(round)}>
            Try again
          </button>
        </p>
      )}
      <Progress types={set.map((p) => p.type)} round={round} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="puzzle-small" onClick={share}>
          <Share2 aria-hidden /> Challenge a friend
        </button>
        <button type="button" className="puzzle-small" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Hide the answers" : "See the answers"}
        </button>
        <Link href="/puzzles#board" className="puzzle-small">
          Leaderboard
        </Link>
      </div>
      {open && (
        <ol className="game-answers">
          {set.map((p, i) => (
            <li key={p.type} style={{ "--i": i } as React.CSSProperties}>
              <span data-state={round.answers[i] ? "right" : "passed"}>{round.answers[i] ? <Check aria-label="Solved" /> : <Minus aria-label="Passed" />}</span>
              <span className="min-w-0">
                <b>{nameOf(p.type)}</b>
                <span className="block">
                  {p.ask} <em>{p.why}</em>
                </span>
              </span>
              <span className="tabular">{clock(round.times[i])}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
