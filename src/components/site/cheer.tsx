"use client";

import { useEffect, useRef } from "react";
import { burst } from "@/lib/burst";

/** When a file is ready, whoever stands behind the counter jumps for it. */
export function Cheer() {
  const at = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = at.current?.parentElement, desk = box?.querySelector(".tool-workspace"), host = box?.querySelector(".counter svg");
    if (!desk || !host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = 0;
    const watch = new MutationObserver((all) => {
      const ready = all.some((m) => [...m.addedNodes].some((n) => n instanceof Element && (n.matches(".ready-box") || n.querySelector(".ready-box"))));
      if (!ready || Date.now() - last < 1500) return;
      last = Date.now();
      host.animate([{ transform: "translateY(0)" }, { transform: "translateY(-14%)" }, { transform: "translateY(0)" }], { duration: 420, iterations: 2, easing: "cubic-bezier(.3,.7,.4,1)", composite: "add" });
      burst(host, 14, 0.6);
    });
    watch.observe(desk, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, []);
  return <span ref={at} hidden />;
}
