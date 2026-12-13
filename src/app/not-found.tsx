import type { Metadata } from "next";
import Link from "next/link";
import { SearchTrigger } from "@/components/site/search-trigger";
import { ToolGrid } from "@/components/site/tool-card";
import { tools } from "@/registry";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-tool px-4 py-12">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted-foreground">
        That address does not exist. Search for what you need, or{" "}
        <Link href="/tools" className="underline">
          browse all tools
        </Link>
        .
      </p>
      <SearchTrigger size="hero" className="my-6" />
      <h2 className="mb-3 text-lg font-semibold">Popular tools</h2>
      <ToolGrid tools={tools.slice(0, 6)} />
    </div>
  );
}
