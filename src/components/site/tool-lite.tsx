import Link from "next/link";
import { getCategory, type ToolDef } from "@/registry";
import { IconTile } from "./icon";

/** The few fields client components need, so pages don't ship the whole registry to the browser. */
export interface ToolLite {
  slug: string;
  name: string;
  summary: string;
  icon: string;
  hue: number;
  category: string;
  categoryName: string;
  popularity: number;
}

export function toLite(t: ToolDef): ToolLite {
  const c = getCategory(t.category);
  return { slug: t.slug, name: t.name, summary: t.summary, icon: t.icon, hue: c.hue, category: c.id, categoryName: c.name, popularity: t.popularity };
}

/** Compact card used in client lists (recents, favourites, filtered results). */
export function LiteCard({ tool, compact }: { tool: ToolLite; compact?: boolean }) {
  return (
    <Link
      href={`/${tool.slug}`}
      className="card-lift group flex h-full items-start gap-3 rounded-xl border bg-card p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <IconTile name={tool.icon} hue={tool.hue} className="transition-transform group-hover:scale-110" />
      <span className="min-w-0">
        <span className="block text-sm font-medium">{tool.name}</span>
        {compact ? (
          <span className="block truncate text-xs text-muted-foreground">{tool.categoryName}</span>
        ) : (
          <span className="line-clamp-2 text-[0.8125rem] text-muted-foreground">{tool.summary}</span>
        )}
      </span>
    </Link>
  );
}
