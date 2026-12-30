"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";

/** The new theme spreads out from the button like light from a lamp, where the browser supports it. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return setTheme(next);
    const r = e.currentTarget.getBoundingClientRect();
    root.style.setProperty("--spot", `${r.left + r.width / 2}px ${r.top + r.height / 2}px`);
    root.dataset.lamp = "";
    const t = document.startViewTransition(() => flushSync(() => setTheme(next)));
    t.ready.catch(() => {});
    void t.finished.finally(() => delete root.dataset.lamp);
  }
  return (
    <Button variant="ghost" size="icon-lg" className="theme-toggle rounded-xl" aria-label="Switch between light and dark theme" onClick={toggle}>
      {/* Both icons render; CSS shows one, so there is no hydration mismatch. */}
      <Sun className="theme-sun" aria-hidden="true" />
      <Moon className="theme-moon" aria-hidden="true" />
    </Button>
  );
}
