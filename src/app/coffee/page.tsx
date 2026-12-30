import { Coffee } from "lucide-react";
import type { Metadata } from "next";
import { Art } from "@/components/site/art";
import { Gaze } from "@/components/site/gaze";
import { castOf } from "@/lib/cast";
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
    <div className="mx-auto w-full max-w-content px-4 pt-4 pb-12 sm:pt-6">
      <section className="card-stage room coffee" style={{ "--tile-h": 250 } as React.CSSProperties}>
        <div className="room-text">
          <div>
            <h1 className="text-5xl font-bold text-balance sm:text-7xl">Buy me a coffee</h1>
            <p className="mt-4 max-w-md text-lg text-pretty sm:text-xl">
              All {tools.length} tools are free, with no ads. If one of them saved you some time, a coffee helps pay for the site and the next tool.
            </p>
          </div>
          {COFFEE_URL ? (
            <div>
              <a href={COFFEE_URL} target="_blank" rel="noopener noreferrer" className="room-button h-13 px-6 text-lg">
                <Coffee className="size-5" aria-hidden /> Buy {MAKER} a coffee
              </a>
              <p className="mt-3 max-w-md text-sm">You pay on Stripe&apos;s secure page. DailyUse never sees your card details.</p>
            </div>
          ) : (
            <p className="max-w-md font-medium">Coffee isn&apos;t on sale just yet. Telling a friend about DailyUse helps just as much.</p>
          )}
        </div>
        <Mug />
      </section>
    </div>
  );
}

/** The tiger of the About page, looking over a big mug. */
function Mug() {
  return (
    <Gaze className="mug">
      <span className="gaze">
        <svg viewBox="0 0 240 236">
          <g className="coffee-steam">
            <path d="M42 88c-9-11 9-17 0-32" />
            <path d="M182 88c-9-11 9-17 0-32" />
          </g>
          <svg x="38" y="-10.5" width="148" height="148" viewBox="0 0 64 64">
            <Art id="tiger" stock={castOf("tiger").stock} />
          </svg>
          <ellipse cx="112" cy="225" rx="100" ry="10" fill="#1c1d38" opacity=".16" />
          <ellipse cx="112" cy="219" rx="100" ry="10.5" fill="#fffdf8" />
          <ellipse cx="112" cy="217" rx="60" ry="6" fill="#dfe4f3" />
          <path d="M176 128h13a25 25 0 0 1 0 50h-19" fill="none" stroke="#eceff9" strokeWidth="14" />
          <path d="M44 110h136v42a58 58 0 0 1-58 58h-20a58 58 0 0 1-58-58Z" fill="#fffdf8" />
          <path d="M146 110h34v42a58 58 0 0 1-58 58h-12c25-14 36-48 36-100Z" fill="#dfe4f3" />
          <path d="M44 112h136v6H44Z" fill="#cfd6ea" />
          <rect x="37" y="101" width="150" height="14" rx="7" fill="#fff" />
          <path d="M100 187c-17-12-26-21-26-33a13.6 13.6 0 0 1 26-6 13.6 13.6 0 0 1 26 6c0 12-9 21-26 33Z" fill="#ef6a4c" />
          <path d="M84.5 152a5.5 5.5 0 0 1 4.5-5.2" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" opacity=".7" />
          {/* Its paws, holding on to the rim. */}
          {[62, 135].map((x) => (
            <g key={x}>
              <rect x={x} y="93" width="27" height="21" rx="10.5" fill="#faa148" />
              <path d={`M${x + 9} 105.5v5.5M${x + 18} 105.5v5.5`} stroke="#d9822b" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      </span>
    </Gaze>
  );
}
