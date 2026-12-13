/** Loaded on demand (dynamic import) so pages do not ship the search index up front. */
import { categories, tools } from "@/registry";
import { buildSearchDocs, createSearcher } from "./search";

const docs = buildSearchDocs(tools, categories);
export const search = createSearcher(docs);
export const popularDocs = docs.slice(0, 6);
export type { SearchDoc, SearchResult } from "./search";
