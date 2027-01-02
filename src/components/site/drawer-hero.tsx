"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { greetingAt, phaseAt, SLOT_TOOLS, slotAt, type Slot } from "@/lib/day";
import { drop, step, type Body } from "@/lib/pile";
import { useProfile } from "@/lib/space";
import { useMinutes } from "@/lib/use-minutes";
import { Icon } from "./icon";
import { ObjectArt, OBJECTS } from "./objects";
import type { ToolLite } from "./tool-lite";

/** How much of each picture is solid, so neighbours sit close together instead of floating apart. */
const SNUG = 0.45;
/** Room under the lowest objects, so their names stay readable above the front of the drawer. */
const SHELF = 6;

/**
 * The top of the home page: an open drawer. Its objects fall in, can be picked up and thrown, and open their tool
 * when tapped. They are ordinary links, so they work with a keyboard, and nothing runs once they have settled.
 */
export function DrawerHero({ tools, children }: { tools: Record<Slot, ToolLite[]>; children: React.ReactNode }) {
  const now = useMinutes();
  const profile = useProfile();
  const first = profile?.name.split(" ")[0];
  const slot = slotAt(now ?? 600);
  const pile = useRef<HTMLUListElement>(null);
  const shake = useRef<() => void>(undefined);

  useEffect(() => {
    const box = pile.current;
    if (!box) return;
    const items = Array.from(box.children) as HTMLElement[];
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = box.clientWidth, h = box.clientHeight - SHELF, frame = 0, quiet = 0, age = 0, visible = true;
    const bodies: Body[] = drop(items.map((el) => el.offsetWidth * SNUG), w);

    const paint = () => {
      bodies.forEach((b, i) => {
        const half = items[i].offsetWidth / 2;
        items[i].style.transform = `translate(${(b.x - half).toFixed(1)}px, ${(b.y - half).toFixed(1)}px)`;
        items[i].style.setProperty("--tilt", `${b.a.toFixed(1)}deg`);
      });
    };
    const settle = () => {
      for (let i = 0; i < 440; i++) step(bodies, w, h, i);
      paint();
    };
    let last = 0;
    let grab: { i: number; id: number; dx: number; dy: number; x0: number; y0: number; moved: boolean } | undefined;
    const tick = (t: number) => {
      // Fixed steps, so the motion is the same speed on 60 Hz and 120 Hz screens.
      let left = Math.min(3, Math.round((t - (last || t - 16)) / 16.7));
      if (left > 0) last = t;
      let moving = 1;
      for (; left > 0; left--) moving = step(bodies, w, h, grab ? 0 : age++);
      paint();
      quiet = moving < 0.55 ? quiet + 1 : 0;
      frame = quiet > 30 || !visible ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      quiet = age = 0;
      if (calm) return settle();
      if (!frame && visible) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    shake.current = () => {
      bodies.forEach((b, i) => {
        b.vy -= 11 + ((i * 5) % 7);
        b.vx += ((i * 11) % 15) - 7;
        b.va += ((i * 7) % 21) - 10;
      });
      wake();
    };

    // Picking up and throwing. A press that hardly moves stays an ordinary click on the link.
    let dragged = false;
    const at = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const down = (e: PointerEvent) => {
      const i = items.findIndex((el) => el.contains(e.target as Node));
      dragged = false;
      if (i < 0 || e.button !== 0) return;
      const p = at(e), b = bodies[i];
      grab = { i, id: e.pointerId, dx: b.x - p.x, dy: b.y - p.y, x0: p.x, y0: p.y, moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      const p = at(e), b = bodies[grab.i];
      if (!grab.moved) {
        if (Math.hypot(p.x - grab.x0, p.y - grab.y0) < 7) return;
        grab.moved = dragged = true;
        b.held = true;
        items[grab.i].dataset.held = "";
        items[grab.i].setPointerCapture(e.pointerId);
      }
      const x = Math.max(b.r, Math.min(w - b.r, p.x + grab.dx)), y = Math.min(h - b.r, p.y + grab.dy);
      b.vx = b.vx * 0.5 + (x - b.x) * 0.5;
      b.vy = b.vy * 0.5 + (y - b.y) * 0.5;
      b.x = x;
      b.y = y;
      b.a += (b.vx * 1.4 - b.a) * 0.25;
      if (!frame && !calm) wake();
      if (calm) paint();
    };
    const up = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      bodies[grab.i].held = false;
      delete items[grab.i].dataset.held;
      const moved = grab.moved;
      grab = undefined;
      if (moved) wake();
    };
    const click = (e: MouseEvent) => {
      if (dragged) e.preventDefault();
      dragged = false;
    };
    const resize = new ResizeObserver(() => {
      if (box.clientWidth === w && box.clientHeight - SHELF === h) return;
      w = box.clientWidth;
      h = box.clientHeight - SHELF;
      bodies.forEach((b, i) => (b.r = items[i].offsetWidth * SNUG));
      wake();
    });
    const watch = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && quiet <= 30) wake();
    });

    box.dataset.live = "";
    if (calm) settle();
    else wake();
    resize.observe(box);
    watch.observe(box);
    box.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    box.addEventListener("click", click, true);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      box.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      box.removeEventListener("click", click, true);
    };
  }, []);

  return (
    <section className="drawer-hero" data-phase={now === null ? "day" : phaseAt(now)}>
      <div className="drawer-top mx-auto w-full max-w-content px-4">
        {children}
        <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 font-medium">
          <span>{SLOT_TOOLS[slot].title}:</span>
          {tools[slot].map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="drawer-link">
              <Icon name={t.icon} className="size-4" />
              {t.name.replace(/ (Calculator|Revision Scheduler|Generator).*| \(.*/, "")}
            </Link>
          ))}
        </p>
      </div>
      <ul ref={pile} className="pile" aria-label="Things in the drawer">
        {OBJECTS.map((o) => (
          <li key={o.id} style={{ "--size": o.size } as React.CSSProperties}>
            <Link href={`/${o.slug}`} className="thing" draggable={false} prefetch={false}>
              <ObjectArt id={o.id} minutes={now ?? undefined} />
              <span className="thing-name">{o.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="drawer-front">
        <div className="mx-auto flex h-full w-full max-w-content items-center justify-between gap-4 px-4">
          <p className="drawer-plate">
            {now === null ? "Hello" : greetingAt(now)}
            {first && `, ${first}`}. <span className="max-sm:hidden">Pick something up and throw it, or tap it to open.</span>
            <span className="sm:hidden">Tap something, or throw it.</span>
          </p>
          <button type="button" className="drawer-shake" onClick={() => shake.current?.()}>
            Shake
          </button>
        </div>
      </div>
    </section>
  );
}
