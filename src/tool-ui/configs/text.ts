import { TEXT_CONFIGS_2 } from "./text-2";
import { TEXT_CONFIGS_3 } from "./text-3";
import { TEXT_CONFIGS_4 } from "./text-4";
import { TEXT_CONFIGS_5 } from "./text-5";
import { TEXT_CONFIGS_6 } from "./text-6";
import { TEXT_CONFIGS_7 } from "./text-7";
import { TEXT_CONFIGS_8 } from "./text-8";
import { TEXT_CONFIGS_9 } from "./text-9";
import { TEXT_CONFIGS_AI } from "./ai";
import { TEXT_CONFIGS_10, TEXT_CONFIGS_N4, TEXT_CONFIGS_N6 } from "./text-10";
import { TEXT_CONFIGS_N7, TEXT_CONFIGS_N8 } from "./text-11";
import { TEXT_CONFIGS_N10 } from "./text-12";
import { TEXT_CONFIGS_N12 } from "./text-13";
import {
  decodeEntities, decodeJwt, encodeEntities, formatXml, jsonToCsv, csvToJson, jsonToTs, minifyXml, regexMatches, uuidV4, uuidV7,
} from "@/engines/dev/convert";
import { decryptText, encryptText, hashText, passwordStrength, randomInt, shuffle, type HashAlgo } from "@/engines/security/crypto";
import {
  binaryToText, caesar, cleanText, compareLists, findReplace, fromMorse, loremIpsum, numberLines, readability, removeDuplicateLines,
  removeLineBreaks, repeatText, reverseText, slugify, sortLines, splitLines, textToBinary, toMorse, wordFrequency, type SortOrder,
} from "@/engines/text/transform";
import { num, type FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";

const on = (v: string | undefined) => v === "true";
const toggle = (id: string, label: string, def = false): FieldDef => ({ id, label, kind: "toggle", default: String(def) });

const SAMPLE_LIST = "apple\nbanana\nApple\ncherry\nbanana\n\ndate\ncherry";

const WAVE_1: Record<string, TextConfig> = {
  // ------------------------------------------------------------- text
  "text.remove-duplicate-lines": {
    fields: [toggle("ignoreCase", "Ignore case"), toggle("trim", "Ignore spaces at line ends", true), toggle("keepEmpty", "Keep blank lines")],
    input: { label: "Your lines", sample: SAMPLE_LIST },
    run: (t, v) => {
      const r = removeDuplicateLines(t, { ignoreCase: on(v.ignoreCase), trim: on(v.trim), keepEmpty: on(v.keepEmpty) });
      return { output: r.text, stats: [{ label: "Duplicates removed", value: r.removed }, { label: "Lines left", value: splitLines(r.text).length }] };
    },
  },
  "text.sort-lines": {
    fields: [
      { id: "order", label: "Order", kind: "segmented", options: [{ value: "az", label: "A → Z" }, { value: "za", label: "Z → A" }, { value: "length", label: "By length" }, { value: "numeric", label: "Numeric" }, { value: "reverse", label: "Reverse" }] },
      toggle("ignoreCase", "Ignore case", true),
      toggle("removeEmpty", "Remove blank lines", true),
    ],
    input: { label: "Your lines", sample: "Mumbai\nDelhi\nbengaluru\nChennai\nKolkata\nPune" },
    run: (t, v) => ({ output: sortLines(t, { order: v.order as SortOrder, ignoreCase: on(v.ignoreCase), removeEmpty: on(v.removeEmpty) }) }),
  },
  "text.text-cleaner": {
    fields: [
      toggle("spaces", "Collapse extra spaces", true), toggle("trimLines", "Trim each line", true), toggle("invisible", "Remove invisible characters", true),
      toggle("quotes", "Straighten smart quotes and dashes"), toggle("tabs", "Turn tabs into spaces"),
      { id: "blank", label: "Blank lines", kind: "segmented", options: [{ value: "single", label: "At most one" }, { value: "none", label: "Remove all" }, { value: "keep", label: "Keep" }] },
    ],
    input: { label: "Messy text", sample: "  “Hello”   world —  this​ text   has\n\n\n\n extra   spaces.  " },
    run: (t, v) => {
      const out = cleanText(t, { spaces: on(v.spaces), trimLines: on(v.trimLines), invisible: on(v.invisible), quotes: on(v.quotes), tabs: on(v.tabs), blankLines: v.blank as "keep" | "single" | "none" });
      return { output: out, stats: [{ label: "Characters before", value: t.length }, { label: "Characters after", value: out.length }] };
    },
  },
  "text.slug-generator": {
    fields: [
      { id: "sep", label: "Separator", kind: "segmented", options: [{ value: "-", label: "Hyphen -" }, { value: "_", label: "Underscore _" }] },
      { id: "max", label: "Maximum length", kind: "number", min: 0, placeholder: "No limit" },
      toggle("lower", "Lowercase", true),
    ],
    input: { label: "Title or text", placeholder: "One title per line", sample: "10 Best Café Recipes for Monsoon!\nWhat's New in Next.js 16?" },
    run: (t, v) => ({ output: splitLines(t).map((l) => slugify(l, { separator: v.sep, lower: on(v.lower), maxLength: num(v.max) || undefined })).join("\n") }),
    mono: true,
  },
  "text.find-replace": {
    fields: [
      { id: "find", label: "Find", kind: "text", default: "colour" }, { id: "replace", label: "Replace with", kind: "text", default: "color" },
      toggle("caseSensitive", "Match case"), toggle("wholeWord", "Whole words only"), toggle("regex", "Regular expression"),
    ],
    input: { label: "Your text", sample: "The colour of the sky. Colour matters." },
    run: (t, v) => {
      const r = findReplace(t, v.find ?? "", v.replace ?? "", { regex: on(v.regex), caseSensitive: on(v.caseSensitive), wholeWord: on(v.wholeWord) });
      return { output: r.text, stats: [{ label: "Replacements", value: r.count }] };
    },
  },
  "text.word-frequency": {
    fields: [toggle("skipCommon", "Skip common words (the, and, of…)", true), { id: "min", label: "Minimum word length", kind: "number", min: 1, default: "1" }],
    input: { label: "Your text", sample: "The quick brown fox jumps over the lazy dog. The dog sleeps; the fox runs. A quick fox is a happy fox." },
    run: (t, v) => {
      const f = wordFrequency(t, { skipCommon: on(v.skipCommon), minLength: num(v.min) || 1 });
      const total = f.reduce((a, [, c]) => a + c, 0);
      return {
        stats: [{ label: "Words counted", value: total }, { label: "Different words", value: f.length }],
        table: { head: ["Word", "Count", "Share"], rows: f.slice(0, 200).map(([w, c]) => [w, c, `${((c / total) * 100).toFixed(1)}%`]) },
        note: f.length > 200 ? "Showing the top 200 words." : undefined,
      };
    },
  },
  "text.readability": {
    input: { label: "Your text (English)", sample: "Reading is easier when sentences are short. Use common words. Long sentences with many complicated, multi-syllable expressions are considerably harder for most readers to understand quickly." },
    run: (t) => {
      const r = readability(t);
      const score = r.ease >= 70 ? 4 : r.ease >= 60 ? 3 : r.ease >= 50 ? 2 : r.ease >= 30 ? 1 : 0;
      return {
        meter: { score, label: `${r.level} to read` },
        stats: [
          { label: "Flesch reading ease", value: r.ease.toFixed(1) }, { label: "Grade level", value: Math.max(0, r.grade).toFixed(1) },
          { label: "Words per sentence", value: r.wordsPerSentence.toFixed(1) }, { label: "Sentences", value: r.sentences }, { label: "Words", value: r.words }, { label: "Syllables", value: r.syllables },
        ],
        note: "Reading ease runs from 0 (very hard) to 100 (very easy); 60–70 suits most readers. Grade level is the US school grade (Flesch–Kincaid).",
      };
    },
  },
  "text.compare-lists": {
    fields: [toggle("ignoreCase", "Ignore case")],
    input: { label: "List A", sample: "Asha\nRavi\nMeera\nJohn" },
    second: { label: "List B", sample: "Ravi\nJohn\nPriya\nKaran" },
    run: (a, v, b) => {
      const r = compareLists(a, b, on(v.ignoreCase));
      const n = Math.max(r.onlyA.length, r.onlyB.length, r.both.length);
      return {
        stats: [{ label: "Only in A", value: r.onlyA.length }, { label: "Only in B", value: r.onlyB.length }, { label: "In both", value: r.both.length }],
        table: { head: ["Only in A", "Only in B", "In both"], rows: Array.from({ length: n }, (_, i) => [r.onlyA[i] ?? "", r.onlyB[i] ?? "", r.both[i] ?? ""]) },
      };
    },
  },
  "text.text-diff": {
    fields: [{ id: "mode", label: "Compare by", kind: "segmented", options: [{ value: "lines", label: "Lines" }, { value: "words", label: "Words" }] }, toggle("ignoreSpace", "Ignore spaces at line ends", true)],
    input: { label: "Original text", sample: "Milk\nBread\nEggs\nRice" },
    second: { label: "Changed text", sample: "Milk\nBrown bread\nEggs\nRice\nTea" },
    run: async (a, v, b) => {
      const { diffLines, diffTrimmedLines, diffWordsWithSpace } = await import("diff");
      const parts = v.mode === "words" ? diffWordsWithSpace(a, b) : (on(v.ignoreSpace) ? diffTrimmedLines : diffLines)(a, b);
      const diff = parts.flatMap((p) => p.value.replace(/\n$/, "").split("\n").map((text) => ({ kind: p.added ? ("add" as const) : p.removed ? ("del" as const) : ("same" as const), text })));
      const added = parts.filter((p) => p.added).reduce((s, p) => s + (p.count ?? 1), 0);
      const removed = parts.filter((p) => p.removed).reduce((s, p) => s + (p.count ?? 1), 0);
      if (v.mode === "words") {
        const out = parts.map((p) => (p.added ? `[+${p.value}+]` : p.removed ? `[-${p.value}-]` : p.value)).join("");
        return { output: out, stats: [{ label: "Words added", value: added }, { label: "Words removed", value: removed }], note: "Added words are shown as [+word+] and removed words as [-word-]." };
      }
      return { diff, stats: [{ label: "Lines added", value: added }, { label: "Lines removed", value: removed }], note: a === b ? "The two texts are identical." : undefined };
    },
  },
  "text.reverse-text": {
    fields: [{ id: "mode", label: "Reverse", kind: "segmented", options: [{ value: "chars", label: "Letters" }, { value: "words", label: "Word order" }, { value: "lines", label: "Line order" }] }],
    input: { label: "Your text", sample: "Never odd or even" },
    run: (t, v) => ({ output: reverseText(t, v.mode as "chars" | "words" | "lines") }),
  },
  "text.add-line-numbers": {
    fields: [
      { id: "start", label: "Start at", kind: "number", default: "1" },
      { id: "sep", label: "After the number", kind: "segmented", options: [{ value: ". ", label: "1. " }, { value: ") ", label: "1) " }, { value: ": ", label: "1: " }, { value: "\t", label: "Tab" }] },
      toggle("skipEmpty", "Skip blank lines", true),
    ],
    input: { label: "Your lines", sample: "Buy vegetables\nPay electricity bill\n\nCall the plumber" },
    run: (t, v) => ({ output: numberLines(t, { start: Number.isFinite(num(v.start)) ? num(v.start) : 1, separator: v.sep, skipEmpty: on(v.skipEmpty) }) }),
  },
  "text.remove-line-breaks": {
    fields: [toggle("keepParagraphs", "Keep paragraph breaks", true), { id: "joiner", label: "Join lines with", kind: "segmented", options: [{ value: " ", label: "Space" }, { value: "", label: "Nothing" }, { value: ", ", label: "Comma" }] }],
    input: { label: "Text with broken lines", sample: "This text was copied\nfrom a PDF, so every\nline ends early.\n\nA second paragraph\nstays separate." },
    run: (t, v) => ({ output: removeLineBreaks(t, { keepParagraphs: on(v.keepParagraphs), joiner: v.joiner }) }),
  },
  "text.text-to-binary": {
    fields: [{ id: "dir", label: "Direction", kind: "segmented", options: [{ value: "encode", label: "Text → binary" }, { value: "decode", label: "Binary → text" }] }],
    input: { label: "Input", sample: "Hi ₹", mono: true },
    mono: true,
    run: (t, v) => ({ output: v.dir === "decode" ? binaryToText(t) : textToBinary(t) }),
  },
  "text.morse-code": {
    fields: [{ id: "dir", label: "Direction", kind: "segmented", options: [{ value: "encode", label: "Text → Morse" }, { value: "decode", label: "Morse → text" }] }],
    input: { label: "Input", sample: "SOS help" },
    mono: true,
    run: (t, v) => ({ output: v.dir === "decode" ? fromMorse(t) : toMorse(t), note: "Letters are separated by spaces and words by “ / ”." }),
  },
  "text.caesar-cipher": {
    fields: [
      { id: "shift", label: "Shift", kind: "number", min: -25, max: 25, default: "13" },
      { id: "dir", label: "Direction", kind: "segmented", options: [{ value: "encode", label: "Encode" }, { value: "decode", label: "Decode" }] },
    ],
    input: { label: "Your text", sample: "Hello, World!" },
    run: (t, v) => {
      const k = Math.trunc(num(v.shift) || 0);
      return { output: caesar(t, v.dir === "decode" ? -k : k), note: k === 13 ? "A shift of 13 is ROT13: encoding twice gives back the original." : undefined };
    },
  },
  "text.text-repeater": {
    fields: [
      { id: "times", label: "Repeat", kind: "number", min: 1, max: 10000, default: "10", suffix: "times" },
      { id: "sep", label: "Between copies", kind: "segmented", options: [{ value: "\n", label: "New line" }, { value: " ", label: "Space" }, { value: "", label: "Nothing" }, { value: ", ", label: "Comma" }] },
    ],
    input: { label: "Text to repeat", sample: "Happy birthday! 🎂" },
    run: (t, v) => ({ output: repeatText(t, Math.min(10000, Math.trunc(num(v.times) || 0)), v.sep) }),
  },
  "text.lorem-ipsum": {
    fields: [
      { id: "count", label: "How many", kind: "number", min: 1, max: 100, default: "3" },
      { id: "unit", label: "Of", kind: "segmented", options: [{ value: "paragraphs", label: "Paragraphs" }, { value: "sentences", label: "Sentences" }, { value: "words", label: "Words" }] },
      toggle("classic", "Start with “Lorem ipsum”", true),
    ],
    input: null,
    regenerate: true,
    run: (_, v) => ({ output: loremIpsum(Math.min(100, Math.max(1, Math.trunc(num(v.count) || 1))), v.unit as "paragraphs", on(v.classic)) }),
  },

  // ------------------------------------------------------------- developer
  "developer.json-to-csv": {
    fields: [{ id: "delim", label: "Delimiter", kind: "segmented", options: [{ value: ",", label: "Comma" }, { value: ";", label: "Semicolon" }, { value: "\t", label: "Tab" }] }],
    input: { label: "JSON (an array of objects)", mono: true, sample: '[{"name":"Asha","city":"Pune","marks":{"maths":92}},{"name":"Ravi","city":"Delhi, NCR","marks":{"maths":85}}]' },
    mono: true,
    extension: "csv",
    run: (t, v) => {
      const out = jsonToCsv(t, v.delim);
      return { output: out, stats: [{ label: "Rows", value: splitLines(out).length - 1 }], note: "Nested objects become dotted columns such as marks.maths." };
    },
  },
  "developer.csv-to-json": {
    fields: [
      { id: "delim", label: "Delimiter", kind: "segmented", options: [{ value: ",", label: "Comma" }, { value: ";", label: "Semicolon" }, { value: "\t", label: "Tab" }] },
      toggle("header", "First row is the header", true), toggle("numbers", "Convert numbers and true/false", true),
    ],
    input: { label: "CSV", mono: true, sample: 'name,city,marks\nAsha,Pune,92\nRavi,"Delhi, NCR",85' },
    mono: true,
    extension: "json",
    run: (t, v) => ({ output: csvToJson(t, { delimiter: v.delim, header: on(v.header), numbers: on(v.numbers) }) }),
  },
  "developer.yaml-json": {
    fields: [{ id: "dir", label: "Direction", kind: "segmented", options: [{ value: "y2j", label: "YAML → JSON" }, { value: "j2y", label: "JSON → YAML" }] }],
    input: { label: "Input", mono: true, sample: "name: DailyUse\nversion: 1\nfeatures:\n  - private\n  - free\n" },
    mono: true,
    run: async (t, v) => {
      const YAML = await import("yaml");
      if (v.dir === "j2y") return { output: YAML.stringify(JSON.parse(t)) };
      const docs = YAML.parseAllDocuments(t);
      const err = docs.flatMap((d) => d.errors)[0];
      if (err) throw new Error(err.message.split("\n")[0]);
      const data = docs.map((d) => d.toJS());
      return { output: JSON.stringify(data.length === 1 ? data[0] : data, null, 2) };
    },
  },
  "developer.xml-formatter": {
    fields: [{ id: "mode", label: "Mode", kind: "segmented", options: [{ value: "format", label: "Format" }, { value: "minify", label: "Minify" }] }, { id: "indent", label: "Indent", kind: "segmented", options: [{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tab" }] }],
    input: { label: "XML", mono: true, sample: '<?xml version="1.0"?><note><to>Asha</to><from>Ravi</from><body lang="en">Pay the bill</body></note>' },
    mono: true,
    extension: "xml",
    run: (t, v) => {
      const doc = new DOMParser().parseFromString(t, "application/xml");
      const err = doc.querySelector("parsererror");
      if (err) throw new Error(`Invalid XML: ${err.textContent?.split("\n")[0] ?? "parse error"}`);
      return { output: v.mode === "minify" ? minifyXml(t) : formatXml(t, v.indent === "tab" ? "\t" : " ".repeat(Number(v.indent))) };
    },
  },
  "developer.url-encode": {
    fields: [
      { id: "dir", label: "Direction", kind: "segmented", options: [{ value: "encode", label: "Encode" }, { value: "decode", label: "Decode" }] },
      { id: "scope", label: "Encode as", kind: "segmented", options: [{ value: "component", label: "Query value" }, { value: "uri", label: "Whole URL" }] },
    ],
    input: { label: "Input", mono: true, sample: "https://example.com/search?q=chai & samosa&city=नई दिल्ली" },
    mono: true,
    run: (t, v) => {
      if (v.dir === "decode") {
        try {
          return { output: decodeURIComponent(t.replace(/\+/g, " ")) };
        } catch {
          throw new Error("This contains an invalid % escape sequence");
        }
      }
      return { output: v.scope === "uri" ? encodeURI(t) : encodeURIComponent(t) };
    },
  },
  "developer.jwt-decoder": {
    input: { label: "JWT", mono: true, sample: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFzaGEiLCJpYXQiOjE3OTcxMjAwMDAsImV4cCI6MTc5NzIwNjQwMH0.signature" },
    mono: true,
    extension: "json",
    outputLabel: "Header and payload",
    run: (t) => {
      const { header, payload } = decodeJwt(t);
      const time = (k: string) => (typeof payload[k] === "number" ? new Date((payload[k] as number) * 1000).toUTCString() : "—");
      const exp = typeof payload.exp === "number" ? (payload.exp as number) * 1000 : null;
      return {
        output: `// Header\n${JSON.stringify(header, null, 2)}\n\n// Payload\n${JSON.stringify(payload, null, 2)}`,
        stats: [
          { label: "Algorithm", value: String(header.alg ?? "—") }, { label: "Issued at", value: time("iat") }, { label: "Expires", value: time("exp") },
          { label: "Status", value: exp === null ? "No expiry" : exp < Date.now() ? "Expired" : "Not expired" },
        ],
        note: "Decoding does not verify the signature. Never paste production tokens into tools you don't trust; this one runs only in your browser.",
      };
    },
  },
  "developer.regex-tester": {
    fields: [{ id: "pattern", label: "Pattern", kind: "text", default: "\\b\\d{6}\\b", mono: true }, { id: "flags", label: "Flags", kind: "text", default: "gi", mono: true }],
    input: { label: "Test text", sample: "Office PIN 560001, home PIN 400 001, old code 1100011." },
    run: (t, v) => {
      if (!v.pattern) return { note: "Enter a pattern." };
      if (/[^dgimsuyv]/.test(v.flags ?? "")) throw new Error("Flags can only be d, g, i, m, s, u, v or y");
      const m = regexMatches(v.pattern, (v.flags ?? "").replace(/[g]/g, ""), t);
      const groups = Math.max(0, ...m.map((x) => x.groups.length));
      return {
        stats: [{ label: "Matches", value: m.length }],
        table: { head: ["#", "Match", "Position", ...Array.from({ length: groups }, (_, i) => `Group ${i + 1}`)], rows: m.map((x, i) => [i + 1, x.match, x.index, ...x.groups]) },
        note: m.length >= 500 ? "Showing the first 500 matches." : undefined,
      };
    },
  },
  "developer.cron-explainer": {
    input: { label: "Cron expression", mono: true, sample: "*/15 9-18 * * 1-5", placeholder: "e.g. 0 9 * * 1" },
    run: async (t) => {
      const cronstrue = (await import("cronstrue")).default;
      const exprs = splitLines(t).map((l) => l.trim()).filter(Boolean);
      return {
        table: {
          head: ["Expression", "Meaning"],
          rows: exprs.map((e) => {
            try {
              return [e, cronstrue.toString(e, { use24HourTimeFormat: true, verbose: true })];
            } catch (err) {
              return [e, `⚠ ${String(err).replace(/^Error: /, "")}`];
            }
          }),
        },
        note: "Fields: minute, hour, day of month, month, day of week (an optional seconds field may come first).",
      };
    },
  },
  "developer.sql-formatter": {
    fields: [
      { id: "dialect", label: "Dialect", kind: "select", options: [{ value: "sql", label: "Standard SQL" }, { value: "postgresql", label: "PostgreSQL" }, { value: "mysql", label: "MySQL" }, { value: "sqlite", label: "SQLite" }, { value: "tsql", label: "SQL Server" }, { value: "bigquery", label: "BigQuery" }] },
      { id: "case", label: "Keywords", kind: "segmented", options: [{ value: "upper", label: "UPPER" }, { value: "lower", label: "lower" }, { value: "preserve", label: "As typed" }] },
    ],
    input: { label: "SQL", mono: true, sample: "select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.active = 1 group by u.id, u.name order by orders desc limit 10;" },
    mono: true,
    extension: "sql",
    run: async (t, v) => {
      const { format } = await import("sql-formatter");
      return { output: format(t, { language: v.dialect as "sql", keywordCase: v.case as "upper", tabWidth: 2 }) };
    },
  },
  "developer.json-to-typescript": {
    fields: [{ id: "root", label: "Root name", kind: "text", default: "Root" }],
    input: { label: "JSON sample", mono: true, sample: '{"id":7,"name":"Asha","tags":["admin"],"address":{"city":"Pune","pin":"411001"},"orders":[{"id":1,"total":499.5},{"id":2,"total":120,"coupon":"DIWALI"}]}' },
    mono: true,
    extension: "ts",
    run: (t, v) => ({ output: jsonToTs(t, v.root || "Root"), note: "Keys missing from some array items are marked optional (?)." }),
  },
  "developer.html-entities": {
    fields: [{ id: "dir", label: "Direction", kind: "segmented", options: [{ value: "encode", label: "Encode" }, { value: "decode", label: "Decode" }] }, toggle("nonAscii", "Also encode non-ASCII (₹, é, emoji)")],
    input: { label: "Input", mono: true, sample: '<a href="/?a=1&b=2">Price: ₹500</a>' },
    mono: true,
    run: (t, v) => ({ output: v.dir === "decode" ? decodeEntities(t) : encodeEntities(t, on(v.nonAscii)) }),
  },
  "developer.uuid-generator": {
    fields: [
      { id: "version", label: "Version", kind: "segmented", options: [{ value: "4", label: "v4 (random)" }, { value: "7", label: "v7 (time-ordered)" }] },
      { id: "count", label: "How many", kind: "number", min: 1, max: 1000, default: "5" },
      toggle("upper", "Uppercase"), toggle("noDash", "Remove hyphens"),
    ],
    input: null,
    regenerate: true,
    mono: true,
    run: (_, v) => {
      const n = Math.min(1000, Math.max(1, Math.trunc(num(v.count) || 1)));
      const ids = Array.from({ length: n }, () => {
        let id = v.version === "7" ? uuidV7() : uuidV4();
        if (on(v.noDash)) id = id.replace(/-/g, "");
        return on(v.upper) ? id.toUpperCase() : id;
      });
      return { output: ids.join("\n") };
    },
  },

  // ------------------------------------------------------------- security
  "security.hash-generator": {
    fields: [{ id: "case", label: "Output", kind: "segmented", options: [{ value: "lower", label: "lowercase hex" }, { value: "upper", label: "UPPERCASE hex" }] }],
    input: { label: "Text to hash", sample: "hello world" },
    run: async (t, v) => {
      const algos: HashAlgo[] = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"];
      const hashes = await Promise.all(algos.map((a) => hashText(t, a)));
      return {
        table: { head: ["Algorithm", "Hash"], rows: algos.map((a, i) => [a, v.case === "upper" ? hashes[i].toUpperCase() : hashes[i]]) },
        note: "SHA-1 is shown for checking old checksums only; it is no longer safe for security. Text is encoded as UTF-8.",
      };
    },
  },
  "security.password-strength": {
    input: { label: "Password", placeholder: "Type a password to test", mono: true },
    run: (t) => {
      const r = passwordStrength(t);
      return {
        meter: { score: r.score, label: r.label },
        stats: [{ label: "Entropy", value: `${Math.round(r.bits)} bits` }, { label: "Time to crack (fast offline attack)", value: r.crack }, { label: "Length", value: [...t].length }],
        note: r.tips.length ? r.tips.join(" ") : "Good. Store it in a password manager and don't reuse it on other sites.",
      };
    },
  },
  "security.text-encryption": {
    fields: [
      { id: "dir", label: "Action", kind: "segmented", options: [{ value: "encrypt", label: "Encrypt" }, { value: "decrypt", label: "Decrypt" }] },
      { id: "password", label: "Password", kind: "text", placeholder: "Use a long passphrase" },
    ],
    input: { label: "Text", placeholder: "Text to encrypt, or encrypted text starting with DU1." },
    manual: "Run",
    mono: true,
    run: async (t, v) => {
      if (!t) throw new Error("Enter some text first");
      if (v.dir === "decrypt") return { output: await decryptText(t, v.password ?? "") };
      return { output: await encryptText(t, v.password ?? ""), note: "AES-256-GCM with a PBKDF2-SHA-256 key (310,000 rounds). There is no way to recover the text without the password." };
    },
  },

  // ------------------------------------------------------------- fun
  "fun.random-number": {
    fields: [
      { id: "min", label: "From", kind: "number", default: "1" }, { id: "max", label: "To", kind: "number", default: "100" },
      { id: "count", label: "How many", kind: "number", min: 1, max: 1000, default: "1" }, toggle("unique", "No repeats", true), toggle("sort", "Sort the results"),
    ],
    input: null,
    regenerate: true,
    run: (_, v) => {
      const min = Math.ceil(num(v.min)), max = Math.floor(num(v.max)), n = Math.min(1000, Math.max(1, Math.trunc(num(v.count) || 1)));
      if (!Number.isFinite(min) || !Number.isFinite(max)) throw new Error("Enter both numbers");
      if (on(v.unique) && n > max - min + 1) throw new Error(`Only ${max - min + 1} different numbers exist in that range`);
      const seen = new Set<number>();
      const out: number[] = [];
      while (out.length < n) {
        const x = randomInt(min, max);
        if (on(v.unique) && seen.has(x)) continue;
        seen.add(x);
        out.push(x);
      }
      if (on(v.sort)) out.sort((a, b) => a - b);
      return { output: out.join(n > 20 ? "\n" : ", "), stats: n === 1 ? [{ label: "Your number", value: String(out[0]) }] : undefined, note: "Uses your browser's cryptographic random generator, so every number is equally likely." };
    },
  },
  "fun.random-picker": {
    fields: [
      { id: "mode", label: "Do", kind: "segmented", options: [{ value: "pick", label: "Pick winners" }, { value: "shuffle", label: "Shuffle all" }, { value: "teams", label: "Make teams" }] },
      { id: "count", label: "Winners or teams", kind: "number", min: 1, default: "1" },
    ],
    input: { label: "Names or items, one per line", sample: "Asha\nRavi\nMeera\nJohn\nPriya\nKaran\nNeha\nArjun" },
    regenerate: true,
    run: (t, v) => {
      const items = splitLines(t).map((l) => l.trim()).filter(Boolean);
      if (!items.length) return { note: "Add some names." };
      const s = shuffle(items);
      const k = Math.max(1, Math.trunc(num(v.count) || 1));
      if (v.mode === "shuffle") return { output: s.map((x, i) => `${i + 1}. ${x}`).join("\n") };
      if (v.mode === "teams") {
        const teams = Array.from({ length: Math.min(k, items.length) }, (): string[] => []);
        s.forEach((x, i) => teams[i % teams.length].push(x));
        return { output: teams.map((tm, i) => `Team ${i + 1}: ${tm.join(", ")}`).join("\n") };
      }
      const winners = s.slice(0, Math.min(k, items.length));
      // Everyone is in the text below; cards are only drawn for the first ones.
      return { stats: winners.slice(0, 12).map((w, i) => ({ label: winners.length > 1 ? `Winner ${i + 1}` : "Winner", value: w })), output: winners.join("\n") };
    },
  },
  "fun.dice-roller": {
    fields: [
      { id: "what", label: "Roll", kind: "segmented", options: [{ value: "dice", label: "Dice" }, { value: "coin", label: "Coin" }] },
      { id: "count", label: "How many", kind: "number", min: 1, max: 100, default: "2" },
      { id: "sides", label: "Sides per die", kind: "select", options: ["6", "4", "8", "10", "12", "20", "100"].map((s) => ({ value: s, label: `d${s}` })), show: (v) => v.what !== "coin" },
    ],
    input: null,
    regenerate: true,
    run: (_, v) => {
      const n = Math.min(100, Math.max(1, Math.trunc(num(v.count) || 1)));
      if (v.what === "coin") {
        const flips = Array.from({ length: n }, () => (randomInt(0, 1) ? "Heads" : "Tails"));
        const heads = flips.filter((f) => f === "Heads").length;
        return { stats: [{ label: n === 1 ? "Result" : "Heads", value: n === 1 ? flips[0] : heads }, ...(n > 1 ? [{ label: "Tails", value: n - heads }] : [])], output: flips.join(", ") };
      }
      const sides = Number(v.sides) || 6;
      const rolls = Array.from({ length: n }, () => randomInt(1, sides));
      return { stats: [{ label: "Total", value: rolls.reduce((a, b) => a + b, 0) }, { label: "Rolls", value: rolls.join(" + ") }], output: rolls.join(", ") };
    },
  },
};


/** Every text-template config, by tool id. */
export const TEXT_CONFIGS: Record<string, TextConfig> = { ...WAVE_1, ...TEXT_CONFIGS_2, ...TEXT_CONFIGS_3, ...TEXT_CONFIGS_4, ...TEXT_CONFIGS_5, ...TEXT_CONFIGS_6, ...TEXT_CONFIGS_7, ...TEXT_CONFIGS_8, ...TEXT_CONFIGS_9, ...TEXT_CONFIGS_AI, ...TEXT_CONFIGS_10, ...TEXT_CONFIGS_N4, ...TEXT_CONFIGS_N6, ...TEXT_CONFIGS_N7, ...TEXT_CONFIGS_N8, ...TEXT_CONFIGS_N10, ...TEXT_CONFIGS_N12 };
