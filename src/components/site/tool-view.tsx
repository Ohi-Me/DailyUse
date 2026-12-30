import { Lock } from "lucide-react";
import Link from "next/link";
import { ViewTransition } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { getCategory, relatedTools, type ToolDef } from "@/registry";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/site";
import { ToolHost } from "@/tool-ui/loaders";
import { Breadcrumbs } from "./breadcrumbs";
import { HostCounter } from "./host-window";
import { Icon, IconTile } from "./icon";
import { JsonLd } from "./json-ld";
import { ToolActions } from "./tool-actions";

export function ToolView({ tool }: { tool: ToolDef }) {
  const category = getCategory(tool.category);
  return (
    <div className="tool-page mx-auto w-full max-w-tool px-4 py-6" style={{ "--tile-h": category.hue } as React.CSSProperties}>
      <Breadcrumbs
        trail={[
          { name: category.name, href: `/${category.slug}` },
          { name: tool.name, href: `/${tool.slug}` },
        ]}
      />
      {/* On phones the buttons come last, so that the window on top of the card stands beside them. */}
      <div className="mt-4 grid items-start gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-y-4">
        <div className="flex min-w-0 items-start gap-3">
          <ViewTransition name={`tool-${tool.slug}`} share="tool-icon" default="none">
            <IconTile name={tool.icon} hue={category.hue} className="page-icon size-12 rounded-xl [&_svg]:size-6" />
          </ViewTransition>
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold text-balance sm:text-4xl">{tool.name}</h1>
            <p className="mt-1 text-muted-foreground">{tool.summary}</p>
          </div>
        </div>
        {tool.processing === "local" && (
          <p className="flex items-center gap-1.5 text-sm font-medium text-success">
            <Lock className="size-3.5" aria-hidden="true" />
            Runs on your device. Nothing is uploaded.
          </p>
        )}
        <div className="sm:col-start-2 sm:row-start-1">
          <ToolActions slug={tool.slug} name={tool.name} />
        </div>
      </div>

      <div className="relative mt-4">
        <section aria-label={`${tool.name} workspace`} className="tool-workspace rounded-2xl border bg-card p-4 sm:p-6">
          <ToolHost id={tool.id} />
        </section>
        <HostCounter category={tool.category} />
      </div>

      {(CONTACT_EMAIL || process.env.NODE_ENV === "development") && (
        <p className="mt-3 text-sm text-muted-foreground">
          Wrong answer or something not working?{" "}
          <Link href={`/feedback?about=wrong&tool=${encodeURIComponent(tool.name)}`} className="underline underline-offset-4 hover:text-foreground">
            Tell us
          </Link>
        </p>
      )}

      {/* The next job usually starts where this one ends, so these come before the reading. */}
      <nav aria-labelledby="next-tools" className="mt-8">
        <h2 id="next-tools" className="mb-3 text-lg font-semibold">
          Goes well with this
        </h2>
        <ul className="flex flex-wrap gap-2">
          {relatedTools(tool).map((t) => (
            <li key={t.id}>
              <Link href={`/${t.slug}`} className="chip" style={{ "--tile-h": getCategory(t.category).hue } as React.CSSProperties}>
                <Icon name={t.icon} className="size-4 shrink-0" />
                {t.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="text-lg font-semibold">How to use it</h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">
            {tool.howTo.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="text-lg font-semibold">About this tool</h2>
          <p className="mt-3 text-sm">{tool.description}</p>
          {tool.notFor.length > 0 && (
            <>
              <h3 className="mt-4 text-sm font-medium">Not the right tool for</h3>
              <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">
                {tool.notFor.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Questions</h2>
        <Accordion className="mt-2">
          {tool.faqs.map((f) => (
            <AccordionItem key={f.q} value={f.q}>
              <AccordionTrigger>{f.q}</AccordionTrigger>
              <AccordionContent>
                <p>{f.a}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <p className="mt-8 text-xs text-muted-foreground">Last reviewed {tool.reviewedAt}</p>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: tool.name,
          description: tool.seo.description,
          url: new URL(`/${tool.slug}`, SITE_URL).toString(),
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
        }}
      />
    </div>
  );
}
