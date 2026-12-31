import Link from "next/link";
import { categories, tools } from "@/registry";
import { BrowseMenu } from "./browse-menu";
import { Logo } from "./logo";
import { SearchTrigger } from "./search-trigger";
import { SpaceLink } from "./space-link";
import { ThemeToggle } from "./theme-toggle";

/** A bar that floats over the page, so the sky and each category's colour reach the top of the screen. */
export function SiteHeader() {
  const lite = categories.map(({ slug, name, icon, hue }) => ({ slug, name, icon, hue }));
  return (
    <header className="site-header" style={{ viewTransitionName: "site-header" }}>
      <div className="head-bar">
        <Link href="/" className="head-logo" aria-label="DailyUse home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex items-center">
          <BrowseMenu categories={lite} total={tools.length} />
          <Link href="/tools" className="head-link hidden sm:inline-flex md:hidden">
            All tools
          </Link>
          <Link href="/puzzles" className="head-link hidden sm:inline-flex">
            Puzzles
          </Link>
          <Link href="/about" className="head-link hidden md:inline-flex">
            About
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <SearchTrigger className="h-9 border-transparent bg-muted sm:w-56 lg:w-72" />
          <ThemeToggle />
          <SpaceLink />
        </div>
      </div>
    </header>
  );
}
