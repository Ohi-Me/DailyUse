/** Loaded on demand (dynamic import) so pages do not ship the search index up front. */
import { categories, tools } from "@/registry";
import { hasExtension } from "@/lib/files";
import { recommend } from "@/lib/recommend";
import { buildSearchDocs, createSearcher, type SearchResult } from "./search";

const docs = buildSearchDocs(tools, categories);
export const search = createSearcher(docs);
const bySlug = new Map(docs.map((d) => [d.slug, d]));
export const docBySlug = (slug: string) => bySlug.get(slug);
export { instantAnswer } from "./instant";

/** Tools that open every one of these files, best known first, optionally filtered by words. */
export function toolsForFiles(files: File[], query = "", limit = 7): SearchResult[] {
  const fits = docs.filter((d) => d.formatsIn.length > 0 && !d.formatsIn.includes("*") && files.every((f) => hasExtension(f, d.formatsIn)));
  if (query) {
    const ids = new Set(fits.map((d) => d.id));
    return search(query, docs.length).filter((r) => ids.has(r.doc.id)).slice(0, limit);
  }
  return fits.sort((a, b) => b.popularity - a.popularity).slice(0, limit).map((doc) => ({ doc, score: 0 }));
}

export const suggest = (counts: Readonly<Record<string, number>>, starter: readonly string[], limit?: number) => recommend(docs, counts, starter, limit);
export const popularDocs = docs.slice(0, 6);
export type { SearchDoc, SearchResult } from "./search";
