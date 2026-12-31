"use client";

import { useSyncExternalStore } from "react";
import { nextDayAt, puzzleDay } from "@/engines/puzzles/day";
import { dayKey } from "./space";

const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
const everyMinute = (cb: () => void) => {
  const id = setInterval(cb, 20_000);
  return () => clearInterval(id);
};
/** Today as 2026-12-30 on the visitor's calendar, moving on at midnight; null on the server and the first render. */
export const useToday = () => useSyncExternalStore(everyMinute, () => dayKey(new Date()), () => null);
/** The day of the shared puzzles, which turns at the same moment everywhere. */
export const usePuzzleDate = () => useSyncExternalStore(everyMinute, () => puzzleDay(Date.now()), () => null);
/** Whole minutes until the next ten puzzles. */
export const useMinutesToNext = () => useSyncExternalStore(everyMinute, () => Math.ceil((nextDayAt(Date.now()) - Date.now()) / 60_000), () => null);
/** Minutes since midnight on the visitor's clock; null on the server and the first render. */
export const useMinutes = () => useSyncExternalStore(everyMinute, nowMinutes, () => null);
