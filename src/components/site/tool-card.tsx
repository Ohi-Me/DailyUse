import Link from "next/link";
import { ViewTransition } from "react";
import { getCategory, type ToolDef } from "@/registry";
import { IconTile } from "./icon";

export function ToolCard({ tool, headingLevel: Heading = "h3" }: { tool: ToolDef; headingLevel?: "h2" | "h3" }) {
  return (
    <Link
      href={`/${tool.slug}`}
      className="tool-row"
      style={{ "--tile-h": getCategory(tool.category).hue } as React.CSSProperties}
    >
      {/* The icon travels to the tool page header. Each tool appears once per grid, so the name is unique. */}
      <ViewTransition name={`tool-${tool.slug}`} share="tool-icon" default="none">
        <IconTile name={tool.icon} hue={getCategory(tool.category).hue} />
      </ViewTransition>
      <span className="min-w-0">
        <Heading className="font-sans text-sm leading-normal font-medium tracking-normal">{tool.name}</Heading>
        <span className="line-clamp-2 text-[0.8125rem] text-muted-foreground">{tool.summary}</span>
      </span>
    </Link>
  );
}

export function ToolGrid({ tools, headingLevel }: { tools: ToolDef[]; headingLevel?: "h2" | "h3" }) {
  return (
    <ul className="-mx-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((t) => (
        <li key={t.id} className="*:h-full">
          <ToolCard tool={t} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}
