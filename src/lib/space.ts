"use client";

import { useSyncExternalStore } from "react";

/**
 * "My space": an optional profile kept only in this browser. There is no account and no server: signing in just
 * means the visitor gave a name, and signing out erases everything stored here.
 */
export interface Profile {
  name: string;
  /** One of the AUDIENCES ids; decides the first suggestions. */
  audience: string;
  hue: number;
  since: string;
}

const PROFILE = "du-profile", COUNTS = "du-counts", AUDIENCE = "du-audience";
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
  };
}

export type Counts = Readonly<Record<string, number>>;
const NO_COUNTS: Counts = Object.freeze({});
export function parseCounts(x: unknown): Counts {
  if (typeof x !== "object" || x === null || Array.isArray(x)) return NO_COUNTS;
  return Object.fromEntries(Object.entries(x).filter((e): e is [string, number] => typeof e[1] === "number" && e[1] > 0));
}

/** undefined on the server and the first render, then the profile or null. */
export const useProfile = () => useSyncExternalStore<Profile | null | undefined>(subscribe, () => read(PROFILE, parseProfile), () => undefined);
export const useCounts = () => useSyncExternalStore(subscribe, () => read(COUNTS, parseCounts), () => NO_COUNTS);

export function saveProfile(p: Omit<Profile, "since"> & { since?: string }) {
  saveAudience(p.audience);
  return write(PROFILE, JSON.stringify({ ...p, name: p.name.trim().slice(0, 40), since: p.since || new Date().toISOString().slice(0, 10) }));
}

/** Counted only for people who made a space, so nobody else is profiled. */
export function countUse(slug: string) {
  if (!read(PROFILE, parseProfile)) return;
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
