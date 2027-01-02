/** AI & prompt tools (batch M2, 2026-12-21). Merged by ./text.ts. Nothing here calls an AI service. */
import { buildPrompt, chunkByTokens, cleanAiText, jsonSchemaFor, parseSchemaFields, sampleFor, textCounts, tokenCost, type CleanOptions } from "@/engines/text/ai";
import { PERSONAS, searchPrompts, type Persona } from "@/engines/text/prompts";
import type { FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";

const on = (v: string | undefined) => v === "true";
const toggle = (id: string, label: string, def = false): FieldDef => ({ id, label, kind: "toggle", default: String(def) });
const textF = (id: string, label: string, def = "", placeholder?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder });
const area = (id: string, label: string, def = "", placeholder?: string, rows = 3): FieldDef => ({ id, label, kind: "textarea", default: def, placeholder, rows });
const numF = (id: string, label: string, def: string, min: number, max: number, step: number | "any" = "any", suffix?: string): FieldDef => ({ id, label, kind: "number", default: def, min, max, step, suffix });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const opts = (xs: string[]): [string, string][] => xs.map((x) => [x, x || "—"]);
const fmtInt = (n: number) => Math.round(n).toLocaleString("en-US");
const money = (n: number) => (n === 0 ? "0" : n < 0.01 ? n.toFixed(5) : n < 1 ? n.toFixed(4) : n.toFixed(2));

const LANGUAGES = ["English", "Hindi", "Bengali", "Marathi", "Tamil", "Telugu", "Kannada", "Malayalam", "Gujarati", "Punjabi", "Odia", "Urdu", "Hinglish (Hindi in Latin letters)", "Spanish", "French", "German", "Portuguese", "Arabic", "Russian", "Japanese", "Chinese (Simplified)", "Korean", "Indonesian", "Turkish", "Swahili", "Italian", "Nepali", "Sinhala"];

/** Starter templates for the prompt builder: role, format and extra requirements. */
const TEMPLATES: Record<string, { role: string; format: string; constraints: string }> = {
  custom: { role: "", format: "", constraints: "" },
  study: { role: "a patient teacher who explains clearly", format: "short sections with headings, one example and 5 practice questions at the end", constraints: "Use simple words\nDefine every new term" },
  exam: { role: "an experienced examiner and mentor for competitive exams", format: "introduction, body with sub-headings, way forward and conclusion", constraints: "Stay within the word limit\nOnly mention facts, Articles, reports or schemes you are sure of" },
  career: { role: "a career coach and recruiter", format: "ready-to-use text, then 3 tips", constraints: "Be honest: do not invent experience\nUse action verbs and numbers" },
  email: { role: "a professional business writer", format: "an email with a subject line", constraints: "Keep it short and polite\nOne clear request" },
  code: { role: "a senior software engineer", format: "explanation, then code in a code block, then how to test it", constraints: "Point out edge cases\nPrefer simple, readable code" },
  social: { role: "a social media strategist", format: "3 options, each with a hook in the first line", constraints: "No clichés\nAdd relevant hashtags at the end" },
  business: { role: "a practical small-business advisor", format: "bullet points with numbers where possible", constraints: "Assume a small budget\nGive concrete next steps" },
  translate: { role: "a professional translator", format: "the translation, then notes on tricky phrases", constraints: "Sound natural, not word-for-word\nKeep names and numbers unchanged" },
};

const STYLES: Record<string, string> = {
  photo: "photorealistic photograph", cinematic: "cinematic film still", illustration: "detailed digital illustration", watercolor: "soft watercolour painting",
  oil: "oil painting with visible brush strokes", anime: "anime-style illustration", "3d": "3D render, soft global illumination", flat: "flat vector illustration, clean shapes",
  sketch: "pencil sketch, cross-hatching", pixel: "pixel art", logo: "minimal logo mark, simple geometric shapes, flat colours", product: "studio product photo on a clean background",
  isometric: "isometric illustration", madhubani: "Madhubani folk-art style with fine line patterns", lowpoly: "low-poly 3D art",
};

