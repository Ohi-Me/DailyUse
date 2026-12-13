"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/site/icon";
import { Input } from "@/components/ui/input";
import { search } from "@/lib/search/client";

export function SearchResults() {
  const urlQuery = useSearchParams().get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [seen, setSeen] = useState(urlQuery);
  // A new ?q= (for example from the command palette) replaces what is in the box.
  if (seen !== urlQuery) {
    setSeen(urlQuery);
    setQuery(urlQuery);
  }
  const trimmed = query.trim();
  const results = trimmed ? search(trimmed, 50) : [];

  function update(value: string) {
    setQuery(value);
    setSeen(value);
    const url = value ? `/search?q=${encodeURIComponent(value)}` : "/search";
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <Input
        type="search"
        aria-label="Search tools"
        placeholder="e.g. combine pdf, photo to 50kb"
        className="mt-4 h-11"
        value={query}
        onChange={(e) => update(e.target.value)}
      />
      <p className="mt-4 text-sm text-muted-foreground" role="status">
        {trimmed
          ? results.length
            ? `${results.length} ${results.length === 1 ? "result" : "results"}`
            : "No tool matches that yet. Try a shorter or different word."
          : "Type what you want to do."}
      </p>
      <ul className="mt-3 space-y-2">
        {results.map(({ doc, params }) => (
          <li key={doc.id}>
            <Link
              href={`/${doc.slug}${params ? `?${new URLSearchParams(params)}` : ""}`}
              className="flex items-center gap-3 rounded-xl border bg-card p-3 hover:border-foreground/25"
            >
              <Icon name={doc.icon} className="size-5 shrink-0" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{doc.name}</span>
                <span className="block truncate text-[0.8125rem] text-muted-foreground">{doc.summary}</span>
              </span>
              <span className="ml-auto hidden text-xs text-muted-foreground sm:block">{doc.categoryName}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
