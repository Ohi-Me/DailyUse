import { describe, expect, it } from "vitest";
import { categories, tools } from "@/registry";
import { detectIntent, normalizeQuery, parseSize } from "@/lib/search/intent";
import { buildSearchDocs, createSearcher } from "@/lib/search/search";

const search = createSearcher(buildSearchDocs(tools, categories));
const top = (q: string, n = 1) => search(q, n).map((r) => r.doc.slug);

/** Golden queries (plan §10.1): real phrasings → expected first result. Grows with every tool. */
const GOLDEN: [query: string, slug: string][] = [
  ["merge pdf", "merge-pdf"],
  ["combine pdfs", "merge-pdf"],
  ["split pdf", "split-pdf"],
  ["jpg to pdf", "jpg-to-pdf"],
  ["pdf to jpg", "pdf-to-jpg"],
  ["crop image", "crop-image"],
  ["word to pdf", "word-to-pdf"],
  ["unzip", "unzip-files"],
  ["stopwatch", "online-stopwatch"],
  ["pomodoro", "pomodoro-timer"],
  ["typing test", "typing-speed-test"],
  ["spin the wheel", "spin-the-wheel"],
  ["graph paper", "printable-paper"],
  ["to do list", "checklist-maker"],
  ["world clock", "world-clock"],
  ["fancy text", "fancy-text-generator"],
  ["extract emails", "email-extractor"],
  ["hindi to english letters", "hindi-to-english-transliteration"],
  ["zero width space", "invisible-character-remover"],
  ["remove duplicates csv", "remove-duplicate-rows-csv"],
  ["csv to sql", "csv-to-sql"],
  ["compare json", "json-diff"],
  ["gitignore", "gitignore-generator"],
  ["sitemap", "sitemap-generator"],
  ["excel to markdown", "markdown-table-generator"],
  ["debt snowball", "debt-payoff-calculator"],
  ["split the bill", "bill-splitter"],
  ["dog years", "dog-age-calculator"],
  ["break even", "break-even-calculator"],
  ["double a recipe", "recipe-scaler"],
  ["color scheme generator", "color-palette-generator"],
  ["css gradient", "css-gradient-generator"],
  ["box shadow", "box-shadow-generator"],
  ["colorblind simulator", "color-blindness-simulator"],
  ["tailwind color palette generator", "tints-and-shades-generator"],
  ["roas calculator", "cpm-cpc-ctr-calculator"],
  ["ab test calculator", "ab-test-significance-calculator"],
  ["startup runway", "startup-runway-calculator"],
  ["htaccess redirect", "redirect-generator"],
  ["email signature", "email-signature-generator"],
  ["keyword density", "keyword-density-checker"],
  ["heads or tails", "flip-a-coin"],
  ["secret santa", "secret-santa-generator"],
  ["league fixtures", "round-robin-generator"],
  ["graphing calculator", "graphing-calculator"],
  ["integral calculator", "integral-calculator"],
  ["what do i need on my final", "final-grade-calculator"],
  ["sig figs", "significant-figures-calculator"],
  ["srt to vtt", "subtitle-converter"],
  ["subtitle delay", "subtitle-sync-shift"],
  ["apa citation", "citation-generator"],
  ["bibtex to apa", "bibtex-to-apa"],
  ["polar graph", "polar-graph-plotter"],
  ["riemann sum", "riemann-sum-calculator"],
  ["newton raphson", "newtons-method-calculator"],
  ["remove utm", "url-tracking-remover"],
  ["what does 403 mean", "http-status-codes"],
  ["curl to python", "curl-to-fetch"],
  ["caret vs tilde", "semver-range-checker"],
  ["periodic table", "periodic-table"],
  ["electron configuration", "electron-configuration-calculator"],
  ["mp3 cutter", "trim-audio"],
  ["mp4 to gif", "video-to-gif"],
  ["video to audio", "extract-audio-from-video"],
  ["join mp3 files", "merge-audio"],
  ["white noise", "white-noise-generator"],
  ["images to gif", "gif-maker"],
  ["md5 checksum", "file-checksum"],
  ["sha256 checksum", "file-checksum"],
  ["2fa code generator", "totp-generator"],
  ["password protect file", "encrypt-file"],
  ["bulk rename", "batch-rename-files"],
  ["fix garbled text", "text-encoding-converter"],
  ["what type of file is this", "file-type-checker"],
  ["docx to pdf", "word-to-pdf"],
  ["markdown to pdf", "markdown-to-pdf"],
  ["html to pdf", "html-to-pdf"],
  ["excel to csv", "excel-to-csv"],
  ["csv to excel", "csv-to-excel"],
  ["latex to word", "latex-equation-renderer"],
  ["epub to text", "epub-to-text"],
  ["txt to pdf", "text-to-pdf"],
  ["favicon generator", "favicon-generator"],
  ["png to ico", "favicon-generator"],
  ["svg to png", "svg-to-png"],
  ["meme generator", "meme-generator"],
  ["watermark photo", "add-text-to-image"],
  ["photo collage", "photo-collage-maker"],
  ["instagram grid", "split-image-grid"],
  ["image to base64", "image-to-base64"],
  ["pdf to png", "pdf-to-jpg"],
  ["compress pdf", "compress-pdf"],
  ["reduce pdf size", "compress-pdf"],
  ["pdf to text", "pdf-to-text"],
  ["extract images from pdf", "extract-images-from-pdf"],
  ["remove blank pages", "remove-blank-pages-from-pdf"],
  ["png to pdf", "jpg-to-pdf"],
  ["rotate pdf", "rotate-pdf"],
  ["add page numbers to pdf", "add-page-numbers-to-pdf"],
  ["watermark pdf", "watermark-pdf"],
  ["delete pages from pdf", "delete-pdf-pages"],
  ["remove pdf metadata", "remove-pdf-metadata"],
  ["join pdf files", "merge-pdf"],
  ["pdf joiner", "merge-pdf"],
  ["merge", "merge-pdf"],
  ["pdf", "merge-pdf"],
  ["compress image", "compress-image"],
  ["reduce photo size", "compress-image"],
  ["photo to 50kb", "compress-image"],
  ["image under 100 kb", "compress-image"],
  ["shrink jpg", "compress-image"],
  ["compress png", "compress-image"],
  ["comprss image", "compress-image"],
  ["resize image", "resize-image"],
  ["change photo dimensions", "resize-image"],
  ["image resizer", "resize-image"],
  ["json formatter", "json-formatter"],
  ["beautify json", "json-formatter"],
  ["validate json", "json-formatter"],
  ["json formater", "json-formatter"],
  ["json minify", "json-formatter"],
  ["base64 decode", "base64-encode-decode"],
  ["base64", "base64-encode-decode"],
  ["b64", "base64-encode-decode"],
  ["word count", "word-counter"],
  ["character counter", "word-counter"],
  ["count letters", "word-counter"],
  ["reading time", "word-counter"],
  ["uppercase", "case-converter"],
  ["title case", "case-converter"],
  ["camelcase", "case-converter"],
  ["sentence case converter", "case-converter"],
  ["percentage calculator", "percentage-calculator"],
  ["marks percentage", "marks-percentage-calculator"],
  ["percentage increase", "percentage-calculator"],
  ["emi", "emi-calculator"],
  ["home loan emi", "emi-calculator"],
  ["loan calculator", "emi-calculator"],
  ["mortgage", "mortgage-calculator"],
  ["cm to inches", "length-converter"],
  ["feet to meters", "length-converter"],
  ["km 2 miles", "length-converter"],
  ["height converter", "length-converter"],
  ["qr code", "qr-code-generator"],
  ["url to qr", "qr-code-generator"],
  ["qr maker", "qr-code-generator"],
  ["strong password", "password-generator"],
  ["random password generator", "password-generator"],
  ["pasword generator", "password-generator"],
  ["gst invoice", "invoice-generator"],
  ["quotation format", "quotation-generator"],
  ["rent receipt", "receipt-generator"],
  ["delivery challan", "delivery-challan-generator"],
  ["chatgpt prompts for students", "ai-prompt-library"],
  ["remove markdown from chatgpt", "ai-text-cleaner"],
  ["token counter", "ai-token-counter"],
  ["prompt generator", "ai-prompt-builder"],
  ["study timetable", "study-planner"],
  ["spaced repetition", "spaced-repetition-revision-scheduler"],
  ["mortgage calculator", "mortgage-calculator"],
  ["compare job offers", "job-offer-comparison-calculator"],
  ["passphrase generator", "passphrase-generator"],
  ["fake data generator", "mock-data-generator"],
  ["remove html tags", "strip-html-tags"],
  ["git cheat sheet", "git-cheat-sheet"],
  ["px to vw", "px-to-vw-converter"],
  ["redact text", "text-redactor"],
  ["upsc answer writing", "upsc-answer-writing-practice"],
  ["resume builder", "resume-builder"],
  ["cv maker", "resume-builder"],
  ["cover letter", "cover-letter-generator"],
  ["period tracker", "period-tracker"],
  ["jee main marks calculator", "negative-marking-calculator"],
  ["upsc age limit", "upsc-age-limit-calculator"],
  ["xirr", "xirr-calculator"],
  ["ltcg calculator", "capital-gains-tax-calculator"],
  ["gold jewellery price", "gold-jewellery-price-calculator"],
  ["bp chart", "blood-pressure-chart"],
  ["baby vaccination schedule", "baby-vaccination-schedule"],
  ["rent vs buy", "rent-vs-buy-calculator"],
  ["10000 steps calories", "steps-to-calories-calculator"],
  ["lumpsum calculator", "lumpsum-calculator"],
  ["scientific calculator", "scientific-calculator"],
  ["jwt generator", "jwt-generator"],
  ["stamp duty", "home-buying-cost-calculator"],
  ["education loan", "education-loan-calculator"],
  ["engagement rate", "engagement-rate-calculator"],
  ["power bank", "power-bank-calculator"],
  ["tyre size", "tyre-size-calculator"],
  ["retirement date", "retirement-date-calculator"],
  ["sunset time", "sunrise-sunset-calculator"],
  ["full moon", "moon-phase-calculator"],
  ["leave application", "leave-application-generator"],
  ["resignation letter", "resignation-letter-generator"],
  ["tenses", "english-tenses-chart"],
  ["idioms", "english-idioms-with-hindi-meaning"],
  ["hindi counting", "hindi-numbers-1-to-100"],
  ["romaji to hiragana", "romaji-to-hiragana-katakana"],
  ["states and capitals", "indian-states-and-capitals"],
  ["excel formulas", "excel-formulas-list"],
  ["keyboard shortcuts", "keyboard-shortcuts"],
  ["python cheat sheet", "python-cheat-sheet"],
  ["gas cylinder", "lpg-gas-cylinder-calculator"],
  ["water tank", "water-tank-capacity-calculator"],
  ["brick calculator", "brick-calculator"],
  ["no cost emi", "no-cost-emi-calculator"],
  ["youtube earnings", "youtube-earnings-calculator"],
  ["age gap", "age-difference-calculator"],
  ["overtime", "overtime-calculator"],
  ["cctv storage", "cctv-storage-calculator"],
  ["timetable maker", "timetable-maker"],
  ["code to image", "code-to-image"],
  ["cron generator", "cron-expression-generator"],
  ["keycode", "javascript-keycode-viewer"],
  ["hindi typing", "hindi-typing"],
  ["irregular verbs", "irregular-verbs-list"],
  ["multiplication table", "multiplication-table"],
  ["trigonometry table", "trigonometry-table"],
  ["physics formulas", "physics-formulas"],
  ["linux commands", "linux-commands-cheat-sheet"],
  ["sql cheat sheet", "sql-cheat-sheet"],
  ["ascii table", "ascii-table"],
  ["ssh key generator", "rsa-key-generator"],
  ["json to go", "json-to-go-python-classes"],
  ["svg optimizer", "svg-optimizer"],
  ["iso 8601", "date-format-converter"],
  ["term insurance", "term-insurance-calculator"],
  ["protein calculator", "protein-intake-calculator"],
  ["16 8 fasting", "intermittent-fasting-calculator"],
  ["advance tax", "advance-tax-calculator"],
  ["calculator", "scientific-calculator"],
  ["photo to sketch", "photo-to-pencil-sketch"],
  ["remove white background", "remove-white-background"],
  ["duotone", "duotone-photo-effect"],
  ["ascii art", "image-to-ascii-art"],
  ["comma separated list", "list-to-comma-separated"],
  ["hindi numbers to english", "hindi-numbers-converter"],
];

