import Link from "next/link";
import { ArrowRight, Gift, Lock, ShieldCheck, WifiOff, Zap } from "lucide-react";
import { HomePersonal } from "@/components/site/home-personal";
import { Icon, IconTile } from "@/components/site/icon";
import { SearchTrigger } from "@/components/site/search-trigger";
import { LiteCard, toLite, type ToolLite } from "@/components/site/tool-lite";
import { categories, tools, toolsInCategory } from "@/registry";
import { SITE_TAGLINE } from "@/lib/site";

const QUICK = [
  { label: "Photo to 50 KB", href: "/compress-image?target=50kb", icon: "ImageDown" },
  { label: "Merge PDF", href: "/merge-pdf", icon: "Files" },
  { label: "Income tax", href: "/income-tax-calculator", icon: "Receipt" },
  { label: "SIP returns", href: "/sip-calculator", icon: "TrendingUp" },
  { label: "UPI QR", href: "/upi-qr-code-generator", icon: "IndianRupee" },
  { label: "Format JSON", href: "/json-formatter", icon: "Braces" },
  { label: "Age", href: "/age-calculator", icon: "Cake" },
  { label: "kg to lbs", href: "/weight-converter?from=kg&to=lb", icon: "Weight" },
];

const INDIA = [
  "gst-calculator", "income-tax-calculator", "salary-calculator", "sip-calculator", "ppf-calculator", "emi-calculator",
  "upi-qr-code-generator", "hra-exemption-calculator", "lakh-crore-converter", "number-to-words", "cgpa-to-percentage", "attendance-calculator",
];

const REASONS = [
  { icon: Lock, title: "Private by design", text: "Files and text are processed by your own browser. Nothing is uploaded, logged or kept." },
  { icon: Zap, title: "Instant", text: "No upload queue and no waiting for a server. Results appear as you type." },
  { icon: Gift, title: "Free, no catch", text: "No sign-up, no watermarks, no daily limits, no ‘pro’ wall." },
  { icon: WifiOff, title: "Works offline", text: "Once a tool has loaded it keeps working, even without a connection." },
];

export default function Home() {
  const bySlug = Object.fromEntries(tools.map((t) => [t.slug, toLite(t)])) as Record<string, ToolLite>;
  const popular = [...tools].sort((a, b) => b.popularity - a.popularity).slice(0, 9).map(toLite);
  const india = INDIA.flatMap((s) => (bySlug[s] ? [bySlug[s]] : []));
  const sorted = [...categories].sort((a, b) => toolsInCategory(b.id).length - toolsInCategory(a.id).length);
  const [lead, tail] = SITE_TAGLINE.split(/(?<=\.) /);

  return (
    <div className="space-y-12 pb-8 sm:space-y-20">
      <section className="hero-glow relative overflow-hidden border-b">
        <div className="mx-auto max-w-3xl px-4 pt-12 pb-10 text-center sm:pt-24 sm:pb-20">
          <p className="fade-up inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            <span className="tabular">{tools.length}</span> tools · 100% in your browser
          </p>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            {lead} <span className="text-gradient">{tail}</span>
          </h1>
          <p className="fade-up mx-auto mt-4 max-w-xl text-muted-foreground sm:text-lg" style={{ animationDelay: "120ms" }}>
            PDF, image, text, developer, finance and everyday tools that run on your device. Free, fast and private.
          </p>
          <div className="fade-up mx-auto mt-8 max-w-xl" style={{ animationDelay: "180ms" }}>
            <SearchTrigger size="hero" />
          </div>
          <ul className="fade-up mt-5 flex flex-wrap justify-center gap-2" style={{ animationDelay: "240ms" }} aria-label="Quick actions">
            {QUICK.map((q) => (
              <li key={q.href}>
                <Link
                  href={q.href}
                  className="chip inline-flex items-center gap-1.5 rounded-full border bg-card/80 px-3 py-1.5 text-[0.8125rem] text-muted-foreground backdrop-blur hover:text-foreground"
                >
                  <Icon name={q.icon} className="size-3.5 text-brand-ink" />
                  {q.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mx-auto w-full max-w-content space-y-14 px-4 sm:space-y-20">
        <HomePersonal index={bySlug} />

        <section aria-labelledby="popular">
          <SectionHead id="popular" title="Most popular" href="/tools" link="All tools" />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((t) => (
              <li key={t.slug}>
                <LiteCard tool={t} />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="categories">
          <SectionHead id="categories" title="Explore by category" />
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {sorted.map((c) => {
              const list = toolsInCategory(c.id);
              const top = [...list].sort((a, b) => b.popularity - a.popularity).slice(0, 3);
              return (
                <li key={c.id}>
                  <Link
                    href={`/${c.slug}`}
                    className="cat-tile card-lift group flex h-full flex-col rounded-2xl border p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    style={{ "--tile-h": c.hue } as React.CSSProperties}
                  >
                    <span className="flex items-start justify-between">
                      <IconTile name={c.icon} hue={c.hue} className="size-10 transition-transform group-hover:-rotate-6 group-hover:scale-110" />
                      <span className="tabular rounded-full bg-background/70 px-2 py-0.5 text-xs font-medium">{list.length}</span>
                    </span>
                    <span className="mt-4 text-sm font-semibold">{c.name}</span>
                    <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">{top.map((t) => t.name).join(" · ")}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {india.length > 0 && (
          <section aria-labelledby="india" className="rounded-3xl border bg-card p-5 sm:p-8">
            <SectionHead id="india" title="Made for India" sub="GST, income tax, SIP, PPF, UPI and more, with Indian rules and lakh–crore formatting." />
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {india.map((t) => (
                <li key={t.slug}>
                  <LiteCard tool={t} compact />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="why">
          <SectionHead id="why" title="Why people choose DailyUse" />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {REASONS.map(({ icon: I, title, text }) => (
              <li key={title} className="card-lift rounded-2xl border bg-card p-5">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                  <I className="size-5" aria-hidden />
                </span>
                <h3 className="mt-3 font-medium">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="DailyUse in numbers" className="stats-band overflow-hidden rounded-3xl px-6 py-10 text-center sm:px-10">
          <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              [String(tools.length), "free tools"],
              [String(categories.length), "categories"],
              ["0", "files uploaded"],
              ["₹0", "to use, forever"],
            ].map(([n, l]) => (
              <div key={l} className="flex flex-col-reverse">
                <dt className="mt-1 text-sm opacity-80">{l}</dt>
                <dd className="tabular text-3xl font-semibold sm:text-4xl">{n}</dd>
              </div>
            ))}
          </dl>
          <p className="mx-auto mt-6 flex max-w-lg items-center justify-center gap-2 text-sm opacity-90">
            <ShieldCheck className="size-4 shrink-0" aria-hidden /> Open your browser’s network tab while using any tool: nothing leaves your device.
          </p>
        </section>
      </div>
    </div>
  );
}

function SectionHead({ id, title, sub, href, link }: { id: string; title: string; sub?: string; href?: string; link?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 id={id} className="text-2xl font-semibold tracking-tight">
          {title}
        </h2>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {href && (
        <Link href={href} className="group inline-flex shrink-0 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          {link} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}