export const TEXT_CONFIGS_AI: Record<string, TextConfig> = {
  "ai.token-counter": {
    input: { label: "Paste your prompt, document or chat", sample: "Summarise the attached meeting notes into five bullet points and list every action item with an owner and a due date. Keep it under 150 words.\n\nनमस्ते! यह हिंदी में एक छोटा वाक्य है।" },
    fields: [
      numF("ctx", "Model context window", "128000", 1000, 10_000_000, 1000, "tokens"),
      numF("inPrice", "Price per 1M input tokens (optional)", "", 0, 10000, "any"),
      numF("outTokens", "Expected reply length", "500", 0, 1_000_000, 1, "tokens"),
      numF("outPrice", "Price per 1M output tokens (optional)", "", 0, 10000, "any"),
      numF("calls", "Times you'll send this", "1", 1, 10_000_000, 1),
    ],
    run: (t, v) => {
      const c = textCounts(t);
      const ctx = Number(v.ctx) || 128000, out = Number(v.outTokens) || 0, calls = Number(v.calls) || 1;
      const used = c.tokens + out;
      const pctUsed = (used / ctx) * 100;
      const stats = [
        { label: "Estimated tokens", value: fmtInt(c.tokens) }, { label: "Words", value: fmtInt(c.words) }, { label: "Characters", value: fmtInt(c.chars) },
        { label: "Context used (with reply)", value: `${pctUsed < 0.1 ? "<0.1" : pctUsed.toFixed(1)}%` },
      ];
      const inP = Number(v.inPrice), outP = Number(v.outPrice);
      if (inP > 0 || outP > 0) {
        const per = tokenCost(c.tokens, inP || 0) + tokenCost(out, outP || 0);
        stats.push({ label: "Cost per call", value: money(per) }, { label: `Cost for ${fmtInt(calls)} call${calls > 1 ? "s" : ""}`, value: money(per * calls) });
      }
      const fits = used <= ctx;
      return {
        stats,
        note: `${fits ? "Fits in the context window." : `Too long: about ${fmtInt(used - ctx)} tokens over. Split it with the AI Text Chunker.`} This is an estimate (about 4 English characters per token; Indian and other scripts use more tokens per word). Exact counts differ by model, so leave a 10–15% margin. Prices are per 1 million tokens in your currency; check your provider's current price list.`,
      };
    },
  },
  "ai.prompt-builder": {
    input: { label: "What do you want the AI to do?", placeholder: "e.g. Explain the causes of the French Revolution", sample: "Explain the main causes of inflation in India and how the RBI controls it." },
    fields: [
      select("template", "Start from", [["custom", "My own (blank)"], ["study", "Study & explain"], ["exam", "Exam answer (UPSC, boards)"], ["career", "Resume, cover letter, interview"], ["email", "Email or letter"], ["code", "Coding help"], ["social", "Social media post"], ["business", "Small business advice"], ["translate", "Translation"]], "study"),
      textF("role", "Role for the AI (optional)", "", "e.g. an economics professor"),
      area("context", "Background the AI should know (optional)", "", "Who you are, what you already know, materials to use…"),
      textF("audience", "Audience", "", "e.g. a class 12 student, my manager, a 5-year-old"),
      select("tone", "Tone", opts(["", "friendly", "formal", "simple and encouraging", "persuasive", "neutral and factual", "funny", "concise and direct"])),
      textF("format", "Output format (optional)", "", "e.g. a table, numbered steps, JSON"),
      select("length", "Length", opts(["", "under 100 words", "about 150 words", "about 250 words", "about 500 words", "detailed, as long as needed", "one short paragraph"])),
      select("language", "Answer language", opts(LANGUAGES)),
      area("constraints", "Rules (one per line, optional)", "", "Cite sources\nAvoid jargon"),
      area("example", "Example of the output you like (optional)", "", "", 2),
      toggle("askFirst", "Ask me questions first if something is unclear", true), toggle("stepByStep", "Show the steps"), toggle("checkWork", "Double-check facts and say when unsure", true),
    ],
    outputLabel: "Your prompt",
    run: (t, v) => {
      const tpl = TEMPLATES[v.template ?? "custom"] ?? TEMPLATES.custom;
      const constraints = [v.constraints ?? "", tpl.constraints].filter(Boolean).join("\n");
      const prompt = buildPrompt({ role: v.role || tpl.role, task: t, context: v.context, audience: v.audience, tone: v.tone, format: v.format || tpl.format, length: v.length, language: v.language, constraints, example: v.example, askFirst: on(v.askFirst), stepByStep: on(v.stepByStep), checkWork: on(v.checkWork) });
      const c = textCounts(prompt);
      return { output: prompt, stats: [{ label: "Words", value: c.words }, { label: "≈ Tokens", value: c.tokens }], note: "Paste it into any AI chat assistant. Replace anything in [brackets], and never paste passwords, ID numbers or private data you wouldn't want stored." };
    },
  },
  "ai.prompt-library": {
    input: null,
    fields: [select("persona", "Who is it for?", [["all", "Everyone"], ...PERSONAS], "all"), textF("q", "Search (optional)", "", "e.g. resume, upsc, lesson, budget")],
    outputLabel: "Prompts (replace the [brackets])",
    run: (_t, v) => {
      const hits = searchPrompts(v.q ?? "", (v.persona ?? "all") as Persona | "all");
      const label = Object.fromEntries(PERSONAS) as Record<Persona, string>;
      if (!hits.length) return { note: "No prompts match. Try one word such as 'email', 'exam' or 'code', or choose “Everyone”." };
      return {
        output: hits.map((p, i) => `${i + 1}. ${p.title}\n${p.prompt}`).join("\n\n"),
        stats: [{ label: "Prompts", value: hits.length }],
        table: { head: ["#", "For", "Prompt"], rows: hits.map((p, i) => [i + 1, label[p.persona], p.title]) },
        note: "Copy one prompt, replace the parts in [brackets] with your details, and paste it into any AI assistant. Check important facts the AI gives you.",
      };
    },
  },
  "ai.ai-text-cleaner": {
    input: { label: "Paste the AI answer", sample: "## Key points\n\n**Inflation** is a general rise in prices — measured in India by the CPI. Here’s why it matters 🚀 [1]\n\n- It reduces *purchasing power*\n- The RBI uses the **repo rate** to control it\n\n| Measure | Used for |\n|---|---|\n| CPI | Retail prices |\n| WPI | Wholesale prices |" },
    fields: [
      select("style", "Output style", [["plain", "Plain text (email, Word, forms)"], ["whatsapp", "WhatsApp formatting (*bold*, _italic_)"], ["markdown", "Keep Markdown, just tidy"]]),
      select("dashes", "Em dashes (—)", [["comma", "Replace with a comma"], ["hyphen", "Replace with a hyphen"], ["keep", "Keep"]]),
      toggle("quotes", "Straight quotes instead of curly", true), toggle("emoji", "Remove emoji", true), toggle("cite", "Remove citation markers like [1] or 【†】", true), toggle("hidden", "Remove hidden/zero-width characters", true),
    ],
    outputLabel: "Clean text",
    run: (t, v) => {
      const o: CleanOptions = { style: (v.style ?? "plain") as CleanOptions["style"], dashes: (v.dashes ?? "comma") as CleanOptions["dashes"], straightQuotes: on(v.quotes), removeEmoji: on(v.emoji), removeCitations: on(v.cite), removeHidden: on(v.hidden) };
      const r = cleanAiText(t, o);
      const rows = Object.entries(r.changes).map(([k, n]) => [k, n]);
      return { output: r.text, stats: [{ label: "Changes", value: rows.reduce((s, [, n]) => s + Number(n), 0) }, { label: "Words", value: textCounts(r.text).words }], table: rows.length ? { head: ["Removed or changed", "Count"], rows } : undefined };
    },
  },
  "ai.image-prompt-builder": {
    input: { label: "What should the picture show?", sample: "a tea stall on a rainy Mumbai street at dusk, people with umbrellas" },
    fields: [
      select("style", "Style", Object.keys(STYLES).map((k) => [k, STYLES[k].split(",")[0]]), "photo"),
      select("light", "Lighting", opts(["", "golden hour", "soft natural light", "dramatic side light", "neon lights", "studio softbox", "overcast", "candle light", "moonlight", "backlit"])),
      select("camera", "Camera / framing", opts(["", "close-up", "wide shot", "aerial view", "eye level", "low angle", "macro", "portrait, 85mm lens, shallow depth of field", "wide-angle 24mm", "top-down flat lay"])),
      select("mood", "Mood", opts(["", "calm", "joyful", "mysterious", "cosy", "epic", "nostalgic", "futuristic", "minimal"])),
      textF("colors", "Colours (optional)", "", "e.g. teal and orange, pastel"),
      select("aspect", "Aspect ratio", [["1:1", "1:1 square (Instagram post)"], ["4:5", "4:5 portrait post"], ["9:16", "9:16 story / reel"], ["16:9", "16:9 YouTube / slide"], ["3:2", "3:2 photo"], ["21:9", "21:9 banner"]], "1:1"),
      textF("avoid", "Avoid (negative prompt)", "blurry, extra fingers, distorted faces, watermark, text", ""),
      toggle("flag", "Add “--ar” aspect flag (for apps that use it)"), toggle("detail", "Add quality words (highly detailed, sharp focus)", true),
    ],
    outputLabel: "Image prompt",
    run: (t, v) => {
      const parts = [t.trim().replace(/\.$/, ""), STYLES[v.style ?? "photo"], v.light, v.camera, v.mood && `${v.mood} mood`, v.colors && `colour palette: ${v.colors}`, on(v.detail) ? "highly detailed, sharp focus" : ""].filter(Boolean);
      let prompt = parts.join(", ");
      if (on(v.flag)) prompt += ` --ar ${v.aspect}`;
      else prompt += `, aspect ratio ${v.aspect}`;
      const out = v.avoid?.trim() ? `${prompt}\n\nNegative prompt: ${v.avoid.trim()}` : prompt;
      return { output: out, stats: [{ label: "Words", value: textCounts(prompt).words }], note: "Works with most text-to-image tools. Don't ask for real people's likeness or other artists' copyrighted characters." };
    },
  },
  "ai.custom-instructions": {
    input: null,
    fields: [
      area("about", "About me", "I'm a final-year BTech student in Pune preparing for placements and GATE.", "Your work or studies, location, goals", 2),
      select("level", "Explain things at", [["beginner", "Beginner level"], ["intermediate", "Intermediate level"], ["expert", "Expert level, skip basics"], ["child", "A child's level"]], "intermediate"),
      select("length", "Answer length", [["short", "Short and direct"], ["balanced", "Balanced"], ["detailed", "Detailed with examples"]], "balanced"),
      select("language", "Reply language", opts(LANGUAGES)),
      select("region", "Use examples, money and laws from", [["India", "India (₹, lakh/crore)"], ["the United States", "United States"], ["the United Kingdom", "United Kingdom"], ["the European Union", "European Union"], ["the Gulf region", "Gulf"], ["Southeast Asia", "Southeast Asia"], ["Africa", "Africa"], ["anywhere (global)", "Global"]], "India"),
      select("units", "Units", [["metric", "Metric (km, kg, °C)"], ["imperial", "Imperial (miles, lb, °F)"]]),
      toggle("noFluff", "No filler, praise or repeated disclaimers", true), toggle("tables", "Use tables for comparisons", true), toggle("sources", "Say how sure you are and suggest sources to verify", true), toggle("ask", "Ask a question when my request is unclear", true), toggle("steps", "Show working for maths and code"),
      area("avoid", "Never do (optional)", "", "e.g. use American spelling, give investment tips", 2),
    ],
    outputLabel: "Custom instructions",
    run: (_t, v) => {
      const lvl: Record<string, string> = { beginner: "as if I'm a beginner, defining terms", intermediate: "at an intermediate level", expert: "at an expert level; skip the basics", child: "simply enough for a child" };
      const len: Record<string, string> = { short: "Keep answers short and direct; expand only if I ask.", balanced: "Keep answers focused, with a short example when it helps.", detailed: "Give detailed answers with examples." };
      const about = (v.about ?? "").trim();
      const lines = [
        about && `About me: ${about}`,
        "",
        "How to respond:",
        `- Explain ${lvl[v.level ?? "intermediate"]}.`,
        `- ${len[v.length ?? "balanced"]}`,
        v.language && v.language !== "English" ? `- Reply in ${v.language} unless I write in another language.` : "- Reply in the language I write in.",
        `- Use examples, currency, prices and rules from ${v.region}; use ${v.units} units.`,
        on(v.noFluff) && "- No filler, flattery or repeated disclaimers. Start with the answer.",
        on(v.tables) && "- Use a table when comparing options.",
        on(v.sources) && "- Tell me how confident you are, flag anything that may be out of date, and suggest where to verify important facts.",
        on(v.ask) && "- If my request is ambiguous, ask one short clarifying question first.",
        on(v.steps) && "- Show the working for calculations and explain code step by step.",
        ...(v.avoid ?? "").split(/\n/).map((s) => s.trim()).filter(Boolean).map((s) => `- Never ${s.replace(/^never\s+/i, "")}.`.replace(/\.\.$/, ".")),
      ].filter((x) => x !== false && x !== undefined) as string[];
      const out = lines.join("\n").replace(/^\n+/, "");
      return { output: out, stats: [{ label: "Characters", value: out.length }], note: "Paste this into your assistant's “custom instructions”, “personalisation” or “system prompt” setting. Many apps limit this to about 1,500 characters." };
    },
  },
  "ai.json-output-prompt": {
    input: { label: "Fields you want back (one per line: name: type - description; add ? for optional)", mono: true, sample: "name: string - customer's full name\nemail: string\nphone: string?\norder_total: number - in rupees\nitems: string[] - product names\npriority: enum(low, medium, high)\ndelivery_date: date?" },
    fields: [textF("name", "Name of the result", "Order"), area("task", "What should the AI extract or create?", "Extract the order details from the customer message below.", "", 2), toggle("schema", "Include the JSON Schema", true)],
    outputLabel: "Prompt and schema",
    extension: "md",
    run: (t, v) => {
      const { fields, bad } = parseSchemaFields(t);
      if (!fields.length) return { note: "Add at least one line like “title: string - the headline”. Types: string, number, integer, boolean, date, enum(a, b), object, or add [] for a list." };
      const schema = jsonSchemaFor(v.name ?? "Result", fields);
      const sample = JSON.stringify(sampleFor(fields), null, 2);
      const fieldList = fields.map((f) => `- ${f.name} (${f.type === "enum" ? `one of: ${f.values?.join(", ")}` : f.type === "array" ? `list of ${f.values?.[0] ?? "string"}` : f.type}${f.required ? "" : ", optional: use null if unknown"})${f.description ? `: ${f.description}` : ""}`).join("\n");
      const prompt = `${(v.task ?? "").trim()}\n\nReturn ONLY valid JSON (no Markdown, no explanation) with exactly these fields:\n${fieldList}\n\nIf a value is not in the input, use null instead of guessing.\n\nExample of the shape:\n${sample}`;
      const output = on(v.schema) ? `${prompt}\n\n---\nJSON Schema (for structured-output / function-calling settings):\n${JSON.stringify(schema, null, 2)}` : prompt;
      return { output, stats: [{ label: "Fields", value: fields.length }, { label: "Required", value: fields.filter((f) => f.required).length }], note: bad.length ? `Skipped lines it couldn't read: ${bad.join(" · ")}` : undefined };
    },
  },
  "ai.text-chunker": {
    input: { label: "Paste long text (notes, a chapter, a transcript)", sample: Array.from({ length: 12 }, (_, i) => `Section ${i + 1}. This paragraph stands in for a long document that is too big to paste into an AI chat in one go, so it is split into parts that each fit comfortably.`).join("\n\n") },
    fields: [numF("max", "Max tokens per part", "1500", 50, 200000, 50, "tokens"), numF("overlap", "Overlap between parts", "0", 0, 5000, 10, "tokens"), toggle("header", "Add “Part X of N” instructions for chat", true)],
    outputLabel: "Parts",
    run: (t, v) => {
      const chunks = chunkByTokens(t, Number(v.max) || 1500, Number(v.overlap) || 0);
      if (!chunks.length) return { note: "Paste some text to split." };
      const n = chunks.length;
      const head = (i: number) => (on(v.header) ? (i === 1 && n > 1 ? `[Part 1 of ${n}] I'll send a long text in ${n} parts. Reply only "OK, got part 1" until I send the last part, then follow my instructions.\n\n` : i === n && n > 1 ? `[Part ${n} of ${n}] This is the last part. Now [your instruction, e.g. summarise all parts].\n\n` : n > 1 ? `[Part ${i} of ${n}] Reply only "OK, got part ${i}".\n\n` : "") : "");
      return {
        output: chunks.map((c) => `${head(c.index)}${c.text}`).join("\n\n=====\n\n"),
        stats: [{ label: "Parts", value: n }, { label: "Total ≈ tokens", value: fmtInt(chunks.reduce((s, c) => s + c.tokens, 0)) }],
        table: { head: ["Part", "≈ Tokens", "Words", "Starts with"], rows: chunks.map((c) => [c.index, c.tokens, textCounts(c.text).words, c.text.slice(0, 50).replace(/\s+/g, " ")]) },
        note: "Parts break at paragraphs and sentences where possible. Token counts are estimates.",
      };
    },
  },
};
