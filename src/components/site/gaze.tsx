"use client";

import { useRef } from "react";
import { useGaze } from "@/lib/use-gaze";

/** Whoever is tapped gives a little hop. */
function hop(e: React.PointerEvent) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const who = (e.target as Element).closest(".gaze")?.querySelector("svg");
  who?.animate([{ transform: "translateY(0)" }, { transform: "translateY(-9%)", offset: 0.4 }, { transform: "translateY(0)" }], {
    duration: 460,
    easing: "cubic-bezier(.3,.7,.4,1)",
    composite: "add",
  });
}

/**
 * A box of characters who watch the pointer. The drawings can arrive finished from the server, so a page only loads
 * the few lines that move the eyes.
 */
export function Gaze(props: { className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useGaze(box);
  return <div ref={box} aria-hidden="true" onPointerDown={hop} {...props} />;
}
