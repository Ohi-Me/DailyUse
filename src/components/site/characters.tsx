"use client";

import dynamic from "next/dynamic";
import { castOf, closeUp, type CharacterId } from "@/lib/cast";
import type { Look } from "@/lib/look";

/** The drawings arrive only when a picture is about to be shown, so pages without one stay light. */
const Portrait = dynamic(() => import("./art").then((m) => m.Portrait), { ssr: false });

/** One profile character, in the colours a visitor chose. `close` is for small round pictures. */
export function Character({ id, look, close }: { id: CharacterId; look?: Look; close?: boolean }) {
  return <Portrait id={id} stock={castOf(id).stock} look={look} box={close ? closeUp(id) : undefined} />;
}
