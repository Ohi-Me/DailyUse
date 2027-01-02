"use client";

import Link from "next/link";
import { useState } from "react";

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const hue = (h: number) => ({ "--tile-h": h }) as React.CSSProperties;

/** Value after `years` of paying `monthly` at the start of each month, growing `rate` percent a year. */
export function sipValue(monthly: number, years: number, rate = 12): number {
  const i = rate / 1200, n = years * 12;
  return monthly * (((1 + i) ** n - 1) / i) * (1 + i);
}

const Go = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="show-go">
    {children}
  </Link>
);

const YEARS = [2, 4, 6, 8, 10];
const TALLEST = sipValue(20_000, 10);
const BILL = 1840;

/** Real jobs, shown instead of described: two of these are working calculators, the others act out what the tool does. */
export function ToolShow() {
  const [monthly, setMonthly] = useState(5000);
  const [people, setPeople] = useState(4);

  return (
    <div className="show">
      <article className="show-tile show-photo" style={hue(300)}>
        <div className="show-text">
          <h3>Get a photo under 50 KB</h3>
          <p>The size the form asks for, without the blur.</p>
          <Go href="/compress-image">Shrink a photo</Go>
        </div>
        <div className="show-art" aria-hidden="true">
          <div className="snap">
            <svg viewBox="0 0 120 90" className="h-full w-full">
              <path d="M0 0h120v90H0Z" fill="#9fd0f7" />
              <circle cx="92" cy="24" r="10" fill="#ffb74a" />
              <path d="M0 62 34 30l26 28 16-14 44 34v12H0Z" fill="#5f9d7a" />
              <path d="M0 76c30-12 70-12 120 0v14H0Z" fill="#3f7d5f" />
            </svg>
          </div>
          <div className="snap-size">
            <span className="snap-big">2.4 MB</span>
            <span className="snap-bar">
              <span />
            </span>
            <span className="snap-small">48 KB</span>
          </div>
        </div>
      </article>

      <article className="show-tile show-sip" style={hue(155)}>
        <div className="show-text">
          <h3>Watch small savings grow</h3>
          <label htmlFor="show-sip" className="flex items-baseline justify-between gap-3">
            <span>Every month</span>
            <span className="font-heading text-xl font-semibold tabular">{rupees(monthly)}</span>
          </label>
          <input id="show-sip" type="range" min={500} max={20000} step={500} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} className="show-range" />
        </div>
        <div className="sip-bars" aria-hidden="true">
          {YEARS.map((y) => (
            <div key={y} className="sip-col">
              {/* Square-root scale, so small amounts still show. */}
              <span className="sip-bar" style={{ transform: `scaleY(${Math.max(0.03, Math.sqrt(sipValue(monthly, y) / TALLEST)).toFixed(3)})` }} />
              <span className="sip-year">{y} yr</span>
            </div>
          ))}
        </div>
        <p className="mt-3">
          <span className="font-heading text-2xl font-semibold tabular">{rupees(sipValue(monthly, 10))}</span> in 10 years, if it grows 12% a year.
        </p>
        <Go href="/sip-calculator">Change years and rate</Go>
      </article>

      <article className="show-tile show-merge" style={hue(25)}>
        <div className="show-art" aria-hidden="true">
          <div className="sheets">
            <span className="sheet" />
            <span className="sheet" />
            <span className="sheet">
              <i />
              <i />
              <i />
            </span>
          </div>
        </div>
        <div className="show-text">
          <h3>Turn many PDFs into one</h3>
          <Go href="/merge-pdf">Merge PDFs</Go>
        </div>
      </article>

      <article className="show-tile show-qr" style={hue(240)}>
        <div className="show-art" aria-hidden="true">
          <Qr />
        </div>
        <div className="show-text">
          <h3>Get paid with a QR code</h3>
          <Go href="/upi-qr-code-generator">Make a UPI code</Go>
        </div>
      </article>

      <article className="show-tile show-bill" style={hue(60)}>
        <div className="show-text">
          <h3>Split a {rupees(BILL)} dinner</h3>
          <div className="mt-3 flex items-center gap-3">
            <button type="button" className="show-step" aria-label="One person fewer" disabled={people <= 2} onClick={() => setPeople(people - 1)}>
              −
            </button>
            <span className="min-w-20 text-center font-medium tabular" aria-live="polite">
              {people} people
            </span>
            <button type="button" className="show-step" aria-label="One person more" disabled={people >= 8} onClick={() => setPeople(people + 1)}>
              +
            </button>
          </div>
          <div className="plates" aria-hidden="true">
            {Array.from({ length: people }, (_, i) => (
              <span key={i} />
            ))}
          </div>
          <p>
            <span key={people} className="value-pop font-heading text-2xl font-semibold tabular">
              {rupees(BILL / people)}
            </span>{" "}
            each
          </p>
          <Go href="/bill-splitter">Add a tip or items</Go>
        </div>
      </article>
    </div>
  );
}

/** A picture of a QR code, not a scannable one, so nobody pays a stranger by accident. */
const CELLS = Array.from({ length: 121 }, (_, i) => {
  const x = i % 11, y = Math.floor(i / 11);
  const corner = (x < 4 && y < 4) || (x > 6 && y < 4) || (x < 4 && y > 6);
  return { x, y, on: !corner && (x * 7 + y * 13 + x * y * 3) % 5 < 2 };
}).filter((c) => c.on);
function Qr() {
  return (
    <svg viewBox="-1 -1 13 13" className="qr">
      {CELLS.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="0.92" height="0.92" rx="0.25" style={{ "--d": c.x + c.y } as React.CSSProperties} />
      ))}
      {[[0, 0], [8, 0], [0, 8]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <path d={`M${x} ${y}h3v3h-3Z`} fill="none" stroke="currentColor" strokeWidth="0.8" strokeLinejoin="round" />
          <circle cx={x + 1.5} cy={y + 1.5} r="0.55" />
        </g>
      ))}
    </svg>
  );
}
