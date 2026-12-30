import { categoryInputs } from "./categories";
import { categoryDefSchema, toolDefSchema, type CategoryDef, type CategoryId, type ToolDef } from "./schema";
import { calculatorTools } from "./tools/calculators";
import { calculatorTools2 } from "./tools/calculators-2";
import { scienceTools } from "./tools/science";
import { mathsTools } from "./tools/maths";
import { universityTools } from "./tools/university";
import { engineeringTools } from "./tools/engineering";
import { medicalTools } from "./tools/medical";
import { identifierTools } from "./tools/identifiers";
import { pdfFileTools } from "./tools/pdf-tools";
import { imageFileTools } from "./tools/image-files";
import { documentFileTools } from "./tools/document-files";
import { filesTools } from "./tools/files-tools";
import { mediaTools } from "./tools/media-tools";
import { everydayTools } from "./tools/everyday-tools";
import { textExtraTools } from "./tools/text-extra-tools";
import { chemistryTools, dataDevTools, devReferenceTools, funRandomTools, subtitleCiteTools, webSeoTools } from "./tools/data-dev-tools";
import { businessTools, calculusTools, graphingTools, householdTools } from "./tools/household-tools";
import { designTools } from "./tools/design-tools";
import { businessDocTools, careerCommerceTools } from "./tools/business-docs";
import { aiTools } from "./tools/ai-tools";
import { gapTools, imageFxTools, n3Tools, n4TextTools, n5CustomTools, n6Tools, n7Tools, n8Tools, n9Tools, n10Tools, n11Tools, n12Tools, personalTools } from "./tools/gap-tools";
import { converterTools } from "./tools/converters";
import { developerTools } from "./tools/developer";
import { imageBatchTools } from "./tools/image-tools";
import { qrTools } from "./tools/qr-tools";
import { textTools as textBatch } from "./tools/text-tools";
import { textTools2 } from "./tools/text-tools-2";
import { generatorTools } from "./tools/generators";
import { imageTools } from "./tools/image";
import { numberTools } from "./tools/numbers";
import { pdfTools } from "./tools/pdf";
import { textTools } from "./tools/text";
import { validateRegistry } from "./validate";

export type { CategoryDef, CategoryId, ToolDef } from "./schema";

const toolInputs = [
  ...pdfTools,
  ...imageTools,
  ...textTools,
  ...developerTools,
  ...numberTools,
  ...generatorTools,
  ...converterTools,
  ...calculatorTools,
  ...calculatorTools2,
  ...scienceTools,
  ...mathsTools,
  ...universityTools,
  ...engineeringTools,
  ...medicalTools,
  ...identifierTools,
  ...pdfFileTools,
  ...imageFileTools,
  ...documentFileTools,
  ...filesTools,
  ...mediaTools,
  ...everydayTools,
  ...textExtraTools,
  ...dataDevTools,
  ...webSeoTools,
  ...funRandomTools,
  ...subtitleCiteTools,
  ...devReferenceTools,
  ...chemistryTools,
  ...householdTools,
  ...businessTools,
  ...businessDocTools,
  ...aiTools,
  ...careerCommerceTools,
  ...gapTools,
  ...personalTools,
  ...n3Tools,
  ...imageFxTools,
  ...n4TextTools,
  ...n5CustomTools,
  ...n6Tools,
  ...n7Tools,
  ...n8Tools,
  ...n9Tools,
  ...n10Tools,
  ...n11Tools,
  ...n12Tools,
  ...graphingTools,
  ...calculusTools,
  ...designTools,
  ...textBatch,
  ...textTools2,
  ...imageBatchTools,
  ...qrTools,
];

/** Parse once at module load; a broken entry fails the build and every test immediately. */
export const allCategories: CategoryDef[] = categoryInputs
  .map((c) => categoryDefSchema.parse(c))
  .sort((a, b) => a.order - b.order);

export const allTools: ToolDef[] = toolInputs.map((t) => {
  const parsed = toolDefSchema.safeParse(t);
  if (!parsed.success) {
    throw new Error(`Invalid tool "${t.id}": ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
  }
  return parsed.data;
});

const problems = validateRegistry(allCategories, allTools);
if (problems.length) throw new Error(`Registry is invalid:\n- ${problems.join("\n- ")}`);

/** Only live and beta tools are ever listed or routed. Drafts stay out of the site. */
export const tools: ToolDef[] = allTools
  .filter((t) => t.status !== "draft")
  .sort((a, b) => b.popularity - a.popularity || a.name.localeCompare(b.name));

const toolById = new Map(tools.map((t) => [t.id, t]));
const toolBySlug = new Map(tools.map((t) => [t.slug, t]));

/** The title of a category page: "PDF tools", "Document tools", but "Calculators" and "Unit Converters" as they are. */
export function categoryHeading({ name }: Pick<CategoryDef, "name">): string {
  return /(Calculators|Converters)$/.test(name) ? name : `${name.replace(/^Documents$/, "Document")} tools`;
}

export function toolsInCategory(id: CategoryId): ToolDef[] {
  return tools.filter((t) => t.category === id || t.secondaryCategories.includes(id));
}

/** Categories that have at least one live tool. Empty categories get no page (no thin pages). */
export const categories: CategoryDef[] = allCategories.filter((c) => toolsInCategory(c.id).length > 0);
const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));
const categoryById = new Map(allCategories.map((c) => [c.id, c]));

export function getTool(id: string): ToolDef | undefined {
  return toolById.get(id);
}

export function getCategory(id: CategoryId): CategoryDef {
  const c = categoryById.get(id);
  if (!c) throw new Error(`Unknown category ${id}`);
  return c;
}

export type SlugMatch = { kind: "tool"; tool: ToolDef } | { kind: "category"; category: CategoryDef };

export function resolveSlug(slug: string): SlugMatch | undefined {
  const tool = toolBySlug.get(slug);
  if (tool) return { kind: "tool", tool };
  const category = categoryBySlug.get(slug);
  if (category) return { kind: "category", category };
  return undefined;
}

export function allSlugs(): string[] {
  return [...categories.map((c) => c.slug), ...tools.map((t) => t.slug)];
}

export function relatedTools(tool: ToolDef): ToolDef[] {
  const explicit = tool.related.map((id) => toolById.get(id)).filter((t): t is ToolDef => !!t);
  const sameCategory = tools.filter(
    (t) => t.id !== tool.id && t.category === tool.category && !tool.related.includes(t.id),
  );
  return [...explicit, ...sameCategory].slice(0, 6);
}

export function toolHref(tool: ToolDef, params?: Record<string, string>): string {
  const qs = params && Object.keys(params).length ? `?${new URLSearchParams(params)}` : "";
  return `/${tool.slug}${qs}`;
}
