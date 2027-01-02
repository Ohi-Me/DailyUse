"use client";

import { useSyncExternalStore } from "react";

/**
 * Favourites and recently used tools, kept only in this browser (localStorage). Values are tool slugs.
 * Server render and the first client render see empty lists, so the HTML always matches.
 */
const KEYS = { favs: "du-favs", recent: "du-recent" } as const;
type Kind = keyof typeof KEYS;
const MAX_RECENT = 8;
const EMPTY: readonly string[] = Object.freeze([]);

const listeners = new Set<() => void>();
const cache: Partial<Record<Kind, { raw: string | null; list: readonly string[] }>> = {};

function read(kind: Kind): readonly string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEYS[kind]);
  } catch {
    return EMPTY;
  }
  const hit = cache[kind];
  if (hit && hit.raw === raw) return hit.list;
  let list: readonly string[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) list = parsed.filter((x): x is string => typeof x === "string");
  } catch {
    list = EMPTY;
  }
  cache[kind] = { raw, list };
  return list;
}

function write(kind: Kind, list: string[]) {
  try {
    localStorage.setItem(KEYS[kind], JSON.stringify(list));
  } catch {
    // Storage full or blocked (private mode): the feature quietly does nothing.
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => (e.key === null || e.key === KEYS.favs || e.key === KEYS.recent) && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useToolList(kind: Kind): readonly string[] {
  return useSyncExternalStore(subscribe, () => read(kind), () => EMPTY);
}

export function toggleFavourite(slug: string) {
  const favs = read("favs");
  write("favs", favs.includes(slug) ? favs.filter((s) => s !== slug) : [slug, ...favs]);
}

export function recordVisit(slug: string) {
  const recent = read("recent");
  if (recent[0] === slug) return;
  write("recent", [slug, ...recent.filter((s) => s !== slug)].slice(0, MAX_RECENT));
}

export function clearRecent() {
  write("recent", []);
}
