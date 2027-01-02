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

const PROFILE = "du-profile", COUNTS = "du-counts", AUDIENCE = "du-audience", DAYS = "du-days", PUZZLE = "du-puzzle", DAILY = "du-daily", PLAYER = "du-player", PAST = "du-daily-past", REMEMBER = "du-remember", CURRENCY = "du-currency";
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

/** One round of the ten daily puzzles, as far as it got. `answers` holds "" for a puzzle that was passed. */
export interface Round {
  day: string;
  started: number;
  /** Played for the leaderboard: the server holds the clock too. */
  ranked: boolean;
  answers: string[];
  /** What each puzzle took. */
  times: number[];
  wrong: number;
  /** The final time, once all ten are done. */
  ms?: number;
  /** Whether the leaderboard has it, or why not. */
  sent?: boolean | string;
}
const isTime = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;
export function parseRound(x: unknown): Round | null {
  if (typeof x !== "object" || x === null) return null;
  const r = x as Record<string, unknown>;
  if (typeof r.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r.day) || !isTime(r.started) || !Number.isInteger(r.wrong) || !isTime(r.wrong)) return null;
  if (!Array.isArray(r.answers) || r.answers.length > 10 || !r.answers.every((a) => typeof a === "string" && a.length <= 80)) return null;
  if (!Array.isArray(r.times) || r.times.length !== r.answers.length || !r.times.every(isTime)) return null;
  if (r.answers.length === 10 && !isTime(r.ms)) return null;
  return { day: r.day, started: r.started, ranked: r.ranked === true, answers: r.answers, times: r.times, wrong: r.wrong, ms: r.answers.length === 10 ? (r.ms as number) : undefined, sent: r.sent === true ? true : typeof r.sent === "string" ? r.sent.slice(0, 200) : undefined };
}
export const useRound = () => useSyncExternalStore<Round | null | undefined>(subscribe, () => read(DAILY, parseRound), () => undefined);
export const saveRound = (r: Round) => write(DAILY, JSON.stringify(r));

/** Who this browser is on the leaderboard: a random number that only this browser knows, and the name and face to show. */
export interface Player { id: string; name: string; face: string }
export function parsePlayer(x: unknown): Player | null {
  const p = (typeof x === "object" && x !== null ? x : {}) as Record<string, unknown>;
  return typeof p.id === "string" && /^[0-9a-f]{32}$/.test(p.id) && typeof p.name === "string" && typeof p.face === "string" ? { id: p.id, name: p.name.slice(0, 40), face: p.face.slice(0, 20) } : null;
}
export const usePlayer = () => useSyncExternalStore<Player | null | undefined>(subscribe, () => read(PLAYER, parsePlayer), () => undefined);
export const readPlayer = () => read(PLAYER, parsePlayer);
export const savePlayer = (p: Player | null) => write(PLAYER, p && JSON.stringify(p));

/** My own finished rounds, newest first, for the days without a leaderboard. */
export interface Past { day: string; solved: number; ms: number }
const NO_PAST: readonly Past[] = Object.freeze([]);
export function parsePast(x: unknown): readonly Past[] {
  return Array.isArray(x) ? x.filter((p): p is Past => typeof p === "object" && p !== null && /^\d{4}-\d{2}-\d{2}$/.test(String(p.day)) && isTime(p.solved) && p.solved <= 10 && isTime(p.ms)).slice(0, 14) : NO_PAST;
}
export const usePast = () => useSyncExternalStore(subscribe, () => read(PAST, parsePast), () => NO_PAST);
export const addPast = (p: Past) => write(PAST, JSON.stringify([p, ...read(PAST, parsePast).filter((x) => x.day !== p.day)].slice(0, 14)));

/**
 * Whether this browser may remember which tools are used, for suggestions: "yes", "no", or "" while nobody has answered.
 * Making a space is a yes as well, until it is switched off there.
 */
export type Remember = "yes" | "no" | "";
const parseRemember = (x: unknown): Remember => (x === "yes" || x === "no" ? x : "");
const readRemember = (): Remember => read(REMEMBER, parseRemember) || (read(PROFILE, parseProfile) ? "yes" : "");
/** undefined on the server and the first render. */
export const useRemember = () => useSyncExternalStore<Remember | undefined>(subscribe, readRemember, () => undefined);
/** Saying no also forgets what was remembered so far. */
export function saveRemember(yes: boolean) {
  if (!yes) for (const k of [COUNTS, DAYS]) write(k, null);
  return write(REMEMBER, JSON.stringify(yes ? "yes" : "no"));
}

/** Counted only for people who said yes, so nobody else is profiled. */
export function countUse(slug: string) {
  if (readRemember() !== "yes") return;
  const days = read(DAYS, parseDays), today = dayKey(new Date());
  if (!days.includes(today)) write(DAYS, JSON.stringify([...days, today].slice(-60)));
  const c = read(COUNTS, parseCounts);
  write(COUNTS, JSON.stringify({ ...c, [slug]: Math.min(999, (c[slug] ?? 0) + 1) }));
}

/** The currency somebody chose on the coffee page, or "" to go by where they are. */
export const useCurrencyChoice = () => useSyncExternalStore<string | undefined>(subscribe, () => read(CURRENCY, (x) => (typeof x === "string" ? x : "")), () => undefined);
export const saveCurrency = (c: string) => write(CURRENCY, JSON.stringify(c));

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
  // The leaderboard is the one thing kept outside this browser, so it is told as well.
  const player = readPlayer();
  if (player) void fetch("/api/board/remove", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: player.id }), keepalive: true }).catch(() => {});
  try {
    for (const k of Object.keys(localStorage)) if (OURS.test(k)) localStorage.removeItem(k);
  } catch {
    // Nothing was stored.
  }
  listeners.forEach((l) => l());
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
}
