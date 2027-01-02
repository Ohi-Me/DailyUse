"use client";

import { useEffect, useState, type RefObject } from "react";

/** Turns the face and eyes of one character towards a point on the screen. The CSS turns -1 to 1 into a small move. */
export function turnTo(el: HTMLElement, x: number, y: number, r = el.getBoundingClientRect()) {
  const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.55), d = Math.hypot(dx, dy) || 1;
  const reach = Math.min(1, d / 110);
  el.style.setProperty("--look-x", ((dx / d) * reach).toFixed(2));
  el.style.setProperty("--look-y", ((dy / d) * reach).toFixed(2));
}

/**
 * Brings the characters in a box to life. Each one marked "gaze" watches the pointer (on phones, the middle of the
 * screen while it scrolls), and now and then one of them blinks. Nothing runs while the box is out of sight, and
 * people who prefer less motion get still pictures.
 */
export function useGaze(box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let on = false, frame = 0, timer = 0, x = 0, y = 0;

    function paint() {
      frame = 0;
      const all = Array.from(el!.querySelectorAll<HTMLElement>(".gaze")).map((c) => [c, c.getBoundingClientRect()] as const);
      for (const [c, r] of all) turnTo(c, x, y, r);
    }
    function towards(nx: number, ny: number) {
      x = nx;
      y = ny;
      if (on && !frame) frame = requestAnimationFrame(paint);
    }
    function blink() {
      const eyes = el!.querySelectorAll(".ch-eyes");
      eyes[Math.floor(Math.random() * eyes.length)]?.animate([{ transform: "none" }, { transform: "scaleY(.08)" }, { transform: "none" }], { duration: 190, easing: "ease-in-out" });
      timer = window.setTimeout(blink, 700 + Math.random() * 2600);
    }
    const move = (e: PointerEvent) => towards(e.clientX, e.clientY);
    const scroll = () => towards(innerWidth / 2, innerHeight * 0.45);
    const seen = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      clearTimeout(timer);
      if (on) timer = window.setTimeout(blink, 900);
    });
    const touch = matchMedia("(pointer: coarse)").matches;
    seen.observe(el);
    window.addEventListener("pointermove", move, { passive: true });
    if (touch) window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      seen.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
    };
  }, [box]);
}

/** True once an element has come close to the screen, so that what it needs can wait until then. */
export function useNear(ref: RefObject<HTMLElement | null>, margin = "400px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current || near) return;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: margin });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [ref, margin, near]);
  return near;
}
