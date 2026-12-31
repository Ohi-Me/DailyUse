"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import type { ToolLite } from "./tool-lite";
import { ToolTile } from "./tool-tile";

export interface Shelf { name: string; tools: ToolLite[] }
const idOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** All tools of one kind, in named rows. Long lists get a box to narrow them down. */
export function ToolShelf({ shelves, what, total }: { shelves: Shelf[]; what: string; total: number }) {
  const [query, setQuery] = useState("");
  const words = useDeferredValue(query).toLowerCase().split(/\s+/).filter(Boolean);
  const shown = shelves.map((s) => ({ ...s, tools: s.tools.filter((t) => words.every((w) => `${t.name} ${t.summary}`.toLowerCase().includes(w))) })).filter((s) => s.tools.length);
  const first = shelves[0]?.tools[0]?.slug;
  return (
    <>
      {total > 9 && (
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <label className="shelf-find">
            <Search className="size-4 shrink-0" aria-hidden />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Find in ${total} tools`} aria-label={`Find in ${what}`} />
          </label>
          {shelves.length > 1 && !words.length && (
            <nav aria-label="Kinds" className="flex flex-wrap gap-2">
              {shelves.map((s) => (
                <a key={s.name} href={`#${idOf(s.name)}`} className="chip">
                  {s.name} <span className="tabular opacity-70">{s.tools.length}</span>
                </a>
              ))}
            </nav>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {words.length ? `${shown.reduce((n, s) => n + s.tools.length, 0)} tools found` : ""}
      </p>
      <div className="space-y-12">
        {shown.map((s) => (
          <section key={s.name} id={idOf(s.name)} aria-label={s.name}>
            {shelves.length > 1 && <h2 className="mb-4 text-2xl font-semibold sm:text-3xl">{s.name}</h2>}
            <ul className="ttiles">
              {s.tools.map((t, i) => (
                <li key={t.slug} data-big={(t.slug === first && !words.length && s.tools.length > 2) || undefined} style={{ "--i": i % 12 } as React.CSSProperties}>
                  <ToolTile tool={t} big={t.slug === first && !words.length && s.tools.length > 2} heading={shelves.length > 1 ? "h3" : "h2"} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {!shown.length && (
        <p className="text-lg">
          Nothing here does that. <Link href={`/search?q=${encodeURIComponent(query)}`} className="underline underline-offset-4">Search every tool</Link> or{" "}
          <Link href="/feedback" className="underline underline-offset-4">ask for it</Link>.
        </p>
      )}
    </>
  );
}