describe("golden search queries", () => {
  it.each(GOLDEN)("%s → %s", (query, slug) => {
    expect(top(query)[0]).toBe(slug);
  });
});

describe("search intents", () => {
  it("passes a size target to tools that accept it", () => {
    const [first] = search("photo to 50kb");
    expect(first.params).toEqual({ target: "50kb" });
  });

  it("passes unit pairs to the length converter", () => {
    const [first] = search("cm to inches");
    expect(first.params).toEqual({ from: "cm", to: "in" });
  });

  it("returns nothing for empty or meaningless queries", () => {
    expect(search("")).toEqual([]);
    expect(search("   ")).toEqual([]);
  });

  it("does not throw on odd input", () => {
    expect(() => search("((([[[*+?")).not.toThrow();
    expect(() => search("😀 emoji")).not.toThrow();
  });
});

describe("query parsing", () => {
  it("normalises arrows, x2y and extensions", () => {
    expect(normalizeQuery("JSON → CSV")).toBe("json to csv");
    expect(normalizeQuery("json2csv")).toBe("json to csv");
    expect(normalizeQuery("convert .PDF")).toBe("convert pdf");
  });

  it("parses sizes", () => {
    expect(parseSize("under 50 kb")).toEqual({ bytes: 51200, label: "50kb" });
    expect(parseSize("1.5mb")).toEqual({ bytes: 1572864, label: "1.5mb" });
    expect(parseSize("no size")).toBeUndefined();
  });

  it("detects format pairs only for known formats", () => {
    const formats = new Set(["pdf", "jpg"]);
    expect(detectIntent("pdf to jpg", formats).formatPair).toEqual({ from: "pdf", to: "jpg" });
    expect(detectIntent("photo to friend", formats).formatPair).toBeUndefined();
  });
});
