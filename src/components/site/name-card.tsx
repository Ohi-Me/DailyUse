"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { isCharacter } from "@/lib/cast";
import { AUDIENCES } from "@/lib/day";
import { turnTo, useGaze } from "@/lib/use-gaze";
import { Character } from "./characters";
import { Icon } from "./icon";
import { Avatar, type Face } from "./my-space-avatar";

export interface CardHandle {
  /** Gives the card a small push, for example with every letter typed. */
  nudge: (by: number) => void;
  /** Makes the character look at a place on the screen. */
  look: (x: number, y: number) => void;
}

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The visitor's own card on a ribbon, with their character standing in a doorway. It swings like a real one: it can be
 * pulled aside and let go, it moves a little whenever something on it changes, and light runs across it as it passes.
 * Nothing runs while it hangs still.
 */
export function NameCard({ face, audience, line = "DailyUse", ref }: { face: Face; audience?: string; line?: string; ref?: Ref<CardHandle> }) {
  const hang = useRef<HTMLDivElement>(null);
  const glint = useRef<HTMLSpanElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const swing = useRef({ a: 0, v: 0, held: false, frame: 0 });
  const interest = AUDIENCES.find((x) => x.id === audience && x.id !== "popular");
  const name = face.name.trim();
  useGaze(hang);

  function go() {
    const s = swing.current;
    if (s.frame) return;
    const tick = () => {
      if (!s.held) {
        s.v = (s.v - s.a * 0.011) * 0.982;
        s.a += s.v;
      }
      const moving = s.held || Math.abs(s.a) > 0.05 || Math.abs(s.v) > 0.02;
      hang.current?.style.setProperty("transform", `rotate(${s.a.toFixed(2)}deg)`);
      if (glint.current) {
        glint.current.style.transform = `translateX(${(s.a * 14).toFixed(1)}%) skewX(-18deg)`;
        glint.current.style.opacity = moving ? Math.min(0.55, Math.abs(s.v) * 0.75).toFixed(2) : "0";
      }
      s.frame = moving ? requestAnimationFrame(tick) : 0;
    };
    s.frame = requestAnimationFrame(tick);
  }
  useImperativeHandle(ref, () => ({
    nudge(by) {
      if (still()) return;
      swing.current.v += by;
      go();
    },
    look(x, y) {
      if (picture.current && !still()) turnTo(picture.current, x, y);
    },
  }));
  useEffect(() => {
    const s = swing.current;
    if (!still()) {
      s.a = -13;
      go();
    }
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
  }, []);

  return (
    <div
      ref={hang}
      className="card-hang"
      onPointerDown={(e) => {
        swing.current.held = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const s = swing.current, top = e.currentTarget.parentElement?.getBoundingClientRect();
        if (!s.held || !top) return;
        const a = (-Math.atan2(e.clientX - (top.left + top.width / 2), Math.max(80, e.clientY - top.top)) * 180) / Math.PI;
        const next = Math.max(-38, Math.min(38, a));
        s.v = (next - s.a) * 0.3;
        s.a = next;
        go();
      }}
      onPointerUp={() => (swing.current.held = false)}
      onPointerCancel={() => (swing.current.held = false)}
    >
      <span className="card-ribbon" aria-hidden="true" />
      <div className="card" style={{ "--tile-h": face.hue } as React.CSSProperties}>
        <span className="card-slot" aria-hidden="true" />
        <div ref={picture} className="card-pic gaze">
          {isCharacter(face.pic) ? (
            <div key={face.pic} className="card-pop">
              <Character id={face.pic} look={face.look} />
            </div>
          ) : (
            <div key={`${face.pic}${face.photo?.length ?? 0}`} className="card-pop card-own">
              <Avatar {...face} name={name || "?"} className="h-full w-full text-7xl" />
            </div>
          )}
        </div>
        <p className="card-name" data-empty={!name || undefined}>
          {name || "Your name"}
        </p>
        <p className="card-line">
          {interest ? (
            <span key={interest.id} className="card-stamp">
              <Icon name={interest.icon} className="size-4" />
              {interest.label}
            </span>
          ) : (
            line
          )}
        </p>
        <span className="card-shine" aria-hidden="true">
          <span ref={glint} />
        </span>
      </div>
    </div>
  );
}
