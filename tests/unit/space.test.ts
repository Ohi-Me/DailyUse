import { describe, expect, it } from "vitest";
import { recommend } from "@/lib/recommend";
import { buildSearchDocs } from "@/lib/search/search";
import { parseCounts, parseProfile } from "@/lib/space";
import { AUDIENCES, SLOT_TOOLS } from "@/lib/day";
import { categories, tools } from "@/registry";

const docs = buildSearchDocs(tools, categories);

describe("suggestions", () => {
  it("follows what someone uses and never repeats a used tool", () => {
    const out = recommend(docs, { "merge-pdf": 5, "split-pdf": 3 }, [], 6);
    expect(out).toHaveLength(6);
    expect(out.map((d) => d.slug)).not.toContain("merge-pdf");
    expect(out.filter((d) => d.category === "pdf").length).toBe(3); // half the list at most
  });
  it("starts from the chosen group before anything was used", () => {
    const starter = AUDIENCES.find((a) => a.id === "exams")!.slugs;
    for (const d of recommend(docs, {}, starter, 4)) expect(starter).toContain(d.slug);
  });
  it("points only at tools that exist", () => {
    const slugs = new Set(tools.map((t) => t.slug));
    for (const s of [...AUDIENCES.flatMap((a) => a.slugs), ...Object.values(SLOT_TOOLS).flatMap((x) => x.slugs)]) expect(slugs, s).toContain(s);
  });
});

describe("stored space data", () => {
  it("rejects damaged profiles and counts", () => {
    for (const bad of [null, 5, "x", [], {}, { name: "" }, { name: 3 }]) expect(parseProfile(bad)).toBeNull();
    expect(parseCounts(null)).toEqual({});
    expect(parseCounts({ "merge-pdf": 2, bad: "x", worse: -1 })).toEqual({ "merge-pdf": 2 });
  });
});
