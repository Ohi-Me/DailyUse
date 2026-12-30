import type { Metadata } from "next";
import Link from "next/link";
import { HostWindow } from "@/components/site/host-window";
import { SearchTrigger } from "@/components/site/search-trigger";
import { ToolGrid } from "@/components/site/tool-card";
import { tools } from "@/registry";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-tool px-4 py-12">
      <div className="flex flex-col gap-8 sm:flex-row sm:items-center">
        <HostWindow who="astronaut" hue={275} className="w-32" />
        <div>
          <h1 className="text-4xl font-semibold sm:text-5xl">Page not found</h1>
          <p className="mt-2 text-lg text-muted-foreground">
            That address does not exist. Search for what you need, or{" "}
            <Link href="/tools" className="underline underline-offset-4">
              browse all tools
            </Link>
            .
          </p>
        </div>
      </div>
      <SearchTrigger size="hero" className="mt-10 mb-8" />
      <h2 className="mb-3 text-lg font-semibold">Popular tools</h2>
      <ToolGrid tools={tools.slice(0, 6)} />
    </div>
  );
}
