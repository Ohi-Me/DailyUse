/** Subtitle tools (convert, shift, clean, to text, bilingual merge, text to SRT) and citations (generator,
 * BibTeX to references). Merged by ./text.ts. */
import { formatCitation, parseBibtex, parsePeople, type CiteStyle, type Markup, type SourceType } from "@/engines/text/citation";
import { cleanCueText, detectFormat, formatTime, mergeCues, parseSubs, shiftCues, textToCues, writeSubs, type Cue, type SubFormat } from "@/engines/text/subtitles";
import type { FieldDef } from "../parts/fields";
import type { TextConfig, TextResult } from "../templates/text-types";

const on = (v: string | undefined) => v === "true";
const toggle = (id: string, label: string, def = false): FieldDef => ({ id, label, kind: "toggle", default: String(def) });
const textF = (id: string, label: string, def = "", placeholder?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder });
const numF = (id: string, label: string, def: number, min: number, max: number, step = 1): FieldDef => ({ id, label, kind: "number", default: String(def), min, max, step });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});

const SAMPLE_SRT = `1
00:00:01,000 --> 00:00:03,200
<i>[waves crashing]</i>
Welcome back to the island.

2
00:00:03,600 --> 00:00:06,000
MAYA: Did you bring the map?

3
00:00:06,400 --> 00:00:09,000
♪ soft music ♪
I thought you had it!
`;
const FORMATS: [string, string][] = [["srt", "SRT (.srt)"], ["vtt", "WebVTT (.vtt)"], ["sbv", "YouTube SBV (.sbv)"], ["lrc", "Lyrics LRC (.lrc)"]];
const fmtOf = (v: string | undefined): SubFormat => (["srt", "vtt", "sbv", "lrc"].includes(v ?? "") ? (v as SubFormat) : "srt");
const NAMES: Record<SubFormat, string> = { srt: "SRT", vtt: "WebVTT", sbv: "SBV", lrc: "LRC" };

function readCues(t: string): { cues: Cue[]; from: SubFormat } | TextResult {
  if (!t.trim()) return { note: "Paste subtitles (SRT, VTT, SBV or LRC) or open a file." };
  const from = detectFormat(t);
  const cues = parseSubs(t, from);
  if (!cues.length) return { error: "No subtitle cues found. Check that each cue has a time line like 00:00:01,000 --> 00:00:03,000." };
  return { cues, from };
}
const subStats = (cues: Cue[], from: SubFormat) => [{ label: "Cues", value: cues.length }, { label: "Read as", value: NAMES[from] }, { label: "Runs until", value: formatTime(cues[cues.length - 1].end, "vtt") }];

