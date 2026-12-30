"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconTile } from "@/components/site/icon";
import { popularDocs, search, type SearchResult } from "@/lib/search/client";

/** Every tool that matches the words in the box, or "nobody" when there is none. */
export function SearchResults({ nobody }: { nobody: React.ReactNode }) {
  const urlQuery = useSearchParams().get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [seen, setSeen] = useState(urlQuery);
  // A new ?q= (for example from the command palette) replaces what is in the box.
  if (seen !== urlQuery) {
    setSeen(urlQuery);
    setQuery(urlQuery);
  }
  const trimmed = query.trim();
  const results: SearchResult[] = trimmed ? search(trimmed, 50) : popularDocs.map((doc) => ({ doc, score: 0 }));

  function update(value: string) {
    setQuery(value);
    setSeen(value);
    const url = value ? `/search?q=${encodeURIComponent(value)}` : "/search";
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <div className="hero-search mt-5">
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          aria-label="Search tools"
          placeholder="Combine PDF, photo to 50kb"
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          value={query}
          onChange={(e) => update(e.target.value)}
        />
      </div>
      <p className="mt-6 mb-2 text-sm text-muted-foreground" role="status">
        {!trimmed ? "Popular tools" : results.length ? `${results.length} ${results.length === 1 ? "result" : "results"}` : "No results"}
      </p>
      {results.length ? (
        <ul className="-mx-3">
          {results.map(({ doc, params }) => (
            <li key={doc.id}>
              <Link
                href={`/${doc.slug}${params ? `?${new URLSearchParams(params)}` : ""}`}
                className="tool-row"
                style={{ "--tile-h": doc.hue } as React.CSSProperties}
              >
                <IconTile name={doc.icon} hue={doc.hue} />
                <span className="min-w-0">
                  <span className="block font-medium">{doc.name}</span>
                  <span className="line-clamp-2 text-sm text-muted-foreground">{doc.summary}</span>
                </span>
                <span className="ml-auto hidden shrink-0 pt-0.5 text-sm text-muted-foreground sm:block">{doc.categoryName}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        nobody
      )}
    </>
  );
}
