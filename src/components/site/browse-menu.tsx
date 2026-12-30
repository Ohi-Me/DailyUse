"use client";

import { Popover } from "@base-ui/react/popover";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { IconTile } from "./icon";

export interface CategoryLite {
  slug: string;
  name: string;
  icon: string;
  hue: number;
}

/** Every category, one click from any page. Phones use the bottom bar and the footer instead. */
export function BrowseMenu({ categories, total }: { categories: CategoryLite[]; total: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className="head-link hidden md:inline-flex" data-open={open || undefined}>
        Browse <ChevronDown className="size-4 transition-transform duration-200" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={14} align="start" className="z-50">
          <Popover.Popup className="browse-panel" aria-label="Categories">
            <ul className="grid grid-cols-3 gap-0.5 lg:grid-cols-4">
              {categories.map((c, i) => (
                <li key={c.slug} style={{ "--i": Math.floor(i / 4) } as React.CSSProperties}>
                  <Link href={`/${c.slug}`} onClick={() => setOpen(false)} className="tool-row items-center p-2" style={{ "--tile-h": c.hue } as React.CSSProperties}>
                    <IconTile name={c.icon} hue={c.hue} />
                    <span className="text-sm leading-tight font-medium">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/tools" onClick={() => setOpen(false)} className="mt-2 block border-t px-2 pt-3 pb-1 text-sm font-medium underline-offset-4 hover:underline">
              See all {total} tools
            </Link>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
