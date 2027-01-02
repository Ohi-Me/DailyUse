/**
 * Helpers for working with AI chat assistants: token estimates, cleaning pasted AI answers, splitting long text
 * into chunks, and building prompts and JSON output schemas. Pure functions; nothing is sent anywhere.
 */

// ------------------------------------------------------------------ tokens

/**
 * Rough token estimate that works across scripts. Real tokenisers differ by model, so this is an estimate:
 * English ≈ 4 characters per token; digits and punctuation cost more; most non-Latin scripts (Devanagari, Tamil,
 * Arabic, Cyrillic) take about one token per 1–2 characters; CJK about one per character.
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  let latinRun = 0, tokens = 0;
  const flush = () => { tokens += Math.ceil(latinRun / 4); latinRun = 0; };
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    if (c < 0x80) {
      if (/[a-zA-Z]/.test(ch)) latinRun++;
      else if (/\s/.test(ch)) { if (ch === "\n") { flush(); tokens += 0.5; } else latinRun++; }
      else { flush(); tokens += /\d/.test(ch) ? 0.4 : 0.6; }
    } else {
      flush();
      if ((c >= 0x3040 && c <= 0x30ff) || (c >= 0x4e00 && c <= 0x9fff) || (c >= 0xac00 && c <= 0xd7af)) tokens += 1; // kana, CJK, Hangul
      else if (c >= 0x1f000) tokens += 2; // emoji
      else if (c >= 0x0900 && c <= 0x0dff) tokens += 0.8; // Indic scripts
      else if (c >= 0x0400 && c <= 0x06ff) tokens += 0.5; // Cyrillic, Greek-ish, Hebrew, Arabic
      else tokens += 0.6; // accented Latin and others
    }
  }
  flush();
  return Math.max(1, Math.round(tokens));
}

export interface TextCounts { chars: number; words: number; lines: number; tokens: number }
export function textCounts(text: string): TextCounts {
  return { chars: [...text].length, words: (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length, lines: text ? text.split(/\r?\n/).length : 0, tokens: estimateTokens(text) };
}

/** Cost in money for a number of tokens at a price per million. */
export const tokenCost = (tokens: number, pricePerMillion: number) => (tokens / 1_000_000) * pricePerMillion;

// ------------------------------------------------------------------ cleaning AI answers

export interface CleanOptions {
  style: "plain" | "whatsapp" | "markdown";
  dashes: "keep" | "comma" | "hyphen";
  straightQuotes: boolean;
  removeEmoji: boolean;
  removeCitations: boolean;
  removeHidden: boolean;
}

