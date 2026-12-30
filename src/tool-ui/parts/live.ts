"use client";

/**
 * Helpers for live, interactive tools (timers, planners, trackers): a ticking clock, state saved in this browser's
 * localStorage, a short beep via Web Audio, and time formatting. Nothing here talks to a server.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { lockDocument } from "@/engines/security/sanitize";
import { downloadBlob } from "@/lib/files";
import { keepGood, sameShape } from "./shape";

/** Re-renders every `ms` while `active`; returns Date.now() (0 during prerender so static HTML never holds a time). */
export function useNow(ms = 250, active = true): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, ms);
    return () => clearInterval(id);
  }, [ms, active]);
  return now;
}

/** True once mounted in the browser: gate anything that depends on the clock, locale or localStorage. */
export function useMounted(): boolean {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}

/** Storage keys the tools on this page have read, so an error screen can offer to reset exactly those. */
export const usedKeys = new Set<string>();

/**
 * useState that persists to localStorage under `dailyuse:<key>`. Loads after mount (no hydration mismatch);
 * corrupt or missing data falls back to `initial`. `sample` describes good data for stores that start empty or null. Pass key=null to keep state in memory only.
 */
export function useStoredState<T>(key: string | null, initial: T, sample?: unknown): [T, (next: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  const full = key ? `dailyuse:${key}` : null;
  const shape = useRef(sample);
  useEffect(() => {
    if (full) {
      usedKeys.add(full);
      try {
        const raw = localStorage.getItem(full);
        if (raw != null) {
          // Parsed here, not in the updater: an error thrown there would reach the page.
          const data: unknown = JSON.parse(raw);
          setValue((prev) => (shape.current === undefined ? sameShape(data, prev) : keepGood(data, shape.current, prev)));
        }
      } catch { /* ignore unreadable data */ }
    }
    setLoaded(true);
  }, [full]);
  const set = useCallback((next: T | ((prev: T) => T)) => {
    setValue((prev) => {
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      if (full) { try { localStorage.setItem(full, JSON.stringify(v)); } catch { /* storage full or blocked */ } }
      return v;
    });
  }, [full]);
  return [value, set, loaded];
}

let audio: AudioContext | null = null;
/** A short, gentle beep (or `count` beeps). Needs a prior user gesture on the page, which starting a timer is. */
export function beep(count = 3, freq = 880) {
  try {
    audio ??= new AudioContext();
    const t0 = audio.currentTime + 0.05;
    for (let i = 0; i < count; i++) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0 + i * 0.35);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + i * 0.35 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.35 + 0.25);
      o.connect(g).connect(audio.destination);
      o.start(t0 + i * 0.35);
      o.stop(t0 + i * 0.35 + 0.3);
    }
  } catch { /* audio unavailable */ }
}

/** Unlocks audio inside a click handler so later beeps (from timers) are allowed to play. */
export function primeAudio() {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { /* ignore */ }
}

/** 3723456 ms → "1:02:03" (or "1:02:03.45" with hundredths); under an hour → "02:03". */
export function fmtDuration(ms: number, hundredths = false): string {
  const neg = ms < 0;
  const t = Math.abs(ms);
  const h = Math.floor(t / 3_600_000), m = Math.floor((t % 3_600_000) / 60_000), s = Math.floor((t % 60_000) / 1000);
  const cs = Math.floor((t % 1000) / 10);
  const core = h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${neg ? "-" : ""}${core}${hundredths ? `.${String(cs).padStart(2, "0")}` : ""}`;
}

/** Sets document.title while `title` is non-null (e.g. a running timer), restoring the original afterwards. */
export function useTitle(title: string | null) {
  const original = useRef<string | null>(null);
  useEffect(() => {
    original.current ??= document.title;
    document.title = title ?? original.current;
  }, [title]);
  useEffect(() => () => { if (original.current) document.title = original.current; }, []);
}

/** Saves text as a download. */
export function downloadText(name: string, text: string, type = "text/plain;charset=utf-8") {
  downloadBlob(new Blob([text], { type }), name);
}

/** Single-key shortcuts that ignore typing in fields and modified keys. */
export function useKey(handler: (e: KeyboardEvent) => void) {
  const ref = useRef(handler);
  useEffect(() => { ref.current = handler; });
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName))) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      ref.current(e);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
}

/** Opens the browser's print dialog for an HTML document, where "Save as PDF" keeps real, selectable text. */
export function printHtml(html: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  // No allow-scripts: a pasted or uploaded HTML file must never run code in this origin. allow-modals permits print().
  frame.setAttribute("sandbox", "allow-same-origin allow-modals");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  frame.srcdoc = lockDocument(html);
  frame.onload = () => {
    const w = frame.contentWindow;
    if (!w) return;
    w.focus();
    w.print();
    setTimeout(() => frame.remove(), 60_000);
  };
  document.body.appendChild(frame);
}
