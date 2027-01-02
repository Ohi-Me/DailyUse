import { describe, expect, it } from "vitest";
import { TEXT_CONFIGS } from "@/tool-ui/configs/text";
import { initialValues } from "@/tool-ui/parts/fields";

/** Pasted text that makes careless search patterns take minutes. No tool may freeze the page on any of it. */
const N = 20_000;
const WALLS: Record<string, string> = {
  letters: "a".repeat(N) + "!", digits: "1".repeat(N) + "!", spaces: " ".repeat(N) + "x", lines: "\n".repeat(N) + "x", dots: "a.".repeat(N / 2) + "@",
  dashes: "a-".repeat(N / 2), brackets: "([{<".repeat(N / 4), quotes: "\"'`".repeat(N / 3), stars: "*_".repeat(N / 2), slashes: "/*<!--".repeat(N / 6), commas: "1,".repeat(N / 2),
};

describe("text tools and walls of text", () => {
  for (const [id, config] of Object.entries(TEXT_CONFIGS)) {
    it(`${id} answers quickly`, async () => {
      const slow: string[] = [];
      for (const [name, text] of Object.entries(WALLS)) {
        const start = performance.now();
        try {
          await config.run(text, initialValues(config.fields ?? [], {}), "");
        } catch (e) {
          expect(e).toBeInstanceOf(Error); // a clear refusal is fine
        }
        const ms = performance.now() - start;
        if (ms > 1500) slow.push(`${name} ${Math.round(ms)} ms`);
      }
      expect(slow).toEqual([]);
    }, 120_000);
  }
});
