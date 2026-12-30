"use client";

import Link from "next/link";
import { useProfile } from "@/lib/space";
import { Avatar } from "./my-space-avatar";

/** Header entry to the personal space. Phones use the bottom bar instead. */
export function SpaceLink() {
  const p = useProfile();
  return p ? (
    <Link href="/my-space" className="head-face" aria-label={`${p.name}’s space`}>
      <Avatar {...p} className="size-9 text-base" />
    </Link>
  ) : (
    <Link href="/my-space" className="head-cta">
      My space
    </Link>
  );
}
