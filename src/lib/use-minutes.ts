"use client";

import { useSyncExternalStore } from "react";

const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
const everyMinute = (cb: () => void) => {
  const id = setInterval(cb, 20_000);
  return () => clearInterval(id);
};
/** Minutes since midnight on the visitor's clock; null on the server and the first render. */
export const useMinutes = () => useSyncExternalStore(everyMinute, nowMinutes, () => null);
