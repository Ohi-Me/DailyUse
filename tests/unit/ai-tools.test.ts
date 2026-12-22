import { describe, expect, it } from "vitest";
import { buildPrompt, chunkByTokens, cleanAiText, estimateTokens, jsonSchemaFor, parseSchemaFields, sampleFor, textCounts } from "@/engines/text/ai";

const CLEAN = { style: "plain", dashes: "comma", straightQuotes: true, removeEmoji: true, removeCitations: true, removeHidden: true } as const;

describe("AI helpers", () => {
  it("estimates tokens in a sensible range for English and Hindi", () => {
    const en = "The quick brown fox jumps over the lazy dog. ".repeat(20); // ~ 200 tokens with real tokenisers
    expect(estimateTokens(en)).toBeGreaterThan(150);
    expect(estimateTokens(en)).toBeLessThan(300);
    expect(estimateTokens("नमस्ते दुनिया")).toBeGreaterThan(5);
    expect(estimateTokens("")).toBe(0);
    expect(textCounts("Hello world\nnext").words).toBe(3);
  });

  it("cleans Markdown, dashes, quotes, citations and emoji from AI answers", () => {
    const r = cleanAiText("## Summary\n\n**Bold** point — here’s why 🚀 [1]\n- item one\n- item two\n\n| A | B |\n|---|---|\n| 1 | 2 |", CLEAN);
    expect(r.text).toBe("Summary\n\nBold point, here's why\n• item one\n• item two\n\nA\tB\n1\t2");
    expect(r.changes["Em/en dashes"]).toBe(1);
    const w = cleanAiText("**Hi** and *you*", { ...CLEAN, style: "whatsapp" });
    expect(w.text).toBe("*Hi* and _you_");
    expect(cleanAiText("pages 10–12", CLEAN).text).toBe("pages 10-12");
  });

  it("chunks long text under the limit with overlap", () => {
    const text = Array.from({ length: 30 }, (_, i) => `Paragraph ${i + 1} has some words in it to fill space nicely.`).join("\n\n");
    const chunks = chunkByTokens(text, 60, 10);
    expect(chunks.length).toBeGreaterThan(3);
    for (const c of chunks) expect(c.tokens).toBeLessThanOrEqual(75);
    expect(chunks[1].text.startsWith("…")).toBe(true);
    expect(chunkByTokens("short text", 100)).toHaveLength(1);
  });

  it("builds a structured prompt and skips empty parts", () => {
    const p = buildPrompt({ role: "Act as a UPSC mentor.", task: "Explain federalism.", format: "bullet points", language: "Hindi", constraints: "- cite Articles\nunder 250 words", askFirst: true });
    expect(p).toContain("You are a UPSC mentor.");
    expect(p).toContain("- Write the answer in Hindi.");
    expect(p).toContain("- cite Articles.");
    expect(p).not.toContain("## Context");
  });

  it("parses fields into a JSON schema and a sample", () => {
    const { fields, bad } = parseSchemaFields("name: string - full name\nage: int\nstatus: enum(open, closed)?\ntags: string[]\nnonsense line");
    expect(bad).toEqual(["nonsense line"]);
    const s = jsonSchemaFor("Lead", fields) as { required: string[]; properties: Record<string, { type: string; enum?: string[]; items?: { type: string } }> };
    expect(s.required).toEqual(["name", "age", "tags"]);
    expect(s.properties.status.enum).toEqual(["open", "closed"]);
    expect(s.properties.tags.items?.type).toBe("string");
    expect(sampleFor(fields)).toMatchObject({ age: 3, status: "open", tags: ["<text>"] });
  });
});
