import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { CategoryView } from "@/components/site/category-view";
import { ToolView } from "@/components/site/tool-view";
import { SITE_NAME } from "@/lib/site";
import { allSlugs, categoryHeading, resolveSlug } from "@/registry";

/**
 * The whole page depends on the slug (tool vs category), so there is no shared App Shell worth streaming.
 * Blocking also keeps a real 404 status for unknown slugs. Known slugs are prerendered by generateStaticParams.
 */
export const instant = false;

export function generateStaticParams() {
  return allSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">, parent: ResolvingMetadata): Promise<Metadata> {
  const { slug } = await params;
  const match = resolveSlug(slug);
  if (!match) return {};
  const heading = match.kind === "tool" ? match.tool.seo.title : categoryHeading(match.category);
  const description = match.kind === "tool" ? match.tool.seo.description : match.category.summary;
  const image = match.kind === "tool" && match.tool.seo.image;
  return {
    // Tool SEO titles already carry the site name.
    title: match.kind === "tool" ? { absolute: heading } : heading,
    description,
    alternates: { canonical: `/${slug}` },
    // A page replaces the whole object of the layout, so the picture for shared links and the site name are passed on.
    openGraph: {
      siteName: SITE_NAME,
      type: "website",
      title: heading,
      description,
      url: `/${slug}`,
      images: image ? { url: image, width: 1200, height: 630 } : (await parent).openGraph?.images,
    },
  };
}

export default async function SlugPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const match = resolveSlug(slug);
  if (!match) notFound();
  return match.kind === "tool" ? <ToolView tool={match.tool} /> : <CategoryView category={match.category} />;
}
