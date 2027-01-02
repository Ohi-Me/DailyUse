/** Wave 2 text-template tools: words and alphabets, ciphers, SEO and social helpers, developer encoders. Merged by ./text.ts. */
import {
  base32Decode, base32Encode, beautifyCss, escapeJs, fromHex, jsonLd, metaTags, minifyCss, openGraphTags, parseChmod, parseFaq,
  parseUserAgent, robotsTxt, subnet, toHex, unescapeJs, utmUrl,
} from "@/engines/dev/web";
import {
  atbash, cyrillicToLatin, fromA1z26, fromNato, fromRoman, inspectChars, numberToWords, smsInfo, splitThread, toA1z26, toBraille,
  toHashtags, toNato, toRoman, vigenere, xLength, youtubeChapters,
} from "@/engines/text/extra";
import { num, type FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";

const on = (v: string | undefined) => v === "true";
const toggle = (id: string, label: string, def = false): FieldDef => ({ id, label, kind: "toggle", default: String(def) });
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const textF = (id: string, label: string, def = "", placeholder?: string, width: "half" | "full" = "half"): FieldDef => ({ id, label, kind: "text", default: def, placeholder, width });
const area = (id: string, label: string, def = "", rows = 4): FieldDef => ({ id, label, kind: "textarea", default: def, rows, width: "full" });
const lines = (t: string) => t.split("\n");
const utf8 = new TextEncoder();
const decodeUtf8 = (b: Uint8Array) => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(b);
  } catch {
    return null;
  }
};
const dirField = (enc = "Encode", dec = "Decode") => seg("dir", "Direction", [["encode", enc], ["decode", dec]]);
const lengthNote = (label: string, n: number, ideal: number) => ({ label, value: `${n} characters${n > ideal ? ` (over ${ideal}; may be cut off)` : ""}` });

const SAMPLE_CSS = `/* Card */
.card {
  color : #333;
  padding: 16px 24px;
  background: url("img/bg.png") no-repeat;
}

.card a:hover , .card a:focus { text-decoration: underline; }
@media (max-width: 600px) { .card { padding: 8px; } }`;

const SAMPLE_UA = "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

const SOCIAL: [name: string, limit: number, measure: "x" | "chars"][] = [
  ["X (Twitter) post", 280, "x"], ["Threads post", 500, "chars"], ["Bluesky post", 300, "chars"], ["Instagram caption", 2200, "chars"],
  ["Instagram bio", 150, "chars"], ["LinkedIn post", 3000, "chars"], ["LinkedIn headline", 220, "chars"], ["Facebook post", 63206, "chars"],
  ["YouTube title", 100, "chars"], ["YouTube description", 5000, "chars"], ["Google title (about)", 60, "chars"], ["Meta description (about)", 160, "chars"],
];

