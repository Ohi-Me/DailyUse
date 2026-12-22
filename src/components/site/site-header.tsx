import Link from "next/link";
import { Logo } from "./logo";
import { SearchTrigger } from "./search-trigger";
import { SpaceLink } from "./space-link";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur" style={{ viewTransitionName: "site-header" }}>
      <div className="mx-auto flex h-14 w-full max-w-content items-center gap-3 px-4">
        <Link href="/" className="rounded-md" aria-label="DailyUse home">
          <Logo />
        </Link>
        <Link href="/tools" className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground">
          All tools
        </Link>
        <div className="ml-auto flex items-center gap-1">
          <SearchTrigger className="sm:w-64" />
          <SpaceLink />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
