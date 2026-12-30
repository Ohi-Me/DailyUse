"use client";

import { useSyncExternalStore } from "react";
import type { Provider } from "./identity";
import { parseLook, type Look } from "./look";

/**
 * "My space": an optional profile kept only in this browser. There is no account and no server: signing in just
 * means the visitor gave a name (typed, or read from Google or Microsoft), and signing out erases everything stored here.
 */
export interface Profile {
  name: string;
  /** One of the AUDIENCES ids; decides the first suggestions. */
  audience: string;
  hue: number;
  since: string;
  /** A character id, "photo" or "letter". */
  pic: string;
  /** Skin, hair, clothes and glasses chosen for the character. */
  look?: Look;
  /** The visitor's own picture as a small data URL, kept only here. */
  photo?: string;
  /** Where the name came from, when it wasn't typed. */
  via?: Provider;
}

const PROFILE = "du-profile", COUNTS = "du-counts", AUDIENCE = "du-audience", DAYS = "du-days", PUZZLE = "du-puzzle";
/** Everything the site and its tools store starts with one of these. */
const OURS = /^(du-|dailyuse:)/;
export const SPACE_HUES = [50, 155, 200, 250, 300, 350];

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, parse: (x: unknown) => T): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    // Storage blocked: behave as if nothing is saved.
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T;
  try {
    value = parse(raw === null ? undefined : JSON.parse(raw));
  } catch {
    value = parse(undefined);
  }
  cache.set(key, { raw, value });
  return value;
}

/** False when the browser refuses to store it (private mode or full), so the page can say so. */
function write(key: string, value: string | null): boolean {
  let ok = true;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    ok = false;
  }
  listeners.forEach((l) => l());
  return ok;
}

export function parseProfile(x: unknown): Profile | null {
  if (typeof x !== "object" || x === null) return null;
  const p = x as Record<string, unknown>;
  if (typeof p.name !== "string" || !p.name.trim()) return null;
  return {
    name: p.name.trim().slice(0, 40),
    audience: typeof p.audience === "string" ? p.audience : "popular",
    hue: typeof p.hue === "number" && SPACE_HUES.includes(p.hue) ? p.hue : SPACE_HUES[0],
    since: typeof p.since === "string" ? p.since : "",
    pic: p.pic === "photo" && !isPhoto(p.photo) ? "letter" : typeof p.pic === "string" ? p.pic.slice(0, 20) : "letter",
    look: parseLook(p.look),
    photo: isPhoto(p.photo) ? p.photo : undefined,
    via: p.via === "google" || p.via === "microsoft" ? p.via : undefined,
  };
}

/** Only a small, plain picture is accepted, whatever ends up in storage. */
const isPhoto = (x: unknown): x is string => typeof x === "string" && x.length < 120_000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(x);

const NO_DAYS: readonly string[] = Object.freeze([]);
/** Days a visitor with a space used a tool, newest last. */
export function parseDays(x: unknown): readonly string[] {
  return Array.isArray(x) ? x.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-60) : NO_DAYS;
}
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** The current Monday-to-Sunday week, for the row of suns in My space. */
export function weekOf(now: Date, days: readonly string[]) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return { key: dayKey(d), label: d.toLocaleDateString("en", { weekday: "short" }), used: days.includes(dayKey(d)), today: dayKey(d) === dayKey(now) };
  });
}

export type Counts = Readonly<Record<string, number>>;
const NO_COUNTS: Counts = Object.freeze({});
export function parseCounts(x: unknown): Counts {
  if (typeof x !== "object" || x === null || Array.isArray(x)) return NO_COUNTS;
  return Object.fromEntries(Object.entries(x).filter((e): e is [string, number] => typeof e[1] === "number" && e[1] > 0));
}

/** undefined on the server and the first render, then the profile or null. */
export const useProfile = () => useSyncExternalStore<Profile | null | undefined>(subscribe, () => read(PROFILE, parseProfile), () => undefined);
export const useDays = () => useSyncExternalStore(subscribe, () => read(DAYS, parseDays), () => NO_DAYS);
export const useCounts = () => useSyncExternalStore(subscribe, () => read(COUNTS, parseCounts), () => NO_COUNTS);

export function saveProfile(p: Omit<Profile, "since"> & { since?: string }) {
  saveAudience(p.audience);
  return write(PROFILE, JSON.stringify({ ...p, name: p.name.trim().slice(0, 40), since: p.since || new Date().toISOString().slice(0, 10) }));
}

/** The last day whose number puzzle was solved in this browser. */
export const usePuzzleDay = () => useSyncExternalStore(subscribe, () => read(PUZZLE, (x) => (typeof x === "string" ? x : "")), () => "");
export const savePuzzleDay = (day: string) => write(PUZZLE, JSON.stringify(day));

/** Counted only for people who made a space, so nobody else is profiled. */
export function countUse(slug: string) {
  if (!read(PROFILE, parseProfile)) return;
  const days = read(DAYS, parseDays), today = dayKey(new Date());
  if (!days.includes(today)) write(DAYS, JSON.stringify([...days, today].slice(-60)));
  const c = read(COUNTS, parseCounts);
  write(COUNTS, JSON.stringify({ ...c, [slug]: Math.min(999, (c[slug] ?? 0) + 1) }));
}

export const readAudience = () => {
  try {
    return localStorage.getItem(AUDIENCE) ?? "";
  } catch {
    return "";
  }
};
export const useAudience = () => useSyncExternalStore(subscribe, readAudience, () => "");
export const saveAudience = (id: string) => write(AUDIENCE, id);

/** Drafts and history that single tools keep, such as the notepad or habit tracker. */
export function storedDrafts(): { key: string; label: string; size: number }[] {
  try {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith("dailyuse:"))
      .map((k) => ({ key: k, label: k.slice(9).replace(/[-:._]+/g, " ").replace(/^./, (c) => c.toUpperCase()), size: (localStorage.getItem(k) ?? "").length }))
      .sort((a, b) => a.label.localeCompare(b.label));
  } catch {
    return [];
  }
}
export const removeDraft = (key: string) => write(key, null);

/** Signs out: removes the profile, history, favourites and every tool draft. Files are cleared separately. */
export function eraseSpace() {
  try {
    for (const k of Object.keys(localStorage)) if (OURS.test(k)) localStorage.removeItem(k);
  } catch {
    // Nothing was stored.
  }
  listeners.forEach((l) => l());
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
}
