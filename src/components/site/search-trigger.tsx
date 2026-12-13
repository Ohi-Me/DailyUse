"use client";

import { Search } from "lucide-react";
import { cn } from "cn";
import { openSearch } from "./open-search";

export function SearchTrigger({ size = "header", className }: { size?: "header" | "hero"; className?: string }) {
  const hero = size === "hero";
  return (
    <button
      type="button"
      onClick={openSearch}
      aria-label="Search tools"
      className={cn(
        "flex items-center gap-2 border bg-card text-muted-foreground outline-none transition-colors hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50",
        hero ? "h-13 w-full rounded-xl px-4 text-base" : "h-8 rounded-lg px-2.5 text-sm",
        className,
      )}
    >
      <Search className={hero ? "size-5" : "size-4"} aria-hidden="true" />
      <span className={cn("truncate", !hero && "hidden sm:inline")}>
        {hero ? "What do you need to do?" : "Search tools"}
      </span>
      <kbd className="ml-auto hidden rounded border px-1.5 font-mono text-xs sm:inline">Ctrl K</kbd>
    </button>
  );
}
