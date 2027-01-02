import type { MetadataRoute } from "next";
import { categories, tools } from "@/registry";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, SITE_URL).toString();
  return [
    ...["/", "/tools", "/puzzles", "/coffee", "/about", "/my-space", "/privacy", "/terms", "/refunds"].map((p) => ({ url: url(p) })),
    ...categories.map((c) => ({ url: url(`/${c.slug}`) })),
    ...tools.map((t) => ({ url: url(`/${t.slug}`), lastModified: t.reviewedAt })),
  ];
}
