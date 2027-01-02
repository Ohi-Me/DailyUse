import Link from "next/link";
import { Portrait } from "@/components/site/art";
import { AudiencePicker } from "@/components/site/audience-picker";
import { DrawerHero } from "@/components/site/drawer-hero";
import { Gaze } from "@/components/site/gaze";
import { HeroSearch } from "@/components/site/hero-search";
import { HomePersonal } from "@/components/site/home-personal";
import { Icon } from "@/components/site/icon";
import { Leash } from "@/components/site/leash";
import { toLite, type ToolLite } from "@/components/site/tool-lite";
import { Today } from "@/components/site/today";
import { ToolShow } from "@/components/site/tool-show";
import { castOf, type CharacterId } from "@/lib/cast";
import { AUDIENCES, SLOT_TOOLS, type Slot } from "@/lib/day";
import type { Look } from "@/lib/look";
import { VisitCard } from "@/components/site/visit-card";
import { categories, tools, toolsInCategory } from "@/registry";

const PROMISES = [
  { title: "Nothing is uploaded", text: "The tools work inside your browser. Your files and text stay on your device." },
  { title: "Nothing is kept by us", text: "No account and no tracking. What you save stays in your own browser. Others see only what you choose to share, like a puzzle time." },
  { title: "Nothing to pay", text: "No watermarks and no limits." },
];

/** The family looking over the search box. Small screens have room for the second one first (scenes.css). */
const FAMILY: { who: CharacterId; look?: Look }[] = [
  { who: "girl-ponytail" },
  { who: "woman-headwrap", look: { wear: 4 } },
  { who: "man-beard" },
  { who: "grandfather" },
  { who: "cat" },
];

const bySlug = new Map(tools.map((t) => [t.slug, t]));
const lite = (slugs: string[]): ToolLite[] => slugs.flatMap((s) => (bySlug.has(s) ? [toLite(bySlug.get(s)!)] : []));

export default function Home() {
  const popular = [...tools].sort((a, b) => b.popularity - a.popularity).slice(0, 8).map((t) => t.slug);
  // One for each day of the month: well liked, but past the few that everybody already knows, and never many of a kind.
  const picks: ToolLite[] = [], kinds = new Map<string, number>();
  for (const t of [...tools].sort((a, b) => b.popularity - a.popularity).slice(8)) {
    const n = kinds.get(t.category) ?? 0;
    if (n === 2 || t.id === "fun.number-puzzle") continue;
    kinds.set(t.category, n + 1);
    if (picks.push(toLite(t)) === 31) break;
  }
  const slots = Object.fromEntries(Object.entries(SLOT_TOOLS).map(([k, v]) => [k, lite(v.slugs)])) as Record<Slot, ToolLite[]>;
  const groups = AUDIENCES.map((a) => ({ id: a.id, label: a.label, tools: lite(a.id === "popular" ? popular : a.slugs) }));
  const sorted = [...categories].sort((a, b) => toolsInCategory(b.id).length - toolsInCategory(a.id).length);

  return (
    <div className="flex flex-col gap-16 pb-4 sm:gap-24">
      <DrawerHero tools={slots}>
        <h1 className="hero-title">
          Everything you need. <span>Every day.</span>
        </h1>
        <div className="drawer-find">
          <p className="hero-lead">
            {tools.length} free tools for files, money, study, work and home. They run on your device, so nothing is uploaded.
          </p>
          <div className="relative text-foreground">
            <Gaze className="lookers">
              {FAMILY.map(({ who, look }, i) => (
                <span key={who} className="gaze" style={{ "--i": i } as React.CSSProperties}>
                  <Portrait id={who} stock={castOf(who).stock} look={look} />
                </span>
              ))}
            </Gaze>
            <HeroSearch />
          </div>
        </div>
      </DrawerHero>

      <HomePersonal />

      <section aria-labelledby="today" className="mx-auto w-full max-w-content px-4">
        <h2 id="today" className="mb-6 text-4xl font-semibold text-balance sm:text-5xl">
          Something new every day
        </h2>
        <Today
          picks={picks}
          watcher={
            <Gaze className="today-watcher">
              <span className="gaze">
                <Portrait id="owl" stock={castOf("owl").stock} />
              </span>
            </Gaze>
          }
        />
      </section>

      <section aria-labelledby="show" className="mx-auto w-full max-w-content px-4">
        <h2 id="show" className="mb-6 max-w-2xl text-4xl font-semibold text-balance sm:text-5xl">
          Small jobs, done in seconds
        </h2>
        <ToolShow />
      </section>

      <section aria-labelledby="fits" className="mx-auto w-full max-w-content px-4">
        <h2 id="fits" className="mb-6 text-4xl font-semibold text-balance sm:text-5xl">
          Pick what fits you
        </h2>
        <AudiencePicker groups={groups} />
      </section>

      <section aria-labelledby="stay" className="stay">
        <div className="mx-auto grid w-full max-w-content items-center gap-10 px-4 py-14 sm:py-20 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
          <Leash />
          <div>
            <h2 id="stay" className="text-5xl font-bold text-balance sm:text-6xl">
              Your files stay with you
            </h2>
            <dl className="mt-6 space-y-5">
              {PROMISES.map((p) => (
                <div key={p.title}>
                  <dt className="font-heading text-xl font-semibold">{p.title}</dt>
                  <dd className="mt-0.5 max-w-md opacity-85">{p.text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 max-w-md">See for yourself: open a tool, switch off your internet, and it still works.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="categories" className="mx-auto w-full max-w-content px-4">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 id="categories" className="text-3xl font-semibold sm:text-4xl">
            Browse everything
          </h2>
          <Link href="/tools" className="shrink-0 py-1.5 font-medium underline underline-offset-4">
            All {tools.length} tools
          </Link>
        </div>
        <ul className="cabinet">
          {sorted.map((c) => {
            const inside = toolsInCategory(c.id);
            return (
              <li key={c.id}>
                <Link href={`/${c.slug}`} className="drawer" style={{ "--tile-h": c.hue } as React.CSSProperties}>
                  <span className="drawer-inside" aria-hidden="true">
                    {[...inside].sort((a, b) => b.popularity - a.popularity).slice(0, 3).map((t, i) => (
                      <span key={t.slug} style={{ "--i": i } as React.CSSProperties}>
                        <Icon name={t.icon} />
                      </span>
                    ))}
                  </span>
                  <span className="drawer-face">
                    <span className="drawer-label">
                      <span className="block font-heading text-[1.0625rem] leading-tight font-semibold">{c.name}</span>
                      <span className="block text-[0.8125rem] tabular">{inside.length} tools</span>
                    </span>
                    <span className="drawer-pull" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <VisitCard />
    </div>
  );
}
