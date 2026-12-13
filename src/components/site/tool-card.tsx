import Link from "next/link";
import { getCategory, type ToolDef } from "@/registry";
import { IconTile } from "./icon";

export function ToolCard({ tool, headingLevel: Heading = "h3" }: { tool: ToolDef; headingLevel?: "h2" | "h3" }) {
  return (
    <Link
      href={`/${tool.slug}`}
      className="card-lift group flex items-start gap-3 rounded-xl border bg-card p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <IconTile name={tool.icon} hue={getCategory(tool.category).hue} className="transition-transform group-hover:scale-110" />
      <span className="min-w-0">
        <Heading className="text-sm font-medium">{tool.name}</Heading>
        <span className="line-clamp-2 text-[0.8125rem] text-muted-foreground">{tool.summary}</span>
      </span>
    </Link>
  );
}

export function ToolGrid({ tools, headingLevel }: { tools: ToolDef[]; headingLevel?: "h2" | "h3" }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((t) => (
        <li key={t.id} className="*:h-full">
          <ToolCard tool={t} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}
