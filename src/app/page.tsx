import Link from "next/link";
import { AudiencePicker } from "@/components/site/audience-picker";
import { DayWindow } from "@/components/site/day-window";
import { HeroSearch } from "@/components/site/hero-search";
import { HomePersonal } from "@/components/site/home-personal";
import { Icon, IconTile } from "@/components/site/icon";
import { toLite, type ToolLite } from "@/components/site/tool-lite";
import { AUDIENCES, SLOT_TOOLS, type Slot } from "@/lib/day";
import { SITE_TAGLINE } from "@/lib/site";
import { categories, tools, toolsInCategory } from "@/registry";

const QUICK = [
  { label: "Exam form photo", href: "/exam-form-photo-resizer", icon: "IdCard", hue: 300 },
  { label: "Merge PDF", href: "/merge-pdf", icon: "Files", hue: 25 },
  { label: "Income tax", href: "/income-tax-calculator", icon: "Receipt", hue: 155 },
  { label: "UPI QR code", href: "/upi-qr-code-generator", icon: "IndianRupee", hue: 250 },
];

const PROMISES = [
  { title: "Your files stay with you", text: "Tools run inside your browser. Nothing you open or type is uploaded." },
  { title: "Free, with no catch", text: "No watermarks, no daily limits, and no account needed." },
  { title: "Works without internet", text: "Once a tool has opened, it keeps working if the connection drops." },
];

const bySlug = new Map(tools.map((t) => [t.slug, t]));
const lite = (slugs: string[]): ToolLite[] => slugs.flatMap((s) => (bySlug.has(s) ? [toLite(bySlug.get(s)!)] : []));

export default function Home() {
  const popular = [...tools].sort((a, b) => b.popularity - a.popularity).slice(0, 8).map((t) => t.slug);
  const sill = Object.fromEntries(Object.entries(SLOT_TOOLS).map(([k, v]) => [k, lite(v.slugs)])) as Record<Slot, ToolLite[]>;
  const groups = AUDIENCES.map((a) => ({ id: a.id, label: a.label, icon: a.icon, tools: lite(a.id === "popular" ? popular : a.slugs) }));
  const sorted = [...categories].sort((a, b) => toolsInCategory(b.id).length - toolsInCategory(a.id).length);

  return (
    <div className="space-y-16 pb-8 sm:space-y-24">
      <section className="mx-auto grid w-full max-w-content items-center gap-10 px-4 pt-8 sm:pt-14 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <div className="min-w-0">
          <h1 className="hero-title text-balance">{SITE_TAGLINE}</h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">
            <span className="tabular">{tools.length}</span> free tools for files, money, study, work and home. They run on your device, so nothing is uploaded.
          </p>
          <div className="mt-7 max-w-xl">
            <HeroSearch />
          </div>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Quick actions">
            {QUICK.map((q) => (
              <li key={q.href}>
                <Link href={q.href} className="chip" style={{ "--tile-h": q.hue } as React.CSSProperties}>
                  <Icon name={q.icon} className="size-4" />
                  {q.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="mx-auto w-full max-w-sm lg:max-w-none">
          <DayWindow tools={sill} />
        </div>
      </section>

      <HomePersonal />

      <section aria-labelledby="fits" className="mx-auto w-full max-w-content px-4">
        <h2 id="fits" className="mb-4 text-3xl font-semibold">
          Pick what fits you
        </h2>
        <AudiencePicker groups={groups} />
      </section>

      <section aria-labelledby="categories" className="mx-auto w-full max-w-content px-4">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="categories" className="text-3xl font-semibold">
            Browse everything
          </h2>
          <Link href="/tools" className="shrink-0 py-1.5 font-medium underline underline-offset-4">
            See all {tools.length} tools
          </Link>
        </div>
        <ul className="-mx-3 grid grid-cols-1 gap-1 min-[26rem]:grid-cols-2 lg:grid-cols-4">
          {sorted.map((c) => (
            <li key={c.id}>
              <Link href={`/${c.slug}`} className="tool-row items-center" style={{ "--tile-h": c.hue } as React.CSSProperties}>
                <IconTile name={c.icon} hue={c.hue} />
                <span className="min-w-0 text-sm font-medium">{c.name}</span>
                <span className="ml-auto text-sm tabular text-muted-foreground">{toolsInCategory(c.id).length}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Why use DailyUse" className="mx-auto w-full max-w-content px-4">
        <dl className="grid gap-8 border-t pt-10 md:grid-cols-3">
          {PROMISES.map((p) => (
            <div key={p.title}>
              <dt className="font-heading text-xl font-semibold">{p.title}</dt>
              <dd className="mt-1.5 max-w-xs text-muted-foreground">{p.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
