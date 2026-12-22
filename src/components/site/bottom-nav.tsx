"use client";

import { House, LayoutGrid, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProfile } from "@/lib/space";
import { Avatar } from "./my-space-avatar";
import { openSearch } from "./open-search";

/** Thumb-reach navigation on phones. Larger screens use the header. */
export function BottomNav() {
  const path = usePathname();
  const p = useProfile();
  const item = (href: string, label: string, icon: React.ReactNode) => (
    <Link href={href} className="bottom-item" aria-current={path === href ? "page" : undefined}>
      <span className="bottom-icon">{icon}</span>
      {label}
    </Link>
  );
  return (
    <nav aria-label="Quick navigation" className="bottom-nav sm:hidden">
      {item("/", "Home", <House aria-hidden />)}
      {item("/tools", "Tools", <LayoutGrid aria-hidden />)}
      <button type="button" className="bottom-item" onClick={openSearch}>
        <span className="bottom-icon">
          <Search aria-hidden />
        </span>
        Search
      </button>
      {item("/my-space", "My space", p ? <Avatar name={p.name} hue={p.hue} /> : <UserRound aria-hidden />)}
    </nav>
  );
}
