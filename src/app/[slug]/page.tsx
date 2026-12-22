import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryView } from "@/components/site/category-view";
import { ToolView } from "@/components/site/tool-view";
import { allSlugs, resolveSlug } from "@/registry";

/**
 * The whole page depends on the slug (tool vs category), so there is no shared App Shell worth streaming.
 * Blocking also keeps a real 404 status for unknown slugs. Known slugs are prerendered by generateStaticParams.
 */
export const instant = false;

export function generateStaticParams() {
  return allSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const match = resolveSlug(slug);
  if (!match) return {};
  const heading = match.kind === "tool" ? match.tool.seo.title : `${match.category.name} tools`;
  const description = match.kind === "tool" ? match.tool.seo.description : match.category.summary;
  return {
    // Tool SEO titles already carry the site name.
    title: match.kind === "tool" ? { absolute: heading } : heading,
    description,
    alternates: { canonical: `/${slug}` },
    openGraph: { title: heading, description, url: `/${slug}` },
  };
}

export default async function SlugPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const match = resolveSlug(slug);
  if (!match) notFound();
  return match.kind === "tool" ? <ToolView tool={match.tool} /> : <CategoryView category={match.category} />;
}
