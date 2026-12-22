import MiniSearch from "minisearch";
import type { CategoryDef, ToolDef } from "@/registry/schema";
import { detectIntent, normalizeQuery } from "./intent";
import { STOPWORDS, SYNONYMS } from "./synonyms";

/** Slim, serialisable document per tool (plan §10.1). */
export interface SearchDoc {
  id: string;
  slug: string;
  name: string;
  summary: string;
  category: string;
  categoryName: string;
  icon: string;
  /** Category hue for the icon tile. */
  hue: number;
  aliases: string;
  verbs: string;
  tags: string;
  formatsIn: string[];
  formatsOut: string[];
  /** Preset param keys this tool understands, e.g. ["target"] or ["from", "to"]. */
  presetKeys: string[];
  template: string;
  popularity: number;
}

export interface SearchResult {
  doc: SearchDoc;
  score: number;
  /** URL params inferred from the query, e.g. { target: "50kb" }. */
  params?: Record<string, string>;
}

export function buildSearchDocs(tools: ToolDef[], categories: CategoryDef[]): SearchDoc[] {
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const hue = new Map(categories.map((c) => [c.id, c.hue]));
  return tools.map((t) => ({
    id: t.id,
    slug: t.slug,
    name: t.name,
    summary: t.summary,
    category: t.category,
    categoryName: catName.get(t.category) ?? t.category,
    icon: t.icon,
    hue: hue.get(t.category) ?? 286,
    aliases: t.aliases.join(" · "),
    verbs: t.verbs.join(" "),
    tags: t.tags.join(" · "),
    formatsIn: t.input.accept ?? [],
    formatsOut: t.output.formats ?? [],
    presetKeys: [...new Set(t.presets.flatMap((p) => Object.keys(p.params)))],
    template: t.template,
    popularity: t.popularity,
  }));
}

function expandTerms(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(" ")) {
    const w = raw.replace(/^['"]+|['".]+$/g, "");
    if (!w || STOPWORDS.has(w)) continue;
    out.push(w);
    for (const s of SYNONYMS[w] ?? []) out.push(s);
  }
  return [...new Set(out)];
}

export function createSearcher(docs: SearchDoc[]) {
  const index = new MiniSearch<SearchDoc>({
    fields: ["name", "aliases", "verbs", "tags", "formats", "summary", "categoryName"],
    storeFields: ["id"],
    extractField: (doc, field) => {
      if (field === "formats") return [...doc.formatsIn, ...doc.formatsOut].join(" ");
      return (doc as unknown as Record<string, unknown>)[field] as string;
    },
  });
  index.addAll(docs);
  const byId = new Map(docs.map((d) => [d.id, d]));
  const knownFormats = new Set(docs.flatMap((d) => [...d.formatsIn, ...d.formatsOut]));

  return function search(rawQuery: string, limit = 10): SearchResult[] {
    const normalized = normalizeQuery(rawQuery);
    if (!normalized) return [];
    const intent = detectIntent(normalized, knownFormats);
    const terms = expandTerms(intent.rest);

    const scores = new Map<string, number>();
    if (terms.length) {
      const hits = index.search(terms.join(" "), {
        combineWith: "OR",
        prefix: (term) => term.length >= 2,
        fuzzy: (term) => (term.length >= 5 ? 0.2 : term.length >= 4 ? 1 : false),
        boost: { name: 6, aliases: 5, verbs: 3, formats: 3, tags: 2, categoryName: 1.5, summary: 1 },
      });
      for (const h of hits) scores.set(h.id, h.score);
    }

    // Intent-only matches (e.g. "cm to inches" or "50kb") can rank tools text search missed.
    for (const d of docs) {
      let bonus = 0;
      if (intent.lengthPair && d.presetKeys.includes("from") && d.id === "converters.length") bonus += 40;
      if (intent.formatPair) {
        const { from, to } = intent.formatPair;
        if (d.formatsIn.includes(from) && d.formatsOut.includes(to)) bonus += 30;
      }
      if (intent.targetBytes && d.presetKeys.includes("target")) bonus += 40;
      if (bonus) scores.set(d.id, (scores.get(d.id) ?? 0) + bonus);
    }

    const q = intent.rest.trim();
    const results: SearchResult[] = [];
    for (const [id, base] of scores) {
      const doc = byId.get(id)!;
      let score = base * (1 + doc.popularity / 400);
      const name = doc.name.toLowerCase();
      // An exact alias ("loan calculator") is as strong a signal as the tool's own name.
      const exactAlias = q !== "" && doc.aliases.toLowerCase().split(" · ").includes(q);
      if (name === q || doc.slug === q.replace(/ /g, "-") || exactAlias) score *= 2;
      else if (q && name.startsWith(q)) score *= 1.3;

      let params: Record<string, string> | undefined;
      if (intent.targetLabel && doc.presetKeys.includes("target")) params = { target: intent.targetLabel };
      if (intent.lengthPair && doc.id === "converters.length") params = { ...intent.lengthPair };
      results.push({ doc, score, params });
    }
    results.sort((a, b) => b.score - a.score || b.doc.popularity - a.doc.popularity);
    return results.slice(0, limit);
  };
}

export type Searcher = ReturnType<typeof createSearcher>;
