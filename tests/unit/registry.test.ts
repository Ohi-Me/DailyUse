import { describe, expect, it } from "vitest";
import { allCategories, allSlugs, allTools, categories, resolveSlug, tools } from "@/registry";
import { CATEGORY_IDS, toolDefSchema, type ToolDef } from "@/registry/schema";
import { validateRegistry } from "@/registry/validate";

describe("registry", () => {
  it("defines all 24 categories exactly once", () => {
    expect(allCategories.map((c) => c.id).sort()).toEqual([...CATEGORY_IDS].sort());
  });

  it("has no validation problems", () => {
    expect(validateRegistry(allCategories, allTools)).toEqual([]);
  });

  it("has unique slugs across tools and categories", () => {
    const slugs = allSlugs();
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("only publishes categories that have tools", () => {
    for (const c of categories)
      expect(tools.some((t) => t.category === c.id || t.secondaryCategories.includes(c.id))).toBe(true);
  });

  it("resolves tool and category slugs", () => {
    expect(resolveSlug("merge-pdf")).toMatchObject({ kind: "tool" });
    expect(resolveSlug("pdf")).toMatchObject({ kind: "category" });
    expect(resolveSlug("does-not-exist")).toBeUndefined();
    expect(resolveSlug("audio")).toMatchObject({ kind: "category" });
  });

  it("keeps all 12 Phase 1 pilot tools", () => {
    expect(tools.map((t) => t.slug)).toEqual(
      expect.arrayContaining(
      [
        "base64-encode-decode",
        "case-converter",
        "compress-image",
        "emi-calculator",
        "json-formatter",
        "length-converter",
        "merge-pdf",
        "password-generator",
        "percentage-calculator",
        "qr-code-generator",
        "resize-image",
        "word-counter",
        ]),
    );
  });

  it("never repeats an FAQ question within a tool (React keys and FAQ schema)", () => {
    const dupes = allTools.flatMap((t) => {
      const qs = t.faqs.map((f) => f.q.trim().toLowerCase());
      return qs.filter((q, i) => qs.indexOf(q) !== i).map((q) => `${t.id}: ${q}`);
    });
    expect(dupes).toEqual([]);
  });

  it("gives every tool a unique SEO title within 70 characters", () => {
    const titles = tools.map((t) => t.seo.title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const t of titles) expect(t.length).toBeLessThanOrEqual(70);
  });
});

describe("validateRegistry catches mistakes", () => {
  const base = allTools[0];
  const clone = (patch: Partial<ToolDef>): ToolDef => toolDefSchema.parse({ ...base, ...patch });

  it("flags reserved and duplicate slugs", () => {
    const reserved = validateRegistry(allCategories, [
      ...allTools,
      clone({ id: "pdf.copy", slug: "search", description: "x".repeat(80) }),
    ]);
    expect(reserved.some((p) => p.includes("reserved"))).toBe(true);
    const dup = validateRegistry(allCategories, [...allTools, clone({ id: "pdf.copy", description: "y".repeat(80) })]);
    expect(dup.some((p) => p.includes("already used"))).toBe(true);
  });

  it("flags remote tools without declared network use", () => {
    const problems = validateRegistry(allCategories, [
      ...allTools,
      clone({ id: "pdf.remote", slug: "remote-thing", processing: "remote", description: "z".repeat(80) }),
    ]);
    expect(problems.some((p) => p.includes("declare network"))).toBe(true);
  });

  it("flags unknown related tools and icons", () => {
    const problems = validateRegistry(allCategories, [
      ...allTools,
      clone({ id: "pdf.other", slug: "other-pdf", related: ["nope.nope"], icon: "NotAnIcon", description: "w".repeat(80) }),
    ]);
    expect(problems.some((p) => p.includes("does not exist"))).toBe(true);
    expect(problems.some((p) => p.includes("unknown icon"))).toBe(true);
  });
});
