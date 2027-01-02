import { defineTool } from "../define";
import type { ToolInput } from "../schema";

/** AI & Prompts category (batch M2, 2026-12-21). Text-template tools; configs in src/tool-ui/configs/ai.ts. */
const ADDED = "2026-12-21";
const NOT_SENT: [string, string] = ["Does this tool send my text to an AI?", "No. It runs entirely in your browser and never contacts any AI service; you copy the result into the assistant you use."];

type T = { id: string; slug: string; name: string; icon: string; popularity: number; summary: string; tags: string[]; aliases: string[]; faq: [string, string][]; related: string[]; generator?: boolean; howTo?: string[] };
const ai = (t: T): ToolInput =>
  defineTool({
    id: `ai.${t.id}`, slug: t.slug, name: t.name, category: "ai", template: t.generator ? "generator" : "text-transform", icon: t.icon, popularity: t.popularity,
    summary: t.summary, tags: t.tags, aliases: t.aliases, verbs: [], presets: [], faq: [...t.faq, NOT_SENT], related: t.related, addedAt: ADDED, howTo: t.howTo,
    input: t.generator ? { kind: "form" } : { kind: "text" }, output: { kind: "text" },
  });

export const aiTools: ToolInput[] = [
  ai({
    id: "token-counter", slug: "ai-token-counter", name: "AI Token Counter & Cost Estimator", icon: "Coins", popularity: 62,
    summary: "Estimate tokens, words and context-window use for any prompt or document, and what it will cost per call.",
    tags: ["tokens", "llm", "context window", "api cost", "prompt length"], aliases: ["token counter", "chatgpt token counter", "llm token calculator", "ai api cost calculator", "how many tokens is my text", "context window calculator"],
    faq: [["How accurate is the estimate?", "Usually within about 10–20% for English. Every model has its own tokenizer, and Hindi, Tamil and other scripts take more tokens per word, so keep a margin."], ["Where do I get prices?", "From your AI provider's price list, quoted per million input and output tokens. Prices change often, so the tool doesn't assume any."]],
    related: ["ai.text-chunker", "ai.prompt-builder", "text.word-counter"],
  }),
  ai({
    id: "prompt-builder", slug: "ai-prompt-builder", name: "AI Prompt Builder (Templates for Any Task)", icon: "Wand2", popularity: 70,
    summary: "Turn a rough request into a clear, structured prompt with role, context, format, length, language and rules.",
    tags: ["prompt", "prompt engineering", "chatgpt", "gemini", "claude", "ai assistant"], aliases: ["prompt generator", "chatgpt prompt generator", "prompt maker", "better ai prompts", "prompt template", "write a prompt"],
    faq: [["Why does structure help?", "AI assistants answer better when they know who they're talking to, what format you need, how long it should be and what to avoid. The builder adds those parts for you."], ["Can I get the answer in Hindi or another language?", "Yes. Pick the answer language; the prompt asks the AI to reply in it."]],
    related: ["ai.prompt-library", "ai.custom-instructions", "ai.json-output-prompt"],
  }),
  ai({
    id: "prompt-library", slug: "ai-prompt-library", name: "AI Prompt Library for Students, Jobs & Work", icon: "Library", popularity: 66, generator: true,
    summary: "Ready-to-use AI prompts for school, college, UPSC, CA, job hunting, teaching, coding, business and more.",
    tags: ["prompts", "prompt library", "students", "upsc", "resume", "teachers"], aliases: ["chatgpt prompts for students", "best ai prompts", "prompts for upsc", "prompts for resume", "chatgpt prompts list", "prompt ideas"],
    faq: [["How do I use a prompt?", "Copy it, replace the parts in [square brackets] with your own details, and paste it into any AI assistant."], ["Can AI answers be wrong?", "Yes. Check important facts, numbers, laws and exam details against official sources."]],
    related: ["ai.prompt-builder", "ai.custom-instructions"], howTo: ["Choose who the prompts are for, or search a word like “resume”.", "Copy the prompt you like.", "Replace the [brackets] and paste it into your AI assistant."],
  }),
  ai({
    id: "ai-text-cleaner", slug: "ai-text-cleaner", name: "AI Text Cleaner (Remove Markdown, ** and —)", icon: "Eraser", popularity: 64,
    summary: "Clean AI answers for email, Word or WhatsApp: remove **, ##, em dashes, emoji, citation marks and hidden characters.",
    tags: ["markdown", "chatgpt formatting", "clean text", "em dash", "whatsapp"], aliases: ["remove markdown from chatgpt", "remove asterisks from text", "chatgpt text cleaner", "remove em dash", "convert markdown to plain text", "ai text formatter"],
    faq: [["What does WhatsApp style do?", "It turns **bold** into *bold* and *italic* into _italic_, the way WhatsApp formats messages, instead of removing them."], ["What happens to tables?", "Markdown tables become tab-separated rows, so they paste neatly into Excel or Google Sheets."]],
    related: ["text.remove-line-breaks", "ai.prompt-builder"],
  }),
  ai({
    id: "image-prompt-builder", slug: "ai-image-prompt-generator", name: "AI Image Prompt Generator", icon: "ImagePlus", popularity: 52,
    summary: "Build detailed text-to-image prompts with style, lighting, camera, mood, colours, aspect ratio and a negative prompt.",
    tags: ["image prompt", "text to image", "ai art", "negative prompt"], aliases: ["image prompt generator", "ai art prompt", "text to image prompt", "prompt for ai image", "negative prompt generator"],
    faq: [["Which apps does it work with?", "Most text-to-image generators. Turn on the “--ar” flag only for apps that use that syntax; otherwise the aspect ratio is written in words."]],
    related: ["ai.prompt-builder"],
  }),
  ai({
    id: "custom-instructions", slug: "ai-custom-instructions-generator", name: "AI Custom Instructions Generator", icon: "UserCog", popularity: 48, generator: true,
    summary: "Write custom instructions (a system prompt) so your AI assistant always answers at your level, language and region.",
    tags: ["custom instructions", "system prompt", "personalisation", "ai settings"], aliases: ["custom instructions for chatgpt", "system prompt generator", "ai personalization", "how to make ai answer better"],
    faq: [["Where do I paste it?", "In your assistant's settings: look for “custom instructions”, “personalisation”, “memory” or “system prompt”. For API apps, use it as the system message."]],
    related: ["ai.prompt-builder", "ai.prompt-library"], howTo: ["Describe yourself in a line or two.", "Pick level, length, language and region.", "Copy the instructions into your assistant's settings."],
  }),
  ai({
    id: "json-output-prompt", slug: "ai-json-output-prompt", name: "AI JSON Output Prompt & Schema Builder", icon: "Braces", popularity: 40,
    summary: "List the fields you want and get a prompt that makes an AI return clean JSON, plus a matching JSON Schema.",
    tags: ["json", "structured output", "json schema", "function calling", "extraction"], aliases: ["structured output prompt", "json schema generator for llm", "make chatgpt return json", "function calling schema"],
    faq: [["What types can I use?", "string, number, integer, boolean, date, enum(a, b), object, and any type followed by [] for a list. Add ? to make a field optional."]],
    related: ["developer.json-formatter", "ai.prompt-builder"],
  }),
  ai({
    id: "text-chunker", slug: "ai-text-chunker", name: "AI Text Chunker (Split by Tokens)", icon: "Scissors", popularity: 46,
    summary: "Split long notes, chapters or transcripts into token-sized parts with overlap and “Part X of N” chat instructions.",
    tags: ["chunk", "split text", "tokens", "rag", "long text"], aliases: ["split text for chatgpt", "text splitter by tokens", "chunk text for llm", "paste long text into chatgpt"],
    faq: [["Why add “Part X of N”?", "It tells the assistant to wait until every part has arrived before answering, so it doesn't summarise only the first part."], ["What overlap should I use?", "For search and RAG, 10–15% of the part size keeps context across boundaries. For chat, no overlap is fine."]],
    related: ["ai.token-counter"],
  }),
];
