import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tools } from "@/registry";

const source = readFileSync("src/tool-ui/loaders.tsx", "utf8");
const entries = new Map(
  [...source.matchAll(/"([a-z0-9-]+\.[a-z0-9-]+)": dynamic\(\(\) => import\("\.\/(tools\/[a-z0-9-]+)"\)/g)].map((m) => [m[1], m[2]]),
);

describe("tool UI loaders", () => {
  it("has a UI file for every listed tool", () => {
    for (const t of tools) {
      const path = entries.get(t.id);
      expect(path, `${t.id} has no loader`).toBeDefined();
      expect(existsSync(`src/tool-ui/${path}.tsx`), `${path} is missing`).toBe(true);
    }
  });

  it("has no loader for an unlisted tool", () => {
    expect([...entries.keys()].sort()).toEqual(tools.map((t) => t.id).sort());
  });
});