/** Strip Markdown and the usual tell-tale formatting from an AI answer so it pastes cleanly into email, Word or chat. */
export function cleanAiText(text: string, o: CleanOptions): { text: string; changes: Record<string, number> } {
  const changes: Record<string, number> = {};
  const count = (key: string, re: RegExp, s: string) => { const n = (s.match(re) ?? []).length; if (n) changes[key] = (changes[key] ?? 0) + n; };
  let s = text.replace(/\r\n/g, "\n");
  if (o.removeHidden) { count("Hidden characters", /[\u200B-\u200D\u2060\uFEFF\u00AD]/g, s); s = s.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "").replace(/\u00A0|\u202F/g, " "); }
  if (o.removeCitations) {
    const re = /\s?(?:【[^】]*】|\[\^?\d+(?:[,–-]\s?\d+)*\]|\(\s*(?:source|citation)[^)]*\))/gi;
    count("Citation markers", re, s); s = s.replace(re, "");
  }
  if (o.style !== "markdown") {
    count("Headings", /^#{1,6}\s+/gm, s);
    s = s.replace(/^#{1,6}\s+(.*)$/gm, (_, h: string) => (o.style === "whatsapp" ? `*${h.trim()}*` : h.trim()));
    count("Bold/italic marks", /\*\*|__|(?<![\w*])\*(?=\S)|(?<=\S)\*(?![\w*])/g, s);
    s = s.replace(/\*\*\*(.+?)\*\*\*/g, o.style === "whatsapp" ? "*_$1_*" : "$1")
      .replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_, a?: string, b?: string) => (o.style === "whatsapp" ? `\u0001${a ?? b}\u0001` : (a ?? b)!))
      .replace(/(?<![\w*])\*(?!\s)([^*\n]+?)\*(?![\w*])/g, o.style === "whatsapp" ? "_$1_" : "$1")
      .replace(/\u0001/g, "*");
    s = s.replace(/~~(.+?)~~/g, o.style === "whatsapp" ? "~$1~" : "$1");
    s = s.replace(/^[ \t]*[-*+]\s+\[([ xX])\]\s+/gm, (_, x: string) => (x.trim() ? "☑ " : "☐ "));
    count("Bullets", /^([ \t]*)[-*+]\s+/gm, s); s = s.replace(/^([ \t]*)[-*+]\s+/gm, "$1• ");
    s = s.replace(/^[ \t]*>\s?/gm, "");
    s = s.replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1").replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "$1 ($2)");
    s = s.replace(/```[\w-]*\n?([\s\S]*?)```/g, o.style === "whatsapp" ? "```$1```" : "$1").replace(/`([^`\n]+)`/g, "$1");
    s = s.replace(/^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$/gm, "");
    // Markdown tables → tab-separated rows (paste into a spreadsheet) without the |---| line.
    s = s.replace(/^[ \t]*\|?[ \t]*:?-{2,}:?[ \t]*(?:\|[ \t]*:?-{2,}:?[ \t]*)+\|?[ \t]*(?:\n|$)/gm, "").replace(/^[ \t]*\|(.+)\|[ \t]*$/gm, (_, row: string) => row.split("|").map((c) => c.trim()).join("\t"));
  }
  if (o.dashes !== "keep") {
    count("Em/en dashes", /\s?[—–]\s?/g, s);
    s = s.replace(/(\d)\s?–\s?(\d)/g, "$1-$2").replace(/\s?[—–]\s?/g, o.dashes === "comma" ? ", " : " - ");
  }
  if (o.straightQuotes) { count("Curly quotes", /[“”‘’]/g, s); s = s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'"); }
  if (o.removeEmoji) { const re = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]\uFE0F?/gu; count("Emoji", re, s); s = s.replace(re, "").replace(/\u200D/g, ""); }
  s = s.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  return { text: s, changes };
}

// ------------------------------------------------------------------ chunking

export interface Chunk { index: number; text: string; tokens: number }

/** Split text into chunks of at most `maxTokens` (estimated), breaking at paragraphs, then sentences, then words. */
export function chunkByTokens(text: string, maxTokens: number, overlapTokens = 0): Chunk[] {
  const max = Math.max(20, Math.floor(maxTokens));
  const overlap = Math.min(Math.max(0, Math.floor(overlapTokens)), Math.floor(max / 2));
  const units: string[] = [];
  for (const para of text.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    const p = para.trim();
    if (!p) continue;
    if (estimateTokens(p) <= max) { units.push(p); continue; }
    for (const sent of p.match(/[^.!?।\n]+(?:[.!?।]+|\n|$)\s*/g) ?? [p]) {
      if (estimateTokens(sent) <= max) { units.push(sent.trim()); continue; }
      let cur = "";
      for (const w of sent.split(/(\s+)/)) { if (estimateTokens(cur + w) > max && cur.trim()) { units.push(cur.trim()); cur = ""; } cur += w; }
      if (cur.trim()) units.push(cur.trim());
    }
  }
  const chunks: Chunk[] = [];
  let cur: string[] = [];
  const push = () => { if (cur.length) { const t = cur.join("\n\n"); chunks.push({ index: chunks.length + 1, text: t, tokens: estimateTokens(t) }); } };
  for (const u of units) {
    const next = [...cur, u].join("\n\n");
    if (cur.length && estimateTokens(next) > max) {
      push();
      // Carry the tail of the previous chunk forward as overlap.
      const tail: string[] = [];
      if (overlap) {
        const words = cur.join("\n\n").split(/\s+/);
        let k = words.length;
        while (k > 0 && estimateTokens(words.slice(k - 1).join(" ")) <= overlap) k--;
        if (k < words.length) tail.push(`…${words.slice(k).join(" ")}`);
      }
      cur = [...tail, u];
    } else cur.push(u);
  }
  push();
  return chunks;
}

// ------------------------------------------------------------------ prompts

export interface PromptSpec {
  role?: string; task: string; context?: string; audience?: string; tone?: string; format?: string; length?: string;
  language?: string; constraints?: string; example?: string; askFirst?: boolean; stepByStep?: boolean; checkWork?: boolean;
}

/** A clear, structured prompt from parts. Empty parts are left out. */
export function buildPrompt(p: PromptSpec): string {
  const out: string[] = [];
  if (p.role?.trim()) out.push(`You are ${p.role.trim().replace(/^(you are|act as)\s+/i, "").replace(/\.$/, "")}.`);
  out.push(`## Task\n${p.task.trim()}`);
  if (p.context?.trim()) out.push(`## Context\n${p.context.trim()}`);
  const req: string[] = [];
  if (p.audience?.trim()) req.push(`Audience: ${p.audience.trim()}.`);
  if (p.tone?.trim()) req.push(`Tone: ${p.tone.trim()}.`);
  if (p.format?.trim()) req.push(`Format: ${p.format.trim()}.`);
  if (p.length?.trim()) req.push(`Length: ${p.length.trim()}.`);
  if (p.language?.trim() && !/^english$/i.test(p.language.trim())) req.push(`Write the answer in ${p.language.trim()}.`);
  for (const c of (p.constraints ?? "").split(/\n/).map((s) => s.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean)) req.push(c.endsWith(".") ? c : `${c}.`);
  if (p.stepByStep) req.push("Work through it step by step and show the key steps.");
  if (p.checkWork) req.push("Before answering, check your facts and calculations; say clearly if you are unsure or if something needs verifying.");
  if (req.length) out.push(`## Requirements\n${req.map((r) => `- ${r}`).join("\n")}`);
  if (p.example?.trim()) out.push(`## Example of what I want\n${p.example.trim()}`);
  if (p.askFirst) out.push("If anything important is missing or unclear, ask me up to 3 short questions before you start.");
  return out.join("\n\n");
}

