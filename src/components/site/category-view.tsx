import { toolsInCategory, type CategoryDef } from "@/registry";
import { Breadcrumbs } from "./breadcrumbs";
import { IconTile } from "./icon";
import { ToolGrid } from "./tool-card";

export function CategoryView({ category }: { category: CategoryDef }) {
  const list = toolsInCategory(category.id);
  return (
    <div className="tool-page mx-auto w-full max-w-content px-4 py-6" style={{ "--tile-h": category.hue, "--wash-h": "10.75rem" } as React.CSSProperties}>
      <Breadcrumbs trail={[{ name: category.name, href: `/${category.slug}` }]} />
      <div className="mt-4 flex items-center gap-3">
        <IconTile name={category.icon} hue={category.hue} className="page-icon size-12 rounded-xl [&_svg]:size-6" />
        <h1 className="text-3xl font-semibold sm:text-4xl">{category.name} tools</h1>
      </div>
      <p className="mt-2 mb-10 max-w-2xl text-muted-foreground">{category.description}</p>
      <ToolGrid tools={list} headingLevel="h2" />
    </div>
  );
}
