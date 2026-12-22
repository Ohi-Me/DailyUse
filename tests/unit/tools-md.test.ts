/**
 * docs/TOOLS.md is the human-readable list of every live tool, by category and group. It is generated from the
 * registry so it can't drift: run `UPDATE_TOOLS_MD=1 pnpm vitest run tests/unit/tools-md.test.ts` after adding tools.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { categories, tools, toolsInCategory } from "@/registry";

const FILE = resolve(__dirname, "../../docs/TOOLS.md");
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const anchor = (s: string) => s.toLowerCase().replace(/[^a-z0-9 -]/g, "").trim().replace(/\s+/g, "-");

function render(): string {
  const cats = [...categories].sort((a, b) => a.order - b.order);
  // Counted once each: a few tools are also listed in a second category.
  const total = tools.length;
  const out = [
    "# DailyUse tools",
    "",
    `**${total} tools** in ${cats.length} categories. Every tool runs in the browser; nothing is uploaded.`,
    "Each tool lives at `/<slug>` and each category at `/<category-slug>`.",
    "",
    "_Generated from the registry by `tests/unit/tools-md.test.ts`; don't edit by hand._",
    "",
    "## Categories",
    "",
    "| Category | Tools | Page |",
    "| --- | ---: | --- |",
    ...cats.map((c) => `| [${c.name}](#${anchor(c.name)}) | ${toolsInCategory(c.id).length} | \`/${c.slug}\` |`),
    "",
  ];
  for (const c of cats) {
    const list = toolsInCategory(c.id);
    out.push(`## ${c.name}`, "", `${c.summary} (${list.length} tools)`, "");
    const groups = [...(c.groups ?? []), ""];
    const byGroup = new Map<string, typeof list>();
    for (const t of list) {
      const g = t.group && groups.includes(t.group) ? t.group : "";
      byGroup.set(g, [...(byGroup.get(g) ?? []), t]);
    }
    for (const g of groups) {
      const ts = byGroup.get(g);
      if (!ts?.length) continue;
      if (g || byGroup.size > 1) out.push(`### ${g || "Other"}`, "");
      out.push("| Tool | Slug | What it does |", "| --- | --- | --- |");
      for (const t of [...ts].sort((a, b) => a.name.localeCompare(b.name))) out.push(`| ${cell(t.name)} | \`${t.slug}\` | ${cell(t.summary)} |`);
      out.push("");
    }
  }
  return out.join("\n");
}

describe("docs/TOOLS.md", () => {
  it("matches the registry", () => {
    const md = render();
    if (process.env.UPDATE_TOOLS_MD || !existsSync(FILE)) {
      mkdirSync(dirname(FILE), { recursive: true });
      writeFileSync(FILE, md);
    }
    expect(readFileSync(FILE, "utf8").replace(/\r\n/g, "\n")).toBe(md);
  });
});
