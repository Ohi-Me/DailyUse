import type { Metadata } from "next";
import { ToolGrid } from "@/components/site/tool-card";
import { tools } from "@/registry";

export const metadata: Metadata = {
  title: "All tools A–Z",
  description: "Every free DailyUse tool in one alphabetical list.",
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  const sorted = [...tools].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="mx-auto w-full max-w-content px-4 py-8">
      <h1 className="text-3xl font-semibold">All tools</h1>
      <p className="mt-2 mb-8 text-muted-foreground tabular">{sorted.length} tools, A to Z</p>
      <ToolGrid tools={sorted} headingLevel="h2" />
    </div>
  );
}
