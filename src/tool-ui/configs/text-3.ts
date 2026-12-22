/** Batch H text tools: fancy and upside-down text, invisible characters, Unicode normalisation, Devanagari
 * transliteration, extractors, word wrap and text splitter. Merged by ./text.ts. */
import {
  chunkText, cleanInvisible, devanagariToLatin, extract, fancyText, FANCY_STYLES, mirrorText, normalizeReport, upsideDown, wrapText,
  type ExtractKind, type NormForm,
} from "@/engines/text/unicode-tools";
import type { FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";

const on = (v: string | undefined) => v === "true";
const toggle = (id: string, label: string, def = false): FieldDef => ({ id, label, kind: "toggle", default: String(def) });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const numF = (id: string, label: string, def: number, min: number, max: number): FieldDef => ({ id, label, kind: "number", default: String(def), min, max, step: 1 });
const hex = (s: string) => [...s].map((c) => `U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`).join(" ");
const label = (s: string) => s.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

const extractor = (kind: ExtractKind, what: string, sample: string): TextConfig => ({
  input: { label: "Text to search", sample },
  fields: [toggle("unique", "Remove duplicates", true), toggle("sort", "Sort"), ...(kind === "emails" || kind === "hashtags" ? [toggle("lower", "Lowercase")] : [])],
  outputLabel: `${what} found (one per line)`,
  run: (t, v) => {
    const all = extract(t, kind);
    const list = extract(t, kind, { unique: on(v.unique), sort: on(v.sort), lower: on(v.lower) });
    return { output: list.join("\n"), stats: [{ label: "Found", value: all.length }, { label: "Unique", value: new Set(all).size }], note: list.length ? undefined : `No ${what.toLowerCase()} found.` };
  },
});

export const TEXT_CONFIGS_3: Record<string, TextConfig> = {
  "text.fancy-text": {
    input: { label: "Your text", sample: "Hello World 2026" },
    fields: [select("style", "Show", [["all", "Every style"], ...FANCY_STYLES.map((s) => [s, label(s)] as [string, string])])],
    outputLabel: "Fancy text",
    run: (t, v) => ({
      output: v.style === "all" ? FANCY_STYLES.map((s) => `${fancyText(t, s)}    (${label(s)})`).join("\n") : fancyText(t, v.style),
      note: "These are Unicode symbols, not a font, so they paste into bios and posts. Screen readers may read them oddly; avoid them for important text.",
    }),
  },
  "text.upside-down-text": {
    input: { label: "Your text", sample: "Hello, world!" },
    fields: [seg("mode", "Effect", [["flip", "Upside down"], ["mirror", "Mirror (reverse)"]])],
    outputLabel: "Result",
    run: (t, v) => ({ output: v.mode === "mirror" ? mirrorText(t) : upsideDown(t) }),
  },
  "text.invisible-characters": {
    input: { label: "Text to check", sample: "Pay​ment due today⁠.­Please reply 👩‍💻" },
    fields: [toggle("spaces", "Turn odd spaces into normal spaces", true), toggle("emoji", "Keep joiners inside emoji", true)],
    outputLabel: "Cleaned text",
    run: (t, v) => {
      const r = cleanInvisible(t, { fixSpaces: on(v.spaces), keepEmojiJoiners: on(v.emoji) });
      return {
        output: r.out,
        stats: [{ label: "Hidden characters", value: r.total }, { label: "Length before", value: [...t].length }, { label: "Length after", value: [...r.out].length }],
        table: r.counts.length ? { caption: "What was found", head: ["Character", "Count"], rows: r.counts } : undefined,
        note: r.total ? undefined : "No hidden characters found.",
      };
    },
  },
  "language.unicode-normalizer": {
    input: { label: "Text", sample: "Café ﬁle ① ｆｕｌｌ２ × Å" },
    fields: [seg("form", "Form", [["NFC", "NFC"], ["NFD", "NFD"], ["NFKC", "NFKC"], ["NFKD", "NFKD"]])],
    outputLabel: "Normalised text",
    run: (t, v) => {
      const r = normalizeReport(t, v.form as NormForm);
      return {
        output: r.out,
        stats: [{ label: "Characters before", value: r.before }, { label: "After", value: r.after }, { label: "Changed", value: r.changed.length }],
        table: r.changed.length ? { caption: "Changed characters", head: ["From", "Code", "To", "Code"], rows: r.changed.slice(0, 200).map((c) => [c.from, hex(c.from), c.to, hex(c.to)]) } : undefined,
        note: r.out === t ? "Already in this form." : "NFC is right for most storage and comparison. NFKC also folds look-alikes (ﬁ → fi, ① → 1) and is good for search.",
      };
    },
  },
  "language.devanagari-transliteration": {
    input: { label: "Hindi, Marathi, Nepali or Sanskrit text (Devanagari)", sample: "नमस्ते, आप कैसे हैं? मेरा नाम राहुल है। भारत" },
    fields: [seg("style", "Spelling", [["simple", "Easy (aa, ee, sh)"], ["iso", "Scholarly (ā, ī, ś)"]]), toggle("hindi", "Drop the silent final ‘a’ (Hindi, Marathi)", true)],
    outputLabel: "Roman letters",
    run: (t, v) => ({ output: devanagariToLatin(t, { style: v.style as "iso" | "simple", hindi: on(v.hindi) }), note: "Spelling follows the letters, so names may differ from their usual English spelling." }),
  },
  "text.email-extractor": extractor("emails", "Email addresses", "Contact sales@example.com or Priya.Sharma@mail.example.in.\nOld: support@example.com, SALES@example.com"),
  "text.url-extractor": extractor("urls", "Links", "Docs at https://example.com/docs?page=2, the blog (https://blog.example.org/post-1) and www.example.net."),
  "text.number-extractor": extractor("numbers", "Numbers", "Invoice 2026-118: 3 items at 1,250.50 each, tax 18%, total 4,428.27. Ref -12."),
  "text.phone-extractor": extractor("phones", "Phone numbers", "Call +91 98765 43210 or (020) 7946 0958. Office: +1-202-555-0143. Year 2026 is not a phone."),
  "text.hashtag-extractor": extractor("hashtags", "Hashtags", "Loving the #MondayMotivation and #DailyUse tools! #productivity #DailyUse @friend"),
  "text.word-wrap": {
    input: { label: "Text to wrap", sample: "Long lines are hard to read in emails, commit messages and plain-text files, so wrapping them at a fixed width keeps them tidy everywhere." },
    fields: [numF("width", "Line width (characters)", 72, 10, 500), toggle("break", "Split words longer than the width")],
    outputLabel: "Wrapped text",
    run: (t, v) => {
      const out = wrapText(t, Number(v.width) || 72, { breakWords: on(v.break) });
      return { output: out, stats: [{ label: "Lines", value: out.split("\n").length }, { label: "Longest line", value: Math.max(...out.split("\n").map((l) => [...l].length)) }] };
    },
  },
  "text.text-splitter": {
    input: { label: "Text to split", sample: "Paste a long article here to split it into parts that fit a message limit, a form box or a prompt. Each part ends at a space so words stay whole." },
    fields: [seg("by", "Split by", [["chars", "Characters"], ["words", "Words"], ["lines", "Lines"]]), numF("size", "Size of each part", 60, 1, 100000), toggle("number", "Number the parts")],
    outputLabel: "Parts",
    run: (t, v) => {
      const parts = chunkText(t, v.by as "chars" | "words" | "lines", Number(v.size) || 60);
      return { output: parts.map((p, i) => (on(v.number) ? `[${i + 1}/${parts.length}] ` : "") + p).join("\n\n———\n\n"), stats: [{ label: "Parts", value: parts.length }] };
    },
  },
};
