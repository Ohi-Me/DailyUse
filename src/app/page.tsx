import Link from "next/link";
import { Gauge, Gift, Lock } from "lucide-react";
import { IconTile } from "@/components/site/icon";
import { SearchTrigger } from "@/components/site/search-trigger";
import { ToolGrid } from "@/components/site/tool-card";
import { categories, tools, toolsInCategory } from "@/registry";
import { SITE_TAGLINE } from "@/lib/site";

const EXAMPLES = [
  { label: "Photo to 50 KB", href: "/compress-image?target=50kb" },
  { label: "Merge PDF files", href: "/merge-pdf" },
  { label: "cm to inches", href: "/length-converter?from=cm&to=in" },
  { label: "Loan EMI", href: "/emi-calculator" },
];

const REASONS = [
  { icon: Lock, title: "Private", text: "Files and text are processed by your own browser. Nothing is uploaded." },
  { icon: Gift, title: "Free", text: "No sign-up, no watermarks, no daily limits." },
  { icon: Gauge, title: "Fast", text: "No upload queue or waiting for a server. Results appear as your device works." },
];

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-content space-y-16 px-4">
      <section className="mx-auto max-w-2xl pt-14 text-center sm:pt-20">
        <h1 className="text-3xl font-semibold sm:text-5xl">{SITE_TAGLINE}</h1>
        <p className="mt-4 text-muted-foreground">
          <span className="tabular">{tools.length}</span> free tools · files stay on your device · no sign-up
        </p>
        <SearchTrigger size="hero" className="mt-8" />
        <ul className="mt-4 flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((e) => (
            <li key={e.href}>
              <Link
                href={e.href}
                className="inline-block rounded-full border px-3 py-1 text-[0.8125rem] text-muted-foreground hover:border-foreground/25 hover:text-foreground"
              >
                {e.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="popular">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="popular" className="text-xl font-semibold">
            Popular tools
          </h2>
          <Link href="/tools" className="text-sm text-muted-foreground hover:text-foreground">
            All tools →
          </Link>
        </div>
        <ToolGrid tools={tools.slice(0, 12)} />
      </section>

      <section aria-labelledby="categories">
        <h2 id="categories" className="mb-4 text-xl font-semibold">
          Browse by category
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => {
            const list = toolsInCategory(c.id);
            return (
              <li key={c.id} className="rounded-xl border bg-card p-4">
                <Link href={`/${c.slug}`} className="flex items-center gap-3 hover:underline">
                  <IconTile name={c.icon} hue={c.hue} />
                  <span>
                    <span className="block text-sm font-medium">{c.name}</span>
                    <span className="block text-xs text-muted-foreground tabular">
                      {list.length} {list.length === 1 ? "tool" : "tools"}
                    </span>
                  </span>
                </Link>
                <ul className="mt-3 space-y-1 text-[0.8125rem]">
                  {list.slice(0, 3).map((t) => (
                    <li key={t.id}>
                      <Link href={`/${t.slug}`} className="text-muted-foreground hover:text-foreground">
                        {t.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="why">
        <h2 id="why" className="mb-4 text-xl font-semibold">
          Why DailyUse
        </h2>
        <ul className="grid gap-6 sm:grid-cols-3">
          {REASONS.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon className="size-5 text-brand-ink" aria-hidden="true" />
              <h3 className="mt-2 text-sm font-medium">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
