import { allSlugs } from "@/registry";

/** Every folder in src/app that is a page (a test keeps this list complete). */
export const FIXED_PAGES = ["about", "coffee", "feedback", "my-space", "privacy", "puzzles", "refunds", "search", "terms", "tools"];
const pages = new Set([...FIXED_PAGES, ...allSlugs()]);

export const isPage = (path: string) => path === "/" || pages.has(path.replace(/^\//, "").replace(/\/$/, ""));
