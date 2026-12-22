"use client";

import { Check, Share2, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { countUse } from "@/lib/space";
import { recordVisit, toggleFavourite, useToolList } from "@/lib/user-tools";

/** Favourite + share buttons on a tool page; also records the visit for "Recently used". */
export function ToolActions({ slug, name }: { slug: string; name: string }) {
  const favs = useToolList("favs");
  const fav = favs.includes(slug);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    recordVisit(slug);
    countUse(slug);
  }, [slug]);

  async function share() {
    // Share the page without the query string: presets may hold personal values.
    const url = `${location.origin}/${slug}`;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: `${name} – DailyUse`, url });
        return;
      } catch {
        // Cancelled: fall back to copying.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      prompt("Copy this link", url);
    }
  }

  return (
    <div className="flex gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-pressed={fav}
        onClick={() => toggleFavourite(slug)}
        className={cn(fav && "border-brand/40 bg-brand-soft text-brand-ink")}
      >
        <Star className={cn("size-4 transition-transform", fav && "scale-110 fill-current")} aria-hidden />
        {fav ? "Saved" : "Save"}
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={share}>
        {copied ? <Check className="size-4 text-success" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
        {copied ? "Link copied" : "Share"}
      </Button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
