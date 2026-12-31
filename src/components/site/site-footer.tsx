import Link from "next/link";
import { CONTACT_EMAIL, GITHUB_URL, MAKER } from "@/lib/site";
import { tools } from "@/registry";
import { Email } from "./email";
import { Logo } from "./logo";
import { Peekers } from "./peekers";

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Every day",
    links: [
      { href: "/puzzles", label: "Ten daily puzzles" },
      { href: "/puzzles#board", label: "Leaderboard" },
      { href: "/my-space", label: "My space" },
      { href: "/tools", label: `All ${tools.length} tools` },
    ],
  },
  {
    title: "Take part",
    links: [
      { href: "/feedback", label: "Suggest a tool" },
      { href: "/feedback?about=wrong", label: "Report a mistake" },
      { href: "/coffee", label: "Buy a coffee" },
      { href: "/coffee#shelf", label: "Supporters" },
      ...(GITHUB_URL ? [{ href: GITHUB_URL, label: "Code on GitHub" }] : []),
    ],
  },
  {
    title: "The small print",
    links: [
      { href: "/about", label: "About" },
      { href: "/feedback", label: "Contact" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

/** The foot of every page: who is behind it and how to join in, then the name in huge letters with the characters looking over it. */
export function SiteFooter() {
  return (
    <footer className="night">
      <div className="relative mx-auto grid w-full max-w-content gap-10 px-4 pt-12 text-sm sm:pt-16 lg:grid-cols-[1.5fr_2.5fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-80 text-lg text-balance">Made by {MAKER}, one person who wanted small jobs to stay small. Your files never leave your device.</p>
          {CONTACT_EMAIL && (
            <p>
              <span className="block text-[#eacddc]">Say hello</span>
              <Email address={CONTACT_EMAIL} className="text-base font-medium underline underline-offset-4" />
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="mb-3 text-lg font-semibold">{c.title}</h2>
              <ul>
                {c.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith("http") ? (
                      <a href={l.href} target="_blank" rel="noopener noreferrer" className="night-link">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="night-link">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="wordmark">
        <Peekers />
        <svg viewBox="0 0 1000 262" className="wordmark-text" aria-hidden="true">
          <text x="500" y="205" textAnchor="middle" textLength="985" lengthAdjust="spacingAndGlyphs">
            DailyUse
          </text>
        </svg>
        <p className="night-bye">
          <span>Free, and kept that way.</span> <span>See you tomorrow.</span>
        </p>
      </div>
    </footer>
  );
}
