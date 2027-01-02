"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AUDIENCES } from "@/lib/day";
import type { SearchDoc } from "@/lib/search/client";
import { useCounts, useProfile, useRemember } from "@/lib/space";
import { clearRecent, useToolList } from "@/lib/user-tools";
import { Icon } from "./icon";
import { Avatar } from "./my-space-avatar";
import { LiteCard } from "./tool-lite";

type SearchModule = typeof import("@/lib/search/client");

/**
 * "Pick up where you left off": saved and recent tools, from this browser only. Tool details come from the search
 * index, loaded only when there is something to show, so first-time visitors download nothing for it.
 */
export function HomePersonal() {
  const favs = useToolList("favs"), recent = useToolList("recent");
  const [mod, setMod] = useState<SearchModule>();
  const profile = useProfile(), counts = useCounts(), remember = useRemember();
  const any = favs.length + recent.length > 0 || !!profile;

  useEffect(() => {
    if (any && !mod) void import("@/lib/search/client").then(setMod);
  }, [any, mod]);

  if (!any || !mod) return null;
  const pick = (list: readonly string[]) => list.flatMap((s) => mod.docBySlug(s) ?? []);
  const saved = pick(favs), last = pick(recent.filter((s) => !favs.includes(s)));
  const chosen = AUDIENCES.find((a) => a.id === profile?.audience)?.slugs ?? [];
  const forYou = profile || (remember === "yes" && Object.keys(counts).length) ? mod.suggest(counts, chosen.length ? chosen : mod.popularDocs.map((d) => d.slug), 4) : [];
  if (!saved.length && !last.length && !forYou.length) return null;

  return (
    <section aria-label="Your tools" className="mx-auto w-full max-w-content space-y-8 px-4">
      {forYou.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="flex min-w-0 items-center gap-3 text-2xl font-semibold">
              {profile && <Avatar {...profile} className="size-12 text-xl" />}
              <span className="min-w-0 truncate">For you{profile && `, ${profile.name.split(" ")[0]}`}</span>
            </h2>
            <Link href="/my-space" className="shrink-0 py-1 font-medium underline underline-offset-4">
              {profile ? "Open my space" : "Make your card"}
            </Link>
          </div>
          <ul className="rise -mx-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
            {forYou.map((d, i) => (
              <li key={d.slug} style={{ "--i": i } as React.CSSProperties}>
                <LiteCard tool={d} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {saved.length + last.length > 0 && (
        <div>
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-semibold">Pick up where you left off</h2>
            {recent.length > 0 && (
              <button type="button" onClick={clearRecent} className="text-sm text-muted-foreground hover:text-foreground hover:underline">
                Clear recent
              </button>
            )}
          </div>
          <ul className="flex flex-wrap gap-2">
            {saved.map((d) => (
              <li key={d.id}>
                <Chip doc={d} saved />
              </li>
            ))}
            {last.map((d) => (
              <li key={d.id}>
                <Chip doc={d} />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">Only this browser remembers these.</p>
        </div>
      )}
    </section>
  );
}

function Chip({ doc, saved }: { doc: SearchDoc; saved?: boolean }) {
  return (
    <Link href={`/${doc.slug}`} className="chip" style={{ "--tile-h": doc.hue } as React.CSSProperties}>
      <Icon name={doc.icon} className="size-4" />
      {doc.name}
      {saved && (
        <span className="text-brand">
          <Icon name="Star" className="size-3.5 fill-current" />
          <span className="sr-only">(saved)</span>
        </span>
      )}
    </Link>
  );
}
