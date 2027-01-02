import { useCallback, useEffect, useState } from "react";
import type { Boards, Supporter } from "@/server/boards";
import { readPlayer } from "./space";

export type { Boards, Supporter };
export type Row = Boards["today"][number];
const CHANGED = "du-board";
export const boardChanged = () => window.dispatchEvent(new Event(CHANGED));

/** Talks to our own server. `status` 0 means that it could not be reached. */
export async function call<T>(path: string, body?: unknown): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  try {
    const me = body === undefined ? readPlayer() : null;
    const r = await fetch(`/api/${path}`, body === undefined ? { headers: me ? { "X-Player": me.id } : {}, cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data: unknown = await r.json();
    if (r.ok) return { ok: true, data: data as T };
    return { ok: false, status: r.status, error: String((data as { error?: unknown }).error ?? "Something went wrong.") };
  } catch {
    return { ok: false, status: 0, error: "The leaderboard can’t be reached right now." };
  }
}

/** The leaderboard, read again when a round ends and when the visitor comes back to the page. "closed" when there is none. */
export function useBoards(): Boards | "closed" | undefined {
  const [boards, setBoards] = useState<Boards | "closed">();
  const load = useCallback(() => {
    void call<Boards>("board").then((r) => setBoards((old) => (r.ok ? r.data : (old ?? "closed"))));
  }, []);
  useEffect(() => {
    load();
    const back = () => document.visibilityState === "visible" && load();
    window.addEventListener(CHANGED, load);
    document.addEventListener("visibilitychange", back);
    return () => {
      window.removeEventListener(CHANGED, load);
      document.removeEventListener("visibilitychange", back);
    };
  }, [load]);
  return boards;
}
