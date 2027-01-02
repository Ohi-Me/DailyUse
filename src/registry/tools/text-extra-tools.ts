import { defineTool } from "../define";
import type { ToolInput } from "../schema";

const tool = (
  id: string, slug: string, name: string, group: string | undefined, icon: string, popularity: number, summary: string,
  tags: string[], aliases: string[], faq: [string, string], related: string[], seoTitle?: string,
): ToolInput => defineTool({
  id, slug, name, template: "text-transform", category: id.split(".")[0] as ToolInput["category"], ...(group ? { group } : {}), icon, popularity,
  summary, tags, aliases, verbs: ["convert"], presets: [], faq: [faq], related, seoTitle, addedAt: "2026-12-14",
});

const EXTRACT_FAQ: [string, string] = ["Is my text sent anywhere?", "No. The search runs in your browser, so you can safely paste private lists and documents."];

export const textExtraTools: ToolInput[] = [
  tool("text.fancy-text", "fancy-text-generator", "Fancy Text Generator", "Transform", "Sparkles", 64,
    "Turn text into bold, italic, script, gothic, bubble, monospace and other Unicode styles you can paste anywhere.",
    ["fancy text", "fonts", "unicode", "bio"], ["fancy font generator", "instagram fonts", "bold text generator", "cursive text", "stylish text"],
    ["Why do these fonts work on Instagram?", "They are Unicode letters, not a font file, so any app that shows text can display them."], ["text.upside-down-text", "text.case-converter"]),
  tool("text.upside-down-text", "upside-down-text", "Upside Down & Mirror Text", "Transform", "FlipVertical2", 42,
    "Flip text upside down or mirror it so it reads backwards, then copy it anywhere.",
    ["upside down", "flip text", "mirror", "reverse"], ["flip text", "upside down text generator", "mirror text", "backwards text"],
    ["Do all letters flip?", "Letters, digits and common punctuation do; characters without an upside-down look-alike stay as they are."], ["text.fancy-text", "text.reverse-text"]),
  tool("text.invisible-characters", "invisible-character-remover", "Invisible Character Detector & Remover", "Clean", "ScanLine", 48,
    "Find and remove zero-width spaces, hidden joiners, direction marks, soft hyphens and odd spaces, with a count of each.",
    ["zero width", "invisible", "hidden characters", "clean"], ["remove zero width space", "detect hidden characters", "invisible text remover"],
    ["Why remove hidden characters?", "They break searches, passwords, code and spreadsheet matching, and can hide text inside copied content."], ["text.text-cleaner", "language.unicode-normalizer"]),
  tool("language.unicode-normalizer", "unicode-normalizer", "Unicode Normalizer (NFC, NFD, NFKC, NFKD)", undefined, "Languages", 30,
    "Convert text to NFC, NFD, NFKC or NFKD and see exactly which characters changed.",
    ["unicode", "normalize", "nfc", "nfkc"], ["unicode normalization", "nfc converter", "normalize unicode"],
    ["Which form should I use?", "NFC for storing and comparing text; NFKC when you also want look-alikes such as ﬁ or full-width letters folded for search."], ["text.invisible-characters", "developer.unicode-inspector"]),
  tool("language.devanagari-transliteration", "hindi-to-english-transliteration", "Hindi to English Letters (Transliteration)", undefined, "Languages", 50,
    "Write Hindi, Marathi, Nepali or Sanskrit Devanagari text in Roman letters, easy or scholarly spelling.",
    ["hindi", "devanagari", "transliteration", "roman"], ["hindi to english transliteration", "devanagari to roman", "hindi to hinglish", "marathi to english letters"],
    ["Is this a translation?", "No. It changes the script, not the language: नमस्ते becomes namaste."], ["language.russian-transliteration"]),
  tool("text.email-extractor", "email-extractor", "Email Address Extractor", "Analyse", "Mail", 52,
    "Pull every email address out of text, remove duplicates and sort them, one per line.",
    ["email", "extract", "list", "contacts"], ["extract emails from text", "email finder in text", "email list cleaner"], EXTRACT_FAQ, ["text.url-extractor", "text.remove-duplicate-lines"]),
  tool("text.url-extractor", "url-extractor", "URL & Link Extractor", "Analyse", "Link2", 44,
    "Find every web link in text or pasted HTML and list them without duplicates.",
    ["url", "links", "extract", "list"], ["extract links from text", "link extractor", "get urls from text"], EXTRACT_FAQ, ["text.email-extractor"]),
  tool("text.number-extractor", "number-extractor", "Number Extractor", "Analyse", "Hash", 36,
    "Extract every number from text, including decimals, negatives and thousands separators.",
    ["numbers", "extract", "digits", "data"], ["extract numbers from text", "get numbers from string", "find numbers in text"], EXTRACT_FAQ, ["text.email-extractor"]),
  tool("text.phone-extractor", "phone-number-extractor", "Phone Number Extractor", "Analyse", "MessageCircle", 38,
    "Find phone numbers in text in local and international formats and list them once each.",
    ["phone", "extract", "numbers", "contacts"], ["extract phone numbers", "phone number finder"], EXTRACT_FAQ, ["text.email-extractor"]),
  tool("text.hashtag-extractor", "hashtag-extractor", "Hashtag Extractor", "Analyse", "Hash", 32,
    "Collect every hashtag from posts or captions, without duplicates, ready to reuse.",
    ["hashtags", "extract", "social", "instagram"], ["extract hashtags", "hashtag finder"], EXTRACT_FAQ, ["text.hashtag-formatter"]),
  tool("text.word-wrap", "word-wrap", "Word Wrap (Fixed Line Width)", "Transform", "WrapText", 34,
    "Wrap text to a fixed number of characters per line without breaking words, for emails, code and plain text.",
    ["wrap", "line width", "format", "text"], ["wrap text at 80 characters", "line wrap tool", "hard wrap text"],
    ["Are paragraphs kept?", "Yes. Each paragraph is wrapped on its own and blank lines stay."], ["text.remove-line-breaks", "text.text-splitter"]),
  tool("text.text-splitter", "text-splitter", "Text Splitter (Split into Parts)", "Transform", "Scissors", 40,
    "Split long text into parts by characters, words or lines, keeping words whole, with optional numbering.",
    ["split", "chunk", "parts", "limit"], ["split text into chunks", "text chunker", "split long text", "character limit splitter"],
    ["Will words be cut in half?", "Not when splitting by characters, unless a single word is longer than a part; parts end at a space."], ["text.thread-splitter", "text.word-wrap"]),
];
