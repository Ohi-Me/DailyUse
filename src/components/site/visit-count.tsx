"use client";

import { useEffect } from "react";
import { call } from "@/lib/boards";

export const COUNTED = "du-counted";
const KEY = "du-visit";

/** Adds one to today's number of visits, once a day for each browser. Nothing about the visitor goes with it. */
export function VisitCount() {
  useEffect(() => {
    // Only a page that somebody really looks at for a few seconds is a visit.
    const t = setTimeout(async () => {
      const today = new Date().toISOString().slice(0, 10);
      try {
        if (navigator.webdriver || document.visibilityState !== "visible" || localStorage.getItem(KEY) === today) return;
        // Written first, so that two open tabs or a slow answer don't count twice.
        localStorage.setItem(KEY, today);
      } catch {
        // Without storage every page would count again, so such a browser isn't counted.
        return;
      }
      if ((await call("visits", {})).ok) window.dispatchEvent(new Event(COUNTED));
    }, 4000);
    return () => clearTimeout(t);
  }, []);
  return null;
}
