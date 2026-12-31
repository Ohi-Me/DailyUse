import Link from "next/link";
import { ViewTransition } from "react";
import { Icon } from "./icon";
import type { ToolLite } from "./tool-lite";

/** A tool as a coloured tile, like the ones on the front page: its icon on a sheet of paper that comes up when touched. */
export function ToolTile({ tool, small, big, heading: Heading = "h3" }: { tool: ToolLite; small?: boolean; big?: boolean; heading?: "h2" | "h3" }) {
  return (
    <Link href={`/${tool.slug}`} className="ttile" data-small={small || undefined} data-big={big || undefined} style={{ "--tile-h": tool.hue } as React.CSSProperties}>
      <span className="ttile-paper" aria-hidden="true">
        {/* The icon travels to the header of the tool's page. */}
        <ViewTransition name={`tool-${tool.slug}`} share="tool-icon" default="none">
          <span>
            <Icon name={tool.icon} />
          </span>
        </ViewTransition>
      </span>
      <span className="ttile-text">
        <Heading>{tool.name}</Heading>
        <span className="ttile-sum">{tool.summary}</span>
      </span>
    </Link>
  );
}