export const TEXT_CONFIGS_7: Record<string, TextConfig> = {
  "video.subtitle-converter": {
    input: { label: "Subtitles", sample: SAMPLE_SRT, mono: true },
    fields: [select("to", "Convert to", FORMATS, "vtt")],
    outputLabel: "Converted subtitles", mono: true,
    run: (t, v) => {
      const r = readCues(t);
      if (!("cues" in r)) return r;
      const to = fmtOf(v.to);
      return { output: writeSubs(r.cues, to), stats: subStats(r.cues, r.from), extension: to, note: to === "lrc" ? "LRC keeps one line per time and drops end times." : undefined };
    },
  },
  "video.subtitle-shift": {
    input: { label: "Subtitles", sample: SAMPLE_SRT, mono: true },
    fields: [numF("offset", "Shift by (seconds, negative = earlier)", 1.5, -36000, 36000, 0.1), textF("from", "Only cues from this time on (optional)", "", "00:10:00"), select("fps", "Frame-rate fix", [["", "None"], ["23.976>25", "23.976 → 25 fps (PAL speed-up)"], ["25>23.976", "25 → 23.976 fps"], ["24>25", "24 → 25 fps"], ["25>24", "25 → 24 fps"], ["29.97>25", "29.97 → 25 fps"]]), select("out", "Save as", [["same", "Same format"], ...FORMATS])],
    outputLabel: "Shifted subtitles", mono: true,
    run: (t, v) => {
      const r = readCues(t);
      if (!("cues" in r)) return r;
      const [a, b] = (v.fps || "").split(">").map(Number);
      const fromMs = v.from?.trim() ? (() => { const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d+))?$/.exec(v.from.trim()); return m ? ((Number(m[1] ?? 0) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number((m[4] ?? "0").padEnd(3, "0").slice(0, 3)) : NaN; })() : 0;
      if (!Number.isFinite(fromMs)) return { error: "Write the start time like 00:10:00 or 1:23:45.500." };
      const out = shiftCues(r.cues, (Number(v.offset) || 0) * 1000, a || 0, b || 0, fromMs);
      const fmt = v.out === "same" || !v.out ? r.from : fmtOf(v.out);
      const clipped = out.filter((c, i) => c.start === 0 && r.cues[i].start > 0).length;
      return { output: writeSubs(out, fmt), stats: subStats(out, r.from), extension: fmt, note: clipped ? `${clipped} cue(s) would start before 0:00 and were set to 0.` : "Tip: if subtitles drift more and more out of sync over the film, it's a frame-rate mismatch; use the frame-rate fix." };
    },
  },
  "video.subtitle-cleaner": {
    input: { label: "Subtitles", sample: SAMPLE_SRT, mono: true },
    fields: [toggle("sounds", "Remove sound descriptions [like this] (and this)", true), toggle("speakers", "Remove speaker names (MAYA:)", true), toggle("music", "Remove music lines ♪", true), toggle("tags", "Remove formatting tags (<i>, {\\an8})", true), toggle("caps", "Fix ALL-CAPS lines"), toggle("renumber", "Drop cues left empty", true)],
    outputLabel: "Clean subtitles", mono: true,
    run: (t, v) => {
      const r = readCues(t);
      if (!("cues" in r)) return r;
      const o = { tags: on(v.tags), sounds: on(v.sounds), speakers: on(v.speakers), music: on(v.music), caps: on(v.caps) };
      let out = r.cues.map((c) => ({ ...c, text: cleanCueText(c.text, o) }));
      const empty = out.filter((c) => !c.text).length;
      if (on(v.renumber)) out = out.filter((c) => c.text);
      return { output: writeSubs(out, r.from), stats: [...subStats(out, r.from), { label: "Cues emptied", value: empty }], extension: r.from, note: "Removes hearing-impaired (SDH) extras so the subtitles show dialogue only." };
    },
  },
  "video.subtitle-to-text": {
    input: { label: "Subtitles", sample: SAMPLE_SRT, mono: true },
    fields: [toggle("clean", "Remove tags and sound descriptions", true), toggle("join", "Join lines into paragraphs", true), toggle("times", "Keep start times")],
    outputLabel: "Transcript",
    run: (t, v) => {
      const r = readCues(t);
      if (!("cues" in r)) return r;
      const lines = r.cues.map((c) => ({ t: c.start, text: on(v.clean) ? cleanCueText(c.text, { tags: true, sounds: true, speakers: false, music: true, caps: false }) : c.text.replace(/<[^>]+>/g, "") })).filter((l) => l.text);
      if (on(v.times)) return { output: lines.map((l) => `[${formatTime(l.t, "sbv").replace(/\.\d+$/, "")}] ${l.text.replace(/\n/g, " ")}`).join("\n"), stats: subStats(r.cues, r.from) };
      if (!on(v.join)) return { output: lines.map((l) => l.text).join("\n"), stats: subStats(r.cues, r.from) };
      // Start a new paragraph after a pause of 2 s or more.
      const paras: string[] = [];
      let cur = "", last = -Infinity;
      r.cues.forEach((c, i) => { const l = lines.find((x) => x.t === c.start); if (!l) return; if (cur && c.start - last > 2000) { paras.push(cur); cur = ""; } cur = `${cur} ${l.text.replace(/\n/g, " ")}`.trim(); last = r.cues[i].end; });
      if (cur) paras.push(cur);
      const words = paras.join(" ").split(/\s+/).filter(Boolean).length;
      return { output: paras.join("\n\n"), stats: [...subStats(r.cues, r.from), { label: "Words", value: words }] };
    },
  },
  "video.bilingual-subtitles": {
    input: { label: "Main subtitles (timing comes from these)", sample: "1\n00:00:01,000 --> 00:00:03,000\nGood morning!\n\n2\n00:00:03,500 --> 00:00:06,000\nWhere is the station?", mono: true },
    second: { label: "Second-language subtitles", sample: "1\n00:00:01,100 --> 00:00:03,000\n¡Buenos días!\n\n2\n00:00:03,400 --> 00:00:06,100\n¿Dónde está la estación?" },
    fields: [select("out", "Save as", FORMATS.slice(0, 3)), toggle("italic", "Show the second language in italics", true)],
    outputLabel: "Dual-language subtitles", mono: true,
    run: (t, v, s) => {
      const a = readCues(t);
      if (!("cues" in a)) return a;
      if (!s.trim()) return { note: "Paste the second-language subtitles too." };
      const b = parseSubs(s);
      if (!b.length) return { error: "No cues found in the second subtitles." };
      const fmt = fmtOf(v.out);
      const merged = mergeCues(a.cues, on(v.italic) && fmt !== "sbv" ? b.map((c) => ({ ...c, text: `<i>${c.text.replace(/\n/g, " ")}</i>` })) : b);
      const matched = merged.filter((c, i) => c.text !== a.cues[i].text).length;
      return { output: writeSubs(merged, fmt), extension: fmt, stats: [{ label: "Cues", value: merged.length }, { label: "Matched with a translation", value: `${matched} of ${merged.length}` }], note: "Great for language learning: each cue shows both languages, matched by time." };
    },
  },
  "video.text-to-subtitles": {
    input: { label: "Script or transcript", sample: "Welcome to the tutorial. Today we'll make a cup of masala chai from scratch. First, boil one cup of water with crushed ginger and cardamom for two minutes." },
    fields: [numF("cps", "Reading speed (characters per second)", 15, 5, 30), numF("start", "Start at (seconds)", 0, 0, 36000, 0.5), numF("max", "Max characters per cue", 84, 20, 160), select("out", "Format", FORMATS.slice(0, 3))],
    outputLabel: "Subtitles", mono: true,
    run: (t, v) => {
      if (!t.trim()) return { note: "Paste the text to turn into subtitles." };
      const fmt = fmtOf(v.out);
      const cues = textToCues(t, Number(v.cps) || 15, 120, Number(v.max) || 84, (Number(v.start) || 0) * 1000);
      return { output: writeSubs(cues, fmt), extension: fmt, stats: [{ label: "Cues", value: cues.length }, { label: "Ends at", value: formatTime(cues[cues.length - 1].end, "vtt") }], note: "Timing is estimated from reading speed; shift or stretch it to match the video afterwards. 15–17 characters per second suits most viewers." };
    },
  },
  "education.citation-generator": {
    input: null,
    fields: [
      select("type", "Source type", [["article", "Journal article"], ["book", "Book"], ["website", "Web page"], ["chapter", "Book chapter"]]),
      { id: "authors", label: "Authors (one per line, “Last, First” or “First Last”; organisations in {braces})", kind: "textarea", default: "Smith, John A.\nMaria Gonzalez", rows: 3 } as FieldDef,
      textF("title", "Title", "Sleep and memory in university students"),
      textF("container", "Journal / website / book title (for chapters)", "Journal of Learning Science"),
      textF("publisher", "Publisher", ""), textF("year", "Year", "2021"), textF("month", "Month (1–12, optional)", ""), textF("day", "Day (optional)", ""),
      textF("volume", "Volume", "12"), textF("issue", "Issue", "3"), textF("pages", "Pages", "45-67"), textF("edition", "Edition (books)", ""),
      textF("editors", "Editors (chapters; separate with ;)", ""), textF("doi", "DOI", "10.1000/jls.2021.003"), textF("url", "URL", ""), { id: "accessed", label: "Accessed on (web pages)", kind: "date", default: "" } as FieldDef,
      select("markup", "Copy as", [["plain", "Plain text"], ["html", "HTML (keeps italics)"], ["markdown", "Markdown (*italics*)"]]),
    ],
    outputLabel: "References in every style",
    run: (_t, v) => {
      const src = { type: v.type as SourceType, authors: parsePeople(v.authors ?? ""), editors: v.editors ? parsePeople(v.editors) : undefined, title: v.title ?? "", container: v.container, publisher: v.publisher, year: v.year, month: v.month, day: v.day, volume: v.volume, issue: v.issue, pages: v.pages, edition: v.edition, doi: v.doi, url: v.url, accessed: v.accessed };
      if (!src.title.trim()) return { note: "Add at least a title." };
      const styles: [CiteStyle, string][] = [["apa", "APA 7th"], ["mla", "MLA 9th"], ["chicago", "Chicago (bibliography)"], ["harvard", "Harvard"], ["ieee", "IEEE"], ["bibtex", "BibTeX"]];
      return { output: styles.map(([s, n]) => `${n}\n${formatCitation(src, s, (v.markup ?? "plain") as Markup)}`).join("\n\n"), note: "Check capitalisation against your style guide: APA wants sentence case for article and book titles, MLA and Chicago title case. Titles in italics are marked when you copy as HTML or Markdown." };
    },
  },
  "education.bibtex-to-references": {
    input: { label: "BibTeX entries", mono: true, sample: `@article{lee2020,
  author = {Lee, Min-jun and Patel, Priya},
  title = {Spaced repetition in medical school},
  journal = {Medical Education Review},
  year = {2020}, volume = {8}, number = {2}, pages = {101--115},
  doi = {10.1000/mer.2020.12}
}
@book{rao2018,
  author = {Rao, Anita},
  title = {Learning How to Learn},
  publisher = {Example Press}, year = {2018}, edition = {2}
}` },
    fields: [select("style", "Style", [["apa", "APA 7th"], ["mla", "MLA 9th"], ["chicago", "Chicago"], ["harvard", "Harvard"], ["ieee", "IEEE (numbered)"]]), select("markup", "Copy as", [["plain", "Plain text"], ["html", "HTML (keeps italics)"], ["markdown", "Markdown"]]), toggle("sort", "Sort alphabetically by author", true)],
    outputLabel: "Reference list",
    run: (t, v) => {
      const items = parseBibtex(t);
      if (!items.length) return t.trim() ? { error: "No BibTeX entries found. Each should start like @article{key, …}." } : { note: "Paste BibTeX entries (from Google Scholar, Zotero or a .bib file)." };
      const style = (v.style ?? "apa") as CiteStyle;
      const list = on(v.sort) && style !== "ieee" ? [...items].sort((a, b) => (a.authors[0]?.family ?? a.title).localeCompare(b.authors[0]?.family ?? b.title)) : items;
      const refs = list.map((s, i) => `${style === "ieee" ? `[${i + 1}] ` : ""}${formatCitation(s, style, (v.markup ?? "plain") as Markup)}`);
      return { output: refs.join(v.markup === "html" ? "<br>\n" : "\n\n"), stats: [{ label: "References", value: refs.length }] };
    },
  },
};
