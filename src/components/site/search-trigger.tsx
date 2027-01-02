"use client";

import { Search } from "lucide-react";
import { cn } from "cn";
import { openSearch } from "./open-search";

/** What rolls past once when a page opens. It ends on the first line and then stays still. */
const JOBS = ["resize a photo", "split a bill", "join two PDFs"];

export function SearchTrigger({ size = "header", className }: { size?: "header" | "hero"; className?: string }) {
  if (size === "header")
    return (
      <button type="button" onClick={openSearch} aria-label="Search tools" aria-keyshortcuts="/ Control+K" className={cn("find", className)}>
        <span className="find-words" aria-hidden="true">
          <span>
            {[...JOBS, "Find a tool"].map((j) => (
              <span key={j}>{j}</span>
            ))}
          </span>
        </span>
        <kbd aria-hidden="true">/</kbd>
        <span className="find-lens">
          <Search className="size-4.5" strokeWidth={2.75} aria-hidden="true" />
        </span>
      </button>
    );
  return (
    <button
      type="button"
      onClick={openSearch}
      aria-label="Search tools"
      className={cn(
        "flex h-13 w-full items-center gap-2 rounded-xl border bg-card px-4 text-base text-muted-foreground outline-none transition-colors hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <Search className="size-5" aria-hidden="true" />
      <span className="truncate">What do you need to do?</span>
      <kbd className="ml-auto hidden rounded border px-1.5 font-mono text-xs sm:inline">Ctrl K</kbd>
    </button>
  );
}
