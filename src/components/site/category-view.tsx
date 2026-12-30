import { categoryHeading, toolsInCategory, type CategoryDef } from "@/registry";
import { Breadcrumbs } from "./breadcrumbs";
import { HOSTS, HostWindow } from "./host-window";
import { IconTile } from "./icon";
import { ToolGrid } from "./tool-card";

export function CategoryView({ category }: { category: CategoryDef }) {
  const list = toolsInCategory(category.id);
  return (
    <div className="tool-page mx-auto w-full max-w-content px-4 py-6" style={{ "--tile-h": category.hue, "--wash-h": "12.5rem" } as React.CSSProperties}>
      {/* On phones the host takes the place of the icon, and the text goes under both. */}
      <div className="mb-10 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 sm:grid-rows-[auto_1fr] sm:gap-x-10 sm:gap-y-2">
        <div className="flex flex-col">
          <Breadcrumbs trail={[{ name: category.name, href: `/${category.slug}` }]} />
          <div className="mt-auto flex items-center gap-3 pt-4">
            <IconTile name={category.icon} hue={category.hue} className="page-icon size-12 rounded-xl max-sm:hidden [&_svg]:size-6" />
            <h1 className="text-3xl font-semibold sm:text-4xl">{categoryHeading(category)}</h1>
          </div>
        </div>
        <HostWindow {...HOSTS[category.id]} hue={category.hue} className="sm:row-span-2" />
        <p className="max-w-2xl text-muted-foreground max-sm:col-span-2">{category.description}</p>
      </div>
      <ToolGrid tools={list} headingLevel="h2" />
    </div>
  );
}
