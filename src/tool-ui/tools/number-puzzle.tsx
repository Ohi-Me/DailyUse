"use client";

import { useState } from "react";
import { NumberPuzzle } from "@/components/site/number-puzzle";
import { Button } from "@/components/ui/button";
import { useToday } from "@/lib/use-minutes";

/** Today's puzzle, and as many others as you like. */
export default function NumberPuzzleTool() {
  const day = useToday();
  const [extra, setExtra] = useState<string | null>(null);
  const seed = extra ?? day;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{extra ? "Practice puzzle" : "Today’s puzzle"}</h2>
        <div className="flex gap-2">
          {extra && (
            <Button type="button" variant="ghost" onClick={() => setExtra(null)}>
              Back to today’s
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => setExtra(crypto.getRandomValues(new Uint32Array(1))[0].toString(36))}>
            Another puzzle
          </Button>
        </div>
      </div>
      <NumberPuzzle key={seed ?? "wait"} seed={seed} daily={!extra} />
    </div>
  );
}
