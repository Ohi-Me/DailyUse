"use client";

import { Clock, Star } from "lucide-react";
import { clearRecent, useToolList } from "@/lib/user-tools";
import { LiteCard, type ToolLite } from "./tool-lite";

/** "Your tools": favourites and recently used, from this browser only. Hidden until there is something to show. */
export function HomePersonal({ index }: { index: Record<string, ToolLite> }) {
  const favs = useToolList("favs").flatMap((s) => (index[s] ? [index[s]] : []));
  const recent = useToolList("recent").flatMap((s) => (index[s] ? [index[s]] : []));
  if (!favs.length && !recent.length) return null;

  return (
    <section aria-labelledby="yours" className="fade-up space-y-5">
      <h2 id="yours" className="text-xl font-semibold">
        Your tools
      </h2>
      {favs.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <Star className="size-4 fill-current text-brand" aria-hidden /> Saved
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {favs.map((t) => (
              <li key={t.slug}>
                <LiteCard tool={t} compact />
              </li>
            ))}
          </ul>
        </div>
      )}
      {recent.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <Clock className="size-4" aria-hidden /> Recently used
            <button type="button" onClick={clearRecent} className="ml-auto text-xs font-normal hover:text-foreground hover:underline">
              Clear
            </button>
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recent.map((t) => (
              <li key={t.slug}>
                <LiteCard tool={t} compact />
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Saved and recent tools are stored only in this browser.</p>
    </section>
  );
}
