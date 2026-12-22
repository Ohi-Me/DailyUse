"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useProfile } from "@/lib/space";
import { Avatar } from "./my-space-avatar";

/** Header entry to the personal space. Phones use the bottom bar instead. */
export function SpaceLink() {
  const p = useProfile();
  return (
    <Link href="/my-space" className="hidden h-9 items-center gap-2 rounded-lg px-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex">
      {p ? <Avatar name={p.name} hue={p.hue} /> : <UserRound className="size-4" aria-hidden />}
      {p ? <span className="sr-only">{p.name}&rsquo;s space</span> : "My space"}
    </Link>
  );
}
