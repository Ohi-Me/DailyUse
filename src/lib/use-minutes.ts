"use client";

import { useSyncExternalStore } from "react";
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
/** Minutes since midnight on the visitor's clock; null on the server and the first render. */
export const useMinutes = () => useSyncExternalStore(everyMinute, nowMinutes, () => null);
