import type { Metadata } from "next";
import { Art } from "@/components/site/art";
import { CoffeeCounter, SupporterShelf } from "@/components/site/coffee-counter";
import { Gaze } from "@/components/site/gaze";
import { castOf } from "@/lib/cast";
import { COFFEE_OPEN, MAKER } from "@/lib/site";
import { tools } from "@/registry";

export const metadata: Metadata = {
  title: "Buy a coffee, keep the tools free",
  description: `Every tool on DailyUse is free. A coffee for ${MAKER} keeps it that way, and your note goes on the shelf.`,
  alternates: { canonical: "/coffee" },
  robots: COFFEE_OPEN ? undefined : { index: false, follow: true },
};

export default function CoffeePage() {
  return (
    <div className="mx-auto w-full max-w-content px-4 pt-4 pb-12 sm:pt-6">
      <section className="card-stage room coffee" style={{ "--tile-h": 160 } as React.CSSProperties}>
        <div className="room-text">
          <div>
            <h1 className="text-5xl font-bold text-balance sm:text-7xl">The tools are on the house</h1>
            <p className="mt-4 max-w-lg text-lg text-pretty sm:text-xl">
              All {tools.length} of them, for everyone, every day, with no ads. Behind the counter is one person, {MAKER}. When a tool saves someone an
              evening, some of them leave a coffee, and that keeps it free for the next person who walks in.
            </p>
          </div>
          <dl className="coffee-uses">
            <div>
              <dt>The address and the server</dt>
              <dd>so the door is open every day</dd>
            </div>
            <div>
              <dt>Hours for fixing</dt>
              <dd>every mistake somebody reports</dd>
            </div>
            <div>
              <dt>The next tool</dt>
              <dd>often one that somebody asked for</dd>
            </div>
          </dl>
        </div>
        <Mug />
      </section>

      <CoffeeCounter />

      <section aria-labelledby="shelf" className="mt-16">
        <h2 id="shelf" className="mb-6 text-4xl font-semibold text-balance sm:text-5xl">
          Who left a coffee
        </h2>
        <SupporterShelf />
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
          <ellipse cx="112" cy="225" rx="100" ry="10" fill="#301525" opacity=".16" />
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
