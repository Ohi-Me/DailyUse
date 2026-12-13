import Link from "next/link";
import { categories, tools } from "@/registry";
import { REPO_URL, SITE_TAGLINE } from "@/lib/site";
import { Logo } from "./logo";

const COMPANY = [
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t">
      <div className="mx-auto grid w-full max-w-content gap-8 px-4 py-10 text-sm md:grid-cols-[1.5fr_2fr_1fr]">
        <div className="space-y-2">
          <Logo />
          <p className="text-muted-foreground">{SITE_TAGLINE}</p>
          <p className="text-muted-foreground tabular">{tools.length} free tools</p>
        </div>
        <nav aria-label="Categories">
          <h2 className="mb-2 font-medium">Categories</h2>
          <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/${c.slug}`} className="text-muted-foreground hover:text-foreground">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="About DailyUse">
          <h2 className="mb-2 font-medium">DailyUse</h2>
          <ul className="space-y-1.5">
            {COMPANY.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-muted-foreground hover:text-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={REPO_URL} className="text-muted-foreground hover:text-foreground">
                Source code
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
