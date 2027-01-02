import type { ToolInput } from "../schema";

export const developerTools: ToolInput[] = [
  {
    id: "developer.json-formatter",
    slug: "json-formatter",
    name: "JSON Formatter & Validator",
    summary: "Pretty-print, minify and validate JSON with clear error positions.",
    description:
      "Format messy JSON with 2-space, 4-space or tab indentation, minify it for transport, or validate it and see exactly which line and column is wrong. Your JSON never leaves the browser.",
    category: "developer",
    group: "Format",
    tags: ["json", "format", "beautify", "validate", "minify", "pretty print"],
    aliases: ["json beautifier", "json validator", "json pretty print", "json minifier", "format json", "json lint"],
    verbs: ["format", "beautify", "validate", "minify", "prettify"],
    input: { kind: "text" },
    output: { kind: "text", formats: ["json"] },
    processing: "local",
    template: "text-transform",
    howTo: [
      "Paste or type your JSON into the input box.",
      "Choose Format or Minify and the indentation you like.",
      "Copy the result or download it as a .json file.",
    ],
    faqs: [
      {
        q: "Is my JSON sent anywhere?",
        a: "No. Parsing and formatting happen entirely in your browser. Nothing is uploaded or logged.",
      },
      {
        q: "Can it sort keys?",
        a: "Yes. Turn on Sort keys to order object keys alphabetically at every level, which makes diffs easier to read.",
      },
      {
        q: "Does it accept comments or trailing commas?",
        a: "No. Standard JSON does not allow them, so the validator reports them as errors with their position.",
      },
    ],
    notFor: ["JSON5 or JSONC with comments", "Converting JSON to CSV (coming soon)"],
    related: ["developer.base64"],
    icon: "Braces",
    seo: {
      title: "JSON Formatter & Validator – Beautify and Minify JSON | DailyUse",
      description:
        "Free online JSON formatter, beautifier, minifier and validator with exact error positions. Runs in your browser; your data is never uploaded.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 88,
  },
  {
    id: "developer.base64",
    slug: "base64-encode-decode",
    name: "Base64 Encode / Decode",
    summary: "Encode text to Base64 or decode Base64 back to text (UTF-8 safe).",
    description:
      "Convert text to Base64 and back with full Unicode (UTF-8) support, including emoji and Indian scripts. Supports the URL-safe alphabet. Everything runs locally in your browser.",
    category: "developer",
    group: "Encode",
    tags: ["base64", "encode", "decode", "utf-8", "url-safe"],
    aliases: ["base64 encoder", "base64 decoder", "base64 converter", "text to base64", "base64 to text", "b64"],
    verbs: ["encode", "decode", "convert"],
    input: { kind: "text" },
    output: { kind: "text" },
    processing: "local",
    template: "text-transform",
    howTo: [
      "Choose Encode or Decode.",
      "Paste your text or Base64 string.",
      "Copy the converted result.",
    ],
    faqs: [
      {
        q: "Is Base64 encryption?",
        a: "No. Base64 is an encoding that anyone can reverse. Do not use it to hide passwords or secrets.",
      },
      {
        q: "What is URL-safe Base64?",
        a: "It replaces + and / with - and _ and drops the = padding, so the result can be used in URLs and file names.",
      },
    ],
    notFor: ["Encrypting secrets", "Encoding files or images (coming soon)"],
    related: ["developer.json-formatter", "security.password-generator"],
    icon: "Binary",
    seo: {
      title: "Base64 Encode and Decode Online – UTF-8 Safe | DailyUse",
      description:
        "Encode text to Base64 or decode Base64 to text with full UTF-8 and URL-safe support. Free, instant and private: runs entirely in your browser.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 75,
  },
];
