"use client";

import { useState } from "react";
import { clock } from "@/engines/puzzles/day";
import { boardChanged, call, useBoards, type Row } from "@/lib/boards";
import { isCharacter } from "@/lib/cast";
import { savePlayer, usePast, usePlayer } from "@/lib/space";
import { Character } from "../characters";
import { NextPuzzles } from "./daily-puzzles";

const Face = ({ row, close }: { row: Row; close?: boolean }) => (isCharacter(row.face) ? <Character id={row.face} close={close} /> : <b aria-hidden="true">{[...row.name][0]?.toUpperCase()}</b>);
const TABS = [["today", "Today"], ["week", "This week"]] as const;

/** Today's and this week's fastest. `compact` shows only the first three, and nothing at all while there is nobody. */
export function Leaderboard({ compact }: { compact?: boolean }) {
  const boards = useBoards(), player = usePlayer();
  const [tab, setTab] = useState<"today" | "week">("today");
  if (boards === undefined) return compact ? null : <div className="board" aria-busy="true" />;
  if (boards === "closed") return compact ? null : <Alone />;
  const rows = boards[tab], you = boards.you[tab], most = tab === "today" ? 10 : 70;
  if (compact && !boards.today.length && !boards.week.length) return null;

  async function leave() {
    if (!player || !confirm("Take your name and all your times off the leaderboard?")) return;
    const r = await call("board/remove", { id: player.id });
    if (r.ok) {
      savePlayer(null);
      boardChanged();
    }
  }

  return (
    <div className="board">
      <div className="board-top">
        <h3>Leaderboard</h3>
        <div className="board-tabs" role="group" aria-label="Which days">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {rows.length ? (
        <div key={tab} className="contents">
          <ol className="podium" aria-label="The first three">
            {rows.slice(0, 3).map((r, i) => (
              <li key={i} data-place={i + 1} data-you={r.you || undefined}>
                <span className="podium-door" aria-hidden="true">
                  <span>
                    <Face row={r} />
                  </span>
                </span>
                <span className="podium-step">
                  <span className="podium-name">{r.name}</span>
                  <span className="tabular">{clock(r.ms)}</span>
                  <span className="text-sm">
                    {r.solved}
                    {tab === "today" ? " of 10" : " solved"}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          {!compact && rows.length > 3 && (
            <ol className="board-list" start={4}>
              {rows.slice(3).map((r, i) => (
                <Line key={i} row={r} rank={i + 4} i={i} most={most} />
              ))}
            </ol>
          )}
          {!compact && you && you.rank > rows.length && (
            <ol className="board-list" start={you.rank}>
              <Line row={you} rank={you.rank} i={0} most={most} />
            </ol>
          )}
        </div>
      ) : (
        <p className="board-none">{tab === "today" ? "Nobody has finished today’s ten yet. The first door is open." : "Nobody has finished a round this week yet."}</p>
      )}
      <p className="board-foot">
        <span>
          <NextPuzzles />
          {tab === "week" && ". The week adds up all days from Monday"}.
        </span>
        {!compact && (boards.you.today || boards.you.week) && (
          <button type="button" className="underline underline-offset-4" onClick={leave}>
            Take me off the board
          </button>
        )}
      </p>
    </div>
  );
}

function Line({ row, rank, i, most }: { row: Row; rank: number; i: number; most: number }) {
  return (
    <li data-you={row.you || undefined} style={{ "--i": i } as React.CSSProperties}>
      <span className="tabular">{rank}</span>
      <span className="board-face" aria-hidden="true">
        <Face row={row} close />
      </span>
      <span className="min-w-0 truncate font-medium">
        {row.name}
        {row.you && " (you)"}
      </span>
      <span className="text-sm tabular" aria-label={`${row.solved} solved`}>
        {row.solved}
        {most === 10 && "/10"}
      </span>
      <span className="tabular font-semibold">{clock(row.ms)}</span>
    </li>
  );
}

/** Without a server there is nobody to compare with, so it shows this browser's own rounds. */
function Alone() {
  const past = usePast();
  return (
    <div className="board">
      <div className="board-top">
        <h3>Your last rounds</h3>
      </div>
      {past.length ? (
        <ol className="board-list">
          {past.slice(0, 7).map((p, i) => (
            <li key={p.day} style={{ "--i": i } as React.CSSProperties}>
              <span className="col-span-3 font-medium">{new Date(`${p.day}T12:00:00Z`).toLocaleDateString("en", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" })}</span>
              <span className="text-sm tabular">{p.solved}/10</span>
              <span className="font-semibold tabular">{clock(p.ms)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="board-none">Finish today’s ten and your time goes here.</p>
      )}
      <p className="board-foot">
        <span>
          The shared leaderboard isn’t open right now. <NextPuzzles />.
        </span>
      </p>
    </div>
  );
}
