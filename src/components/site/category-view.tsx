import { toolsInCategory, type CategoryDef } from "@/registry";
import { Breadcrumbs } from "./breadcrumbs";
import { ToolGrid } from "./tool-card";

export function CategoryView({ category }: { category: CategoryDef }) {
  const list = toolsInCategory(category.id);
  return (
    <div className="mx-auto w-full max-w-content px-4 py-8">
      <Breadcrumbs trail={[{ name: category.name, href: `/${category.slug}` }]} />
      <h1 className="mt-4 text-3xl font-semibold">{category.name} tools</h1>
      <p className="mt-2 mb-8 max-w-2xl text-muted-foreground">{category.description}</p>
      <ToolGrid tools={list} headingLevel="h2" />
    </div>
  );
}
