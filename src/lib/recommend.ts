import type { SearchDoc } from "./search/search";

/**
 * Suggests tools from what someone used. Each used tool votes for others in its category and with shared tags;
 * frequent use counts more, but with diminishing weight so one habit doesn't fill the whole list.
 * Tools already used are left out, and no category takes more than half of the places.
 */
export function recommend(docs: readonly SearchDoc[], counts: Readonly<Record<string, number>>, starter: readonly string[], limit = 6): SearchDoc[] {
  const used = docs.filter((d) => counts[d.slug]);
  const words = (d: SearchDoc) => new Set(d.tags.toLowerCase().split(/[\s,]+/).filter((w) => w.length > 2));
  const profile = used.map((d) => ({ d, w: Math.log2(1 + counts[d.slug]), tags: words(d) }));
  const scored = docs
    .filter((d) => !counts[d.slug])
    .map((d) => {
      const tags = words(d);
      let score = starter.includes(d.slug) ? 2 : 0;
      for (const p of profile) {
        const shared = [...p.tags].filter((t) => tags.has(t)).length;
        score += p.w * ((p.d.category === d.category ? 1 : 0) + Math.min(3, shared) * 0.8);
      }
      return { d, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score + b.d.popularity / 100 - (a.score + a.d.popularity / 100));
  const out: SearchDoc[] = [], perCategory = new Map<string, number>();
  for (const { d } of scored) {
    const n = perCategory.get(d.category) ?? 0;
    if (n >= Math.ceil(limit / 2)) continue;
    perCategory.set(d.category, n + 1);
    out.push(d);
    if (out.length === limit) break;
  }
  return out;
}
