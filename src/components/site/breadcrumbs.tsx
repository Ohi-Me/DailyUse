import Link from "next/link";
import { Fragment } from "react";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SITE_URL } from "@/lib/site";
import { JsonLd } from "./json-ld";

export function Breadcrumbs({ trail }: { trail: { name: string; href: string }[] }) {
  const all = [{ name: "Home", href: "/" }, ...trail];
  return (
    <>
      <Breadcrumb>
        <BreadcrumbList>
          {all.map((item, i) =>
            i === all.length - 1 ? (
              <BreadcrumbItem key={item.href} className="max-sm:sr-only">
                <BreadcrumbPage>{item.name}</BreadcrumbPage>
              </BreadcrumbItem>
            ) : (
              <Fragment key={item.href}>
                <BreadcrumbItem>
                  {/* A plain Link: BreadcrumbLink uses a hook and this is a server component. */}
                  <Link href={item.href} className="transition-colors hover:text-foreground">
                    {item.name}
                  </Link>
                </BreadcrumbItem>
                <BreadcrumbSeparator className={i === all.length - 2 ? "max-sm:hidden" : undefined} />
              </Fragment>
            ),
          )}
        </BreadcrumbList>
      </Breadcrumb>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map((item, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: item.name,
            item: new URL(item.href, SITE_URL).toString(),
          })),
        }}
      />
    </>
  );
}
