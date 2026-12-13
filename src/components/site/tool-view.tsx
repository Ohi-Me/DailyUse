import { Lock } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { getCategory, relatedTools, type ToolDef } from "@/registry";
import { SITE_URL } from "@/lib/site";
import { ToolHost } from "@/tool-ui/loaders";
import { Breadcrumbs } from "./breadcrumbs";
import { JsonLd } from "./json-ld";
import { ToolGrid } from "./tool-card";

export function ToolView({ tool }: { tool: ToolDef }) {
  const category = getCategory(tool.category);
  return (
    <div className="mx-auto w-full max-w-tool px-4 py-8">
      <Breadcrumbs
        trail={[
          { name: category.name, href: `/${category.slug}` },
          { name: tool.name, href: `/${tool.slug}` },
        ]}
      />
      <h1 className="mt-4 text-3xl font-semibold">{tool.name}</h1>
      <p className="mt-2 text-muted-foreground">{tool.summary}</p>
      {tool.processing === "local" && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-xs font-medium text-success">
          <Lock className="size-3.5" aria-hidden="true" />
          Runs on your device
        </p>
      )}

      <section aria-label={`${tool.name} workspace`} className="mt-6 rounded-2xl border bg-card p-4 sm:p-6">
        <ToolHost id={tool.id} />
      </section>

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

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Related tools</h2>
        <ToolGrid tools={relatedTools(tool)} />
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
