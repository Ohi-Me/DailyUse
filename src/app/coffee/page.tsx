import { Coffee } from "lucide-react";
import type { Metadata } from "next";
import { COFFEE_URL, MAKER } from "@/lib/site";
import { tools } from "@/registry";

export const metadata: Metadata = {
  title: "Buy me a coffee",
  description: `Support ${MAKER} and keep DailyUse free.`,
  alternates: { canonical: "/coffee" },
  robots: COFFEE_URL ? undefined : { index: false },
};

export default function CoffeePage() {
  return (
    <div className="mx-auto grid w-full max-w-4xl items-center gap-8 px-4 py-10 sm:py-16 md:grid-cols-2 md:gap-14">
      <div className="coffee-scene" aria-hidden="true">
        <svg viewBox="0 0 240 240" className="h-full w-full">
          <g className="coffee-steam">
            <path d="M88 84c-12-14 12-22 0-40" />
            <path d="M114 84c-12-14 12-22 0-40" />
            <path d="M140 84c-12-14 12-22 0-40" />
          </g>
          <path d="M176 116h10a22 22 0 0 1 0 44h-14" className="coffee-handle" />
          <clipPath id="cup">
            <path d="M52 98h124v56a42 42 0 0 1-42 42H94a42 42 0 0 1-42-42Z" />
          </clipPath>
          <g clipPath="url(#cup)">
            <path d="M52 98h124v100H52Z" className="coffee-cup" />
            <path d="M20 118c14-8 28-8 42 0s28 8 42 0 28-8 42 0 28 8 42 0 28-8 42 0v100H20Z" className="coffee-liquid" />
          </g>
          <ellipse cx="114" cy="206" rx="84" ry="7" className="coffee-plate" />
        </svg>
      </div>
      <div>
        <h1 className="text-4xl font-semibold sm:text-5xl">Buy me a coffee</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          All {tools.length} tools are free, with no ads. If one of them saved you some time, a coffee helps pay for the site and the next tool.
        </p>
        {COFFEE_URL ? (
          <>
            <a
              href={COFFEE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex h-13 items-center gap-2.5 rounded-xl bg-primary px-6 text-lg font-medium text-primary-foreground outline-none hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              <Coffee className="size-5" aria-hidden /> Buy {MAKER} a coffee
            </a>
            <p className="mt-3 text-sm text-muted-foreground">You pay on Stripe&apos;s secure page. DailyUse never sees your card details.</p>
          </>
        ) : (
          <p className="mt-7 rounded-xl bg-muted px-4 py-3">Coffee isn&apos;t on sale just yet. Telling a friend about DailyUse helps just as much.</p>
        )}
      </div>
    </div>
  );
}
