"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { usedKeys } from "@/tool-ui/parts/live";

/** Shown when a page breaks. Damaged saved data is the usual cause, so it offers to reset just this page's data. */
export default function PageError({ reset }: { error: Error; reset: () => void }) {
  const [keys] = useState(() => [...usedKeys]);
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-16">
      <h1 className="text-4xl font-semibold">This page stopped working</h1>
      <p className="mt-3 text-lg text-muted-foreground">
        {keys.length
          ? "Try again first. If it keeps happening, what this tool saved in your browser may be damaged, and resetting it should fix the page."
          : "Try again. If it keeps happening, reload the page."}
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button size="lg" className="h-11 px-5" onClick={reset}>
          Try again
        </Button>
        {keys.length > 0 && (
          <Button
            size="lg"
            variant="outline"
            className="h-11 px-5"
            onClick={() => {
              try {
                keys.forEach((k) => localStorage.removeItem(k));
              } catch {
                // Storage blocked: nothing was saved.
              }
              location.reload();
            }}
          >
            Reset this tool&rsquo;s saved data
          </Button>
        )}
      </div>
    </div>
  );
}
