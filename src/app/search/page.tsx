import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults } from "./search-results";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

export default function SearchPage() {
  return (
    <div className="mx-auto w-full max-w-tool px-4 py-8">
      <h1 className="text-3xl font-semibold">Search</h1>
      <Suspense fallback={<p className="mt-4 text-muted-foreground">Loading search…</p>}>
        <SearchResults />
      </Suspense>
    </div>
  );
}
