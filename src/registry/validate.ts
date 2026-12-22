import { isIconName } from "./icons";
import { RESERVED_SLUGS } from "./reserved-slugs";
import type { CategoryDef, ToolDef } from "./schema";

/**
 * Cross-entry checks the Zod schema cannot express (plan §9.4).
 * Returns a list of human-readable problems; empty means valid.
 */
export function validateRegistry(categories: CategoryDef[], tools: ToolDef[]): string[] {
  const problems: string[] = [];
  const categoryIds = new Set(categories.map((c) => c.id));
  const toolIds = new Set<string>();
  const slugs = new Map<string, string>();

  const claimSlug = (slug: string, owner: string) => {
    if (RESERVED_SLUGS.has(slug)) problems.push(`${owner}: slug "${slug}" is reserved`);
    const prev = slugs.get(slug);
    if (prev) problems.push(`${owner}: slug "${slug}" already used by ${prev}`);
    slugs.set(slug, owner);
  };

  for (const c of categories) {
    claimSlug(c.slug, `category ${c.id}`);
    if (!isIconName(c.icon)) problems.push(`category ${c.id}: unknown icon "${c.icon}"`);
  }

  const descriptions = new Map<string, string>();
  for (const t of tools) {
    const owner = `tool ${t.id}`;
    if (toolIds.has(t.id)) problems.push(`${owner}: duplicate id`);
    toolIds.add(t.id);
    claimSlug(t.slug, owner);

    if (!t.id.startsWith(`${t.category}.`))
      problems.push(`${owner}: id must start with its category "${t.category}."`);
    if (!categoryIds.has(t.category)) problems.push(`${owner}: unknown category ${t.category}`);
    for (const s of t.secondaryCategories) {
      if (!categoryIds.has(s)) problems.push(`${owner}: unknown secondary category ${s}`);
      if (s === t.category) problems.push(`${owner}: secondary category repeats primary`);
    }
    if (!isIconName(t.icon)) problems.push(`${owner}: unknown icon "${t.icon}"`);

    if (t.processing === "remote" && !t.network?.length)
      problems.push(`${owner}: remote tools must declare network use`);
    if (t.processing !== "remote" && t.network?.length)
      problems.push(`${owner}: only remote tools may declare network hosts`);
    if (t.processing === "local-download" && !t.downloadSizeMB)
      problems.push(`${owner}: local-download tools must declare downloadSizeMB`);

    if (t.input.kind === "files" && !t.input.accept?.length)
      problems.push(`${owner}: file tools must list accepted formats`);

    const group = categories.find((c) => c.id === t.category)?.groups ?? [];
    if (t.group && group.length && !group.includes(t.group))
      problems.push(`${owner}: group "${t.group}" is not defined on category ${t.category}`);

    const key = t.description.toLowerCase().replace(/\W+/g, " ").trim();
    const dup = descriptions.get(key);
    if (dup) problems.push(`${owner}: description duplicates ${dup}`);
    descriptions.set(key, t.id);

    if (t.reviewedAt < t.addedAt) problems.push(`${owner}: reviewedAt is before addedAt`);
  }

  for (const t of tools) {
    for (const r of t.related) {
      if (!toolIds.has(r)) problems.push(`tool ${t.id}: related tool "${r}" does not exist`);
      if (r === t.id) problems.push(`tool ${t.id}: lists itself as related`);
    }
  }

  return problems;
}
