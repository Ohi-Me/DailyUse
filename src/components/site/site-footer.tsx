import Link from "next/link";
import { COFFEE_URL, CONTACT_EMAIL, MAKER } from "@/lib/site";
import { categories, tools } from "@/registry";
import { Email } from "./email";
import { Logo } from "./logo";
import { Peekers } from "./peekers";

/** While building, unfinished pages are linked so they can be reviewed. */
const DEV = process.env.NODE_ENV === "development";
const COMPANY = [
  { href: "/about", label: "About" },
  { href: "/my-space", label: "My space" },
  ...(CONTACT_EMAIL || DEV ? [{ href: "/feedback", label: "Suggest or report" }] : []),
  ...(COFFEE_URL || DEV ? [{ href: "/coffee", label: "Buy me a coffee" }] : []),
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

/** The foot of every page: where to go next, then the name in huge letters with the characters looking over it. */
export function SiteFooter() {
  return (
    <footer className="night">
      <div className="relative mx-auto grid w-full max-w-content gap-10 px-4 pt-12 text-sm sm:pt-16 md:grid-cols-[1.4fr_2.4fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-56 text-base text-balance">{tools.length} free tools that work on your device and keep nothing.</p>
          {CONTACT_EMAIL && (
            <p>
              <Email address={CONTACT_EMAIL} className="font-medium underline underline-offset-4" />
            </p>
          )}
        </div>
        <nav aria-label="Categories">
          <h2 className="mb-3 text-base font-semibold">Tools</h2>
          <ul className="grid grid-cols-2 gap-x-4 lg:grid-cols-3">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/${c.slug}`} className="night-link">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="About DailyUse">
          <h2 className="mb-3 text-base font-semibold">DailyUse</h2>
          <ul className="grid grid-cols-2 gap-x-4 md:block">
            {COMPANY.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="night-link">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="wordmark">
        <Peekers />
        <svg viewBox="0 0 1000 262" className="wordmark-text" aria-hidden="true">
          <text x="500" y="205" textAnchor="middle" textLength="985" lengthAdjust="spacingAndGlyphs">
            DailyUse
          </text>
        </svg>
        <p className="night-bye">
          <span>Made by {MAKER}.</span> <span>See you tomorrow.</span>
        </p>
      </div>
    </footer>
  );
}