export interface SchemaField { name: string; type: "string" | "number" | "integer" | "boolean" | "array" | "object" | "enum" | "date"; description: string; required: boolean; values?: string[] }

/** Lines like "name: string - full name" or "status: enum(open, closed)?" → fields. A trailing ? marks optional. */
export function parseSchemaFields(text: string): { fields: SchemaField[]; bad: string[] } {
  const fields: SchemaField[] = [], bad: string[] = [];
  for (const raw of text.split(/\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = /^([A-Za-z_][\w]*)\s*(\?)?\s*:\s*([a-z]+)(?:\(([^)]*)\))?(\[\])?\s*(\?)?\s*(?:[-–—:]\s*(.*))?$/i.exec(line);
    if (!m) { bad.push(line); continue; }
    let type = m[3].toLowerCase() as SchemaField["type"] | "list" | "text" | "int" | "float" | "bool";
    const alias: Record<string, SchemaField["type"]> = { list: "array", text: "string", int: "integer", float: "number", bool: "boolean", str: "string" };
    type = (alias[type] ?? type) as SchemaField["type"];
    if (!["string", "number", "integer", "boolean", "array", "object", "enum", "date"].includes(type)) { bad.push(line); continue; }
    const values = m[4]?.split(",").map((s) => s.trim()).filter(Boolean);
    const f: SchemaField = { name: m[1], type: m[5] ? "array" : (type as SchemaField["type"]), description: (m[7] ?? "").trim(), required: !(m[2] || m[6]), values };
    if (m[5]) f.values = [type, ...(values ?? [])];
    fields.push(f);
  }
  return { fields, bad };
}

type Json = { [k: string]: unknown };
function fieldSchema(f: SchemaField): Json {
  const d = f.description ? { description: f.description } : {};
  if (f.type === "array") {
    const inner = f.values?.[0] as SchemaField["type"] | undefined;
    return { type: "array", items: inner && inner !== "array" ? fieldSchema({ ...f, type: inner, values: f.values?.slice(1), description: "" }) : { type: "string" }, ...d };
  }
  if (f.type === "enum") return { type: "string", enum: f.values?.length ? f.values : ["a", "b"], ...d };
  if (f.type === "date") return { type: "string", format: "date", ...d };
  if (f.type === "object") return { type: "object", additionalProperties: true, ...d };
  return { type: f.type, ...d };
}

/** JSON Schema (draft 2020-12) for the fields, with no extra properties allowed. */
export function jsonSchemaFor(name: string, fields: SchemaField[]): Json {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema", title: name || "Result", type: "object",
    properties: Object.fromEntries(fields.map((f) => [f.name, fieldSchema(f)])),
    required: fields.filter((f) => f.required).map((f) => f.name), additionalProperties: false,
  };
}

/** A sample object matching the fields (to show the model what to return). */
export function sampleFor(fields: SchemaField[]): Json {
  const one = (f: SchemaField): unknown => {
    switch (f.type) {
      case "number": return 12.5;
      case "integer": return 3;
      case "boolean": return true;
      case "date": return "2026-01-31";
      case "enum": return f.values?.[0] ?? "a";
      case "object": return {};
      case "array": return [one({ ...f, type: (f.values?.[0] as SchemaField["type"]) ?? "string", values: f.values?.slice(1) })];
      default: return f.description ? `<${f.description.toLowerCase().slice(0, 40)}>` : "<text>";
    }
  };
  return Object.fromEntries(fields.map((f) => [f.name, one(f)]));
}
