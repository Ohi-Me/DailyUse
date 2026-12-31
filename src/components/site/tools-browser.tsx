"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { cn } from "cn";
import type { ToolLite } from "./tool-lite";
import { ToolTile } from "./tool-tile";

type Sort = "popular" | "az";

/** /tools: live filter by words and category, sorted by popularity or name. */
export function ToolsBrowser({ tools, categories }: { tools: ToolLite[]; categories: { id: string; name: string; count: number }[] }) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [sort, setSort] = useState<Sort>("popular");
  const q = useDeferredValue(query.trim().toLowerCase());

  const shown = useMemo(() => {
    const words = q.split(/\s+/).filter(Boolean);
    const list = tools.filter(
      (t) =>
        (cat === "all" || t.category === cat) &&
        words.every((w) => `${t.name} ${t.summary} ${t.categoryName}`.toLowerCase().includes(w)),
    );
    return list.sort((a, b) => (sort === "az" ? a.name.localeCompare(b.name) : b.popularity - a.popularity || a.name.localeCompare(b.name)));
  }, [tools, q, cat, sort]);

  return (
    <div className="space-y-5">
      <div className="sticky top-14 z-10 -mx-4 space-y-3 border-b bg-background/85 px-4 py-3 backdrop-blur supports-backdrop-filter:bg-background/70">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Filter tools</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Filter ${tools.length} tools…`}
              className="h-10 w-full rounded-lg border bg-card pr-9 pl-9 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground" aria-label="Clear filter">
                <X className="size-4" />
              </button>
            )}
          </label>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className="h-10 rounded-lg border bg-card px-2 text-sm">
            <option value="popular">Most popular</option>
            <option value="az">A to Z</option>
          </select>
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label="Category">
          {[{ id: "all", name: "All", count: tools.length }, ...categories].map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={cat === c.id}
              onClick={() => setCat(c.id)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-[0.8125rem] whitespace-nowrap transition-colors",
                cat === c.id ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:border-foreground/30 hover:text-foreground",
              )}
            >
              {c.name} <span className="tabular opacity-70">{c.count}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted-foreground tabular" aria-live="polite">
        {shown.length === tools.length ? `${shown.length} tools` : `${shown.length} of ${tools.length} tools`}
      </p>
      {shown.length ? (
        <ul className="ttiles">
          {shown.map((t, i) => (
            <li key={t.slug} style={{ "--i": i % 12 } as React.CSSProperties}>
              <ToolTile tool={t} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No tools match “{query}”. Try fewer words,{" "}
          <button type="button" className="text-brand-ink underline" onClick={() => (setQuery(""), setCat("all"))}>
            show all tools
          </button>{" "}
          or{" "}
          <Link href="/feedback" className="text-brand-ink underline">
            suggest a tool
          </Link>
          .
        </p>
      )}
    </div>
  );
}