export const TEXT_CONFIGS_2: Record<string, TextConfig> = {
  // ------------------------------------------------------------- words, numerals, alphabets
  "language.number-to-words": {
    fields: [seg("system", "Number system", [["indian", "Indian (lakh, crore)"], ["international", "International (million)"]]), seg("currency", "Write as", [["none", "Plain number"], ["inr", "Rupees"], ["usd", "Dollars"]])],
    input: { label: "Numbers, one per line", sample: "125050.75\n10000000\n42" },
    run: (t, v) => {
      const out: string[] = [];
      for (const line of lines(t)) {
        if (!line.trim()) continue;
        const w = numberToWords(line, v.system as "indian", v.currency as "none");
        if (!w) return { error: `Can't read “${line.trim()}”: use digits, up to 15 before the decimal point` };
        out.push(w);
      }
      return { output: out.join("\n") };
    },
  },
  "text.roman-numerals": {
    input: { label: "Numbers or Roman numerals, one per line", sample: "2026\nMCMXLVII\n14" },
    mono: true,
    run: (t) => {
      const rows: string[][] = [];
      for (const raw of lines(t)) {
        const s = raw.trim();
        if (!s) continue;
        if (/^\d+$/.test(s)) {
          const r = toRoman(+s);
          if (!r) return { error: `${s}: Roman numerals cover 1 to 3,999` };
          rows.push([s, r]);
        } else {
          const n = fromRoman(s);
          if (n === null) return { error: `${s} isn't a valid Roman numeral (it must use the standard form, like XIV, not XIIII)` };
          rows.push([s.toUpperCase(), String(n)]);
        }
      }
      return { output: rows.map((r) => r[1]).join("\n"), table: { head: ["Input", "Result"], rows } };
    },
  },
  "language.nato-alphabet": {
    fields: [dirField("Text → NATO", "NATO → text")],
    input: { label: "Text", sample: "Booking DU7K2" },
    run: (t, v) => ({ output: v.dir === "decode" ? fromNato(t) : toNato(t), note: v.dir === "decode" ? undefined : "A slash marks a space between words." }),
  },
  "language.braille": {
    input: { label: "English text", sample: "Hello World 2026!" },
    outputLabel: "Braille (Unicode)",
    run: (t) => ({ output: toBraille(t), note: "Uncontracted (Grade 1) English Braille with capital and number signs. Printed for reading, not embossing: check with a Braille reader for official use." }),
  },
  "language.russian-transliteration": {
    input: { label: "Russian (Cyrillic) text", sample: "Привет, Москва! Щука и Юлия" },
    run: (t) => ({ output: cyrillicToLatin(t), note: "Uses the ICAO 9303 table that Russian passports use since 2013 (for example Ж → zh, Щ → shch, Ю → iu)." }),
  },

  // ------------------------------------------------------------- ciphers
  "text.vigenere-cipher": {
    fields: [textF("key", "Key word", "LEMON"), dirField()],
    input: { label: "Message", sample: "Attack at dawn" },
    run: (t, v) => {
      const out = vigenere(t, v.key ?? "", v.dir === "decode");
      return out === null ? { error: "The key needs at least one letter" } : { output: out, note: "Only letters change; spaces, digits and punctuation pass through and don't use up the key." };
    },
  },
  "text.atbash-a1z26": {
    fields: [seg("cipher", "Cipher", [["atbash", "Atbash (A↔Z)"], ["a1z26", "A1Z26 (A=1)"]]), dirField()],
    input: { label: "Text", sample: "Hello world" },
    run: (t, v) => {
      if (v.cipher === "atbash") return { output: atbash(t), note: "Atbash is its own reverse: run it again to decode." };
      return { output: v.dir === "decode" ? fromA1z26(t) : toA1z26(t), note: "Letters are joined by “-” and words separated by spaces." };
    },
  },

  // ------------------------------------------------------------- inspect
  "developer.unicode-inspector": {
    input: { label: "Text to inspect", sample: "Café ₹ 😀 नमस्ते\u200b!" },
    run: (t) => {
      const chars = inspectChars(t);
      const invisible = chars.filter((c) => /Invisible|Control/.test(c.kind)).length;
      return {
        stats: [
          { label: "Characters (code points)", value: Array.from(t).length },
          { label: "UTF-16 units (JS length)", value: t.length },
          { label: "UTF-8 bytes", value: utf8.encode(t).length },
          { label: "Invisible characters", value: invisible },
        ],
        table: { caption: chars.length >= 500 ? "First 500 characters" : undefined, head: ["Char", "Code point", "Type", "UTF-8", "UTF-16", "HTML"], rows: chars.map((c) => [c.char, c.code, c.kind, c.utf8, c.utf16, c.html]) },
      };
    },
  },

  // ------------------------------------------------------------- SEO
  "web-seo.meta-tags": {
    fields: [
      textF("title", "Page title", "Free Online PDF Tools – Merge, Split, Compress", undefined, "full"),
      area("desc", "Description", "Merge, split and compress PDFs in your browser. Free, private and no sign-up: files never leave your device.", 3),
      textF("url", "Canonical URL", "https://example.com/pdf-tools"), textF("author", "Author", ""),
      { id: "theme", label: "Theme colour", kind: "color", default: "#4f46e5" }, toggle("noindex", "Hide from search engines (noindex)"),
    ],
    input: null,
    outputLabel: "HTML for your <head>",
    extension: "html",
    mono: true,
    run: (_t, v) => {
      if (!v.title?.trim()) return { error: "Add a page title" };
      return {
        output: metaTags({ title: v.title.trim(), description: (v.desc ?? "").trim(), url: v.url?.trim(), author: v.author?.trim(), themeColor: v.theme, noindex: on(v.noindex) }),
        stats: [lengthNote("Title", v.title.trim().length, 60), lengthNote("Description", (v.desc ?? "").trim().length, 160)],
      };
    },
  },
  "web-seo.open-graph": {
    fields: [
      textF("title", "Title", "Monsoon Recipes You'll Love", undefined, "full"), area("desc", "Description", "Ten quick, comforting dishes for rainy evenings.", 2),
      textF("url", "Page URL", "https://example.com/monsoon-recipes"), textF("image", "Image URL (1200 × 630)", "https://example.com/og/monsoon.jpg"),
      textF("site", "Site name", "Example Kitchen"), select("type", "Type", [["website", "Website"], ["article", "Article"], ["product", "Product"], ["profile", "Profile"]], "article"),
      select("card", "X card", [["summary_large_image", "Large image"], ["summary", "Small image"]]),
    ],
    input: null,
    outputLabel: "HTML for your <head>",
    extension: "html",
    mono: true,
    run: (_t, v) => {
      if (!v.title?.trim()) return { error: "Add a title" };
      return {
        output: openGraphTags({ title: v.title.trim(), description: (v.desc ?? "").trim(), url: v.url?.trim(), image: v.image?.trim(), siteName: v.site?.trim(), type: v.type, card: v.card }),
        note: "Facebook, WhatsApp, LinkedIn and X read these when someone shares your link. Use an absolute image URL, ideally 1200 × 630 px.",
      };
    },
  },
  "web-seo.robots-txt": {
    fields: [
      seg("mode", "Search engines", [["allow", "Allow crawling"], ["block", "Block the whole site"]]),
      { ...area("disallow", "Paths to keep out (one per line)", "/admin/\n/cart/\n/search", 4), show: (v) => v.mode !== "block" },
      textF("sitemap", "Sitemap URL", "https://example.com/sitemap.xml", undefined, "full"),
      toggle("ai", "Block AI training crawlers (GPTBot, ClaudeBot, CCBot…)"),
      { id: "delay", label: "Crawl-delay (seconds, optional)", kind: "number", min: 0, placeholder: "None" },
    ],
    input: null,
    outputLabel: "robots.txt",
    extension: "txt",
    mono: true,
    run: (_t, v) => ({
      output: robotsTxt({ mode: v.mode as "allow", disallow: lines(v.disallow ?? "").map((l) => l.trim()).filter(Boolean), sitemap: v.sitemap?.trim() || undefined, blockAi: on(v.ai), crawlDelay: num(v.delay) || undefined }),
      note: "Upload it to the root of your site (example.com/robots.txt). It asks well-behaved bots to stay out; it doesn't password-protect anything. Google ignores Crawl-delay.",
    }),
  },
  "web-seo.utm-builder": {
    fields: [
      textF("url", "Website URL", "https://example.com/sale", undefined, "full"),
      textF("source", "Source (utm_source)", "instagram", "google, newsletter"), textF("medium", "Medium (utm_medium)", "social", "cpc, email"),
      textF("campaign", "Campaign (utm_campaign)", "diwali_sale"), textF("term", "Term (optional)", ""), textF("content", "Content (optional)", "story_link"),
    ],
    input: null,
    outputLabel: "Tracking link",
    mono: true,
    run: (_t, v) => {
      if (!v.url?.trim()) return { error: "Add the page URL" };
      try {
        const out = utmUrl(v.url.trim(), { source: v.source, medium: v.medium, campaign: v.campaign, term: v.term, content: v.content });
        const warn = /[A-Z\s]/.test(`${v.source}${v.medium}${v.campaign}`) ? "Tip: keep UTM values lowercase with no spaces, so reports don't split “Instagram” and “instagram”." : undefined;
        return { output: out, note: warn };
      } catch {
        return { error: "That isn't a full URL. Include https://" };
      }
    },
  },
  "web-seo.json-ld": {
    fields: [
      select("type", "Schema type", [["faq", "FAQ page"], ["article", "Article / blog post"], ["product", "Product"], ["org", "Organisation"]]),
      { ...area("faq", "Questions and answers", "Q: Is it free?\nA: Yes, every tool is free.\nQ: Are my files uploaded?\nA: No. Everything runs in your browser.", 6), show: (v) => v.type === "faq" },
      { ...textF("headline", "Headline", "How to Compress a PDF Without Losing Quality", undefined, "full"), show: (v) => v.type === "article" },
      { ...textF("author", "Author", "Asha Rao"), show: (v) => v.type === "article" },
      { ...textF("date", "Published (YYYY-MM-DD)", "2026-12-13"), show: (v) => v.type === "article" },
      { ...textF("name", "Name", "Steel Water Bottle 1L"), show: (v) => v.type === "product" || v.type === "org" },
      { ...textF("brand", "Brand", "Example"), show: (v) => v.type === "product" },
      { ...textF("price", "Price", "499"), show: (v) => v.type === "product" },
      { ...select("currency", "Currency", [["INR", "INR"], ["USD", "USD"], ["EUR", "EUR"], ["GBP", "GBP"]]), show: (v) => v.type === "product" },
      { ...textF("rating", "Average rating (optional)", "4.5"), show: (v) => v.type === "product" },
      { ...textF("reviews", "Number of reviews", "128"), show: (v) => v.type === "product" },
      { ...textF("site", "Website", "https://example.com"), show: (v) => v.type === "org" },
      { ...textF("logo", "Logo URL", "https://example.com/logo.png"), show: (v) => v.type === "org" },
      { ...textF("image", "Image URL", "https://example.com/cover.jpg", undefined, "full"), show: (v) => v.type === "article" || v.type === "product" },
    ],
    input: null,
    outputLabel: "Paste into your page",
    extension: "html",
    mono: true,
    run: (_t, v) => {
      if (v.type === "faq") {
        const items = parseFaq(v.faq ?? "");
        if (!items.length) return { error: "Write each question as “Q: …” and its answer on the next line as “A: …”" };
        return { output: jsonLd({ "@type": "FAQPage", mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) }), stats: [{ label: "Questions", value: items.length }] };
      }
      if (v.type === "article") {
        return { output: jsonLd({ "@type": "Article", headline: v.headline, author: { "@type": "Person", name: v.author }, datePublished: v.date, ...(v.image ? { image: [v.image] } : {}) }) };
      }
      if (v.type === "product") {
        const price = num(v.price);
        if (!Number.isFinite(price)) return { error: "Enter the price as a number" };
        const rating = num(v.rating);
        return {
          output: jsonLd({
            "@type": "Product", name: v.name, ...(v.image ? { image: [v.image] } : {}), brand: { "@type": "Brand", name: v.brand },
            offers: { "@type": "Offer", price: price.toFixed(2), priceCurrency: v.currency, availability: "https://schema.org/InStock" },
            ...(Number.isFinite(rating) && num(v.reviews) > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating, reviewCount: num(v.reviews) } } : {}),
          }),
        };
      }
      return { output: jsonLd({ "@type": "Organization", name: v.name, url: v.site, logo: v.logo }) };
    },
  },

  // ------------------------------------------------------------- social
  "text.social-counter": {
    input: { label: "Your post", sample: "Monsoon sale is live! 🌧️ Up to 40% off on raincoats and umbrellas. Shop now: https://example.com/monsoon-sale #MonsoonSale" },
    run: (t) => {
      const chars = Array.from(t).length;
      const sms = smsInfo(t);
      const rows = SOCIAL.map(([name, limit, measure]) => {
        const used = measure === "x" ? xLength(t) : chars;
        return [name, limit.toLocaleString("en-IN"), used.toLocaleString("en-IN"), used <= limit ? `${(limit - used).toLocaleString("en-IN")} left` : `${(used - limit).toLocaleString("en-IN")} over`];
      });
      return {
        stats: [{ label: "Characters", value: chars }, { label: "X weighted length", value: xLength(t) }, { label: "Words", value: t.trim() ? t.trim().split(/\s+/).length : 0 }, { label: "SMS", value: `${sms.parts} part${sms.parts === 1 ? "" : "s"} (${sms.encoding})` }],
        table: { head: ["Where", "Limit", "Used", "Status"], rows },
        note: "X counts links as 23 characters and emoji or CJK characters as 2. Other platforms count characters as you see them.",
      };
    },
  },
  "text.hashtag-formatter": {
    fields: [seg("style", "Style", [["camel", "#CamelCase"], ["lower", "#lowercase"]])],
    input: { label: "Words or phrases (separate with commas or new lines)", sample: "digital marketing, small business\ntravel india, monsoon diaries, travel India" },
    run: (t, v) => {
      const tags = toHashtags(t, v.style as "camel");
      return { output: tags.join(" "), stats: [{ label: "Hashtags", value: tags.length }], note: tags.length > 30 ? "Instagram allows at most 30 hashtags per post." : "#CamelCase is easier to read and to hear with a screen reader." };
    },
  },
  "text.youtube-chapters": {
    input: { label: "Timestamps and titles, one per line", sample: "Intro 0:00\n2:15 Setting up\n5:40 - First edit\n12:05 Exporting\n1:02:30 Q&A" },
    run: (t) => {
      const r = youtubeChapters(t);
      if (r.bad.length) return { error: `Can't find a time in: ${r.bad[0]} (use 1:23 or 1:02:03)` };
      return { output: r.output, stats: [{ label: "Chapters", value: r.chapters.length }], note: r.problems.length ? r.problems.join(" ") : "Ready: paste into your video description." };
    },
  },
  "text.thread-splitter": {
    fields: [{ id: "limit", label: "Characters per post", kind: "number", default: "280", min: 40 }, toggle("numbers", "Add 1/n numbering", true)],
    input: { label: "Long text", sample: "Saving money in your 20s is less about cutting coffee and more about automating the boring parts. Set up a SIP the day after payday, so the money moves before you can spend it. Keep an emergency fund of six months of expenses in a liquid fund. Pay off credit cards in full every month: the interest is brutal. Review subscriptions twice a year and cancel what you don't use. Small habits, repeated for years, beat clever tricks." },
    run: (t, v) => {
      const limit = Math.max(40, Math.round(num(v.limit) || 280));
      const posts = splitThread(t, limit, on(v.numbers));
      return { output: posts.join("\n\n"), stats: [{ label: "Posts", value: posts.length }], table: { head: ["#", "Characters", "Post"], rows: posts.map((p, i) => [i + 1, Array.from(p).length, p]) } };
    },
  },

  // ------------------------------------------------------------- developer
  "developer.css-minifier": {
    fields: [seg("mode", "Action", [["minify", "Minify"], ["beautify", "Beautify"]]), toggle("license", "Keep /*! licence */ comments", true)],
    input: { label: "CSS", sample: SAMPLE_CSS, mono: true },
    extension: "css",
    mono: true,
    run: (t, v) => {
      const out = v.mode === "beautify" ? beautifyCss(t) : minifyCss(t, on(v.license));
      const before = utf8.encode(t).length;
      const after = utf8.encode(out).length;
      return { output: out, stats: [{ label: "Before", value: `${before.toLocaleString("en-IN")} bytes` }, { label: "After", value: `${after.toLocaleString("en-IN")} bytes` }, { label: "Change", value: before ? `${(((after - before) / before) * 100).toFixed(1)}%` : "—" }] };
    },
  },
  "developer.js-escape": {
    fields: [dirField("Escape", "Unescape"), seg("quote", "Quotes", [['"', 'Double "'], ["'", "Single '"], ["`", "Backtick `"]])],
    input: { label: "Text", sample: 'He said "hi"\nPath: C:\\Users\\asha\tdone', mono: true },
    mono: true,
    run: (t, v) => ({ output: v.dir === "decode" ? unescapeJs(t) : escapeJs(t, v.quote as '"') }),
  },
  "developer.chmod": {
    input: { label: "Permissions (755, 0644, 4755 or rwxr-xr-x)", sample: "755", mono: true },
    run: (t) => {
      const p = parseChmod(t);
      if (!p) return { error: "Use three or four octal digits (like 755) or nine letters (like rwxr-xr-x)" };
      const who = ["Owner", "Group", "Others"];
      return {
        stats: [{ label: "Octal", value: p.octal }, { label: "Symbolic", value: p.symbolic }, { label: "Command", value: `chmod ${p.octal} file` }],
        table: { head: ["Who", "Read", "Write", "Execute"], rows: p.bits.map((b, i) => [who[i], b & 4 ? "✓" : "—", b & 2 ? "✓" : "—", b & 1 ? "✓" : "—"]) },
        note: p.special ? `Special bits: ${[p.special & 4 && "setuid", p.special & 2 && "setgid", p.special & 1 && "sticky"].filter(Boolean).join(", ")}.` : "Common: 644 for files, 755 for folders and scripts, 600 for private keys.",
      };
    },
  },
  "developer.subnet": {
    input: { label: "IPv4 address with prefix or mask", sample: "192.168.1.10/24", mono: true },
    run: (t) => {
      const s = subnet(t);
      if (!s) return { error: "Write it as 192.168.1.10/24 or 192.168.1.10 255.255.255.0" };
      return {
        stats: [{ label: "Network", value: `${s.network}/${s.prefix}` }, { label: "Usable hosts", value: s.usable.toLocaleString("en-IN") }],
        table: {
          head: ["Field", "Value"],
          rows: [["Address", s.ip], ["Subnet mask", s.mask], ["Wildcard mask", s.wildcard], ["Network address", s.network], ["Broadcast address", s.broadcast],
            ["First usable host", s.first], ["Last usable host", s.last], ["Total addresses", s.total.toLocaleString("en-IN")], ["Class", s.cls], ["Scope", s.scope], ["Mask in binary", s.binaryMask]],
        },
      };
    },
  },
  "developer.user-agent": {
    input: { label: "User-agent string", sample: SAMPLE_UA, mono: true },
    run: (t) => {
      if (!t.trim()) return {};
      const u = parseUserAgent(t);
      return {
        stats: [{ label: "Browser", value: `${u.browser}${u.version ? ` ${u.version}` : ""}` }, { label: "Operating system", value: u.os }, { label: "Device", value: u.device }, { label: "Engine", value: u.engine }],
        note: "User agents can be faked and newer browsers reduce the detail they send, so treat this as a hint, not proof.",
      };
    },
  },
  "developer.base32": {
    fields: [dirField(), toggle("pad", "Add = padding", true)],
    input: { label: "Input", sample: "Hello, DailyUse!", mono: true },
    mono: true,
    run: (t, v) => {
      if (v.dir !== "decode") return { output: base32Encode(utf8.encode(t), on(v.pad)) };
      const bytes = base32Decode(t);
      if (!bytes) return { error: "Base32 uses only A–Z and 2–7 (with optional = padding)" };
      const text = decodeUtf8(bytes);
      return text === null ? { output: toHex(bytes), note: "The bytes aren't UTF-8 text, so they are shown as hex." } : { output: text };
    },
  },
  "developer.hex": {
    fields: [dirField("Text → hex", "Hex → text"), seg("sep", "Separator", [[" ", "Space"], ["", "None"], [":", "Colon"]])],
    input: { label: "Input", sample: "नमस्ते DailyUse", mono: true },
    mono: true,
    run: (t, v) => {
      if (v.dir !== "decode") return { output: toHex(utf8.encode(t), v.sep ?? " "), stats: [{ label: "Bytes", value: utf8.encode(t).length }] };
      const bytes = fromHex(t);
      if (!bytes) return { error: "Hex needs pairs of 0–9 and a–f (spaces, colons and 0x are ignored)" };
      const text = decodeUtf8(bytes);
      return text === null ? { error: "These bytes aren't valid UTF-8 text" } : { output: text, stats: [{ label: "Bytes", value: bytes.length }] };
    },
  },
};
