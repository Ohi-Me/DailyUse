import type { Metadata } from "next";
import { toLite } from "@/components/site/tool-lite";
import { ToolsBrowser } from "@/components/site/tools-browser";
import { categories, tools, toolsInCategory } from "@/registry";

export const metadata: Metadata = {
  title: "All tools",
  description: "Every free DailyUse tool in one place: filter by name or category.",
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  const lite = tools.map(toLite);
  const cats = categories
    .map((c) => ({ id: c.id, name: c.name, count: toolsInCategory(c.id).length }))
    .sort((a, b) => b.count - a.count);
  return (
    <div className="mx-auto w-full max-w-content px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">All tools</h1>
      <p className="mt-2 mb-4 text-muted-foreground">Free, private tools that run in your browser. Filter by name or pick a category.</p>
      <ToolsBrowser tools={lite} categories={cats} />
    </div>
  );
}
