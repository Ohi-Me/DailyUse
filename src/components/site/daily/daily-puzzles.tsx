"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useMinutesToNext } from "@/lib/use-minutes";
import { useNear } from "@/lib/use-gaze";

const Waiting = () => (
  <div className="game" aria-busy="true">
    <p className="game-lead">Words, logic, sharp eyes and a little maths. Everyone gets the same ten today, on one clock.</p>
  </div>
);
/** The puzzles are only fetched when somebody comes near them. */
const Game = dynamic(() => import("./game"), { ssr: false, loading: Waiting });

export function DailyPuzzles() {
  const box = useRef<HTMLDivElement>(null), near = useNear(box, "250px");
  return <div ref={box}>{near ? <Game /> : <Waiting />}</div>;
}

export function NextPuzzles() {
  const m = useMinutesToNext();
  return <>{m === null ? "New puzzles every day" : m >= 60 ? `Ten new ones in ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `Ten new ones in ${m} min`}</>;
}
