import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HostWindow } from "@/components/site/host-window";
import { buttonVariants } from "@/components/ui/button";
import { SearchResults } from "./search-results";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

export default function SearchPage() {
  return (
    <div className="mx-auto w-full max-w-tool px-4 py-8">
      <h1 className="text-4xl font-semibold sm:text-5xl">Search</h1>
      <Suspense fallback={<p className="mt-4 text-muted-foreground">Loading search…</p>}>
        <SearchResults nobody={<Nobody />} />
      </Suspense>
    </div>
  );
}

/** Shown when no tool matches: the moment to hear what is missing. */
function Nobody() {
  return (
    <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
      <HostWindow who="dog" hue={85} className="w-28" />
      <div>
        <h2 className="text-2xl font-semibold sm:text-3xl">No tool does that yet</h2>
        <p className="mt-2 max-w-md text-muted-foreground">Try a shorter or different word. If you think DailyUse should have it, say what you need.</p>
        <Link href="/feedback" className={buttonVariants({ size: "lg", className: "mt-4 h-11 px-5 text-base" })}>
          Suggest a tool
        </Link>
      </div>
    </div>
  );
}
