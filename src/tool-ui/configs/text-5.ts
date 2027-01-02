/** Web and SEO text tools: SERP preview, keyword density, hreflang tags, redirect rules, email signature. Merged by ./text.ts. */
import type { FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";

const on = (v: string | undefined) => v === "true";
const textF = (id: string, label: string, def = "", placeholder?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder });
const numF = (id: string, label: string, def: number, min: number, max: number): FieldDef => ({ id, label, kind: "number", default: String(def), min, max, step: 1 });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const toggle = (id: string, label: string, def = false): FieldDef => ({ id, label, kind: "toggle", default: String(def) });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Approximate rendered width in px of Arial-like text at a given size (Google titles ~20px, descriptions ~14px). */
export function textWidth(s: string, px: number): number {
  const narrow = /[ilIjtf.,;:'!|]/, wide = /[mwMW@%]/, caps = /[A-Z]/;
  let w = 0;
  for (const ch of s) w += narrow.test(ch) ? 0.28 : wide.test(ch) ? 0.83 : caps.test(ch) ? 0.67 : ch === " " ? 0.28 : /[^\x00-\x7f]/.test(ch) ? 0.9 : 0.53;
  return w * px;
}

const STOP = new Set("a an and are as at be but by for from has have i in is it its of on or that the this to was were will with you your we our not can do does if into than then there these they them so such about over more most no yes".split(" "));
export function keywordDensity(text: string, n: number, skipStop: boolean) {
  const words = text.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? [];
  const counts = new Map<string, number>();
  for (let i = 0; i + n <= words.length; i++) {
    const gram = words.slice(i, i + n);
    if (skipStop && (STOP.has(gram[0]) || STOP.has(gram[n - 1]))) continue;
    const k = gram.join(" ");
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return { total: words.length, rows: [...counts.entries()].filter(([, c]) => n === 1 || c > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) };
}

export function redirectRules(lines: string, server: "apache" | "nginx" | "netlify" | "vercel", code: "301" | "302") {
  const pairs = lines.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => l.split(/\s+(?:->|=>|→)?\s*/).filter(Boolean)).filter((p) => p.length >= 2) as [string, string][];
  const path = (u: string) => { try { return new URL(u).pathname + new URL(u).search; } catch { return u.startsWith("/") ? u : `/${u}`; } };
  const re = (p: string) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (server === "apache") return { out: `RewriteEngine On\n${pairs.map(([f, t]) => `RewriteRule ^${re(path(f).replace(/^\//, ""))}$ ${t} [R=${code},L]`).join("\n")}`, n: pairs.length };
  if (server === "nginx") return { out: pairs.map(([f, t]) => `location = ${path(f)} {\n    return ${code} ${t};\n}`).join("\n"), n: pairs.length };
  if (server === "netlify") return { out: pairs.map(([f, t]) => `${path(f)}  ${t}  ${code}`).join("\n"), n: pairs.length };
  return { out: JSON.stringify({ redirects: pairs.map(([f, t]) => ({ source: path(f), destination: t, permanent: code === "301" })) }, null, 2), n: pairs.length };
}

export const TEXT_CONFIGS_5: Record<string, TextConfig> = {
  "web-seo.serp-preview": {
    input: { label: "Page title", sample: "Free Online Tools That Run in Your Browser – No Sign-up | DailyUse" },
    second: { label: "Meta description", sample: "500+ free tools for PDFs, images, text, money and more. Everything runs on your device, so your files are never uploaded. Fast, private and free." },
    fields: [textF("url", "Page address", "https://example.com/tools/free-pdf-tools")],
    run: (t, v, s) => {
      const tw = textWidth(t, 20), dw = textWidth(s, 14);
      const cut = (str: string, px: number, max: number) => { let out = ""; for (const ch of str) { if (textWidth(out + ch, px) > max) return `${out.trimEnd()} …`; out += ch; } return out; };
      let host = v.url || "";
      try { const u = new URL(v.url); host = `${u.hostname} › ${u.pathname.split("/").filter(Boolean).join(" › ")}`; } catch { /* leave as typed */ }
      return {
        output: `${host}\n${cut(t, 20, 600)}\n${cut(s, 14, 920)}`,
        stats: [{ label: "Title", value: `${[...t].length} chars · ~${Math.round(tw)} px` }, { label: "Description", value: `${[...s].length} chars · ~${Math.round(dw)} px` }],
        table: { head: ["Check", "Result"], rows: [
          ["Title width (Google shows about 600 px)", tw > 600 ? "Too long: it will be cut off" : tw < 200 ? "Short: room for a keyword" : "Good"],
          ["Description width (about 920 px on desktop)", dw > 920 ? "Will be cut off" : dw < 400 ? "Short: add detail" : "Good"],
          ["Title has your brand", /[|–-]\s*\S+$/.test(t) ? "Yes" : "Consider adding it at the end"],
        ] },
        note: "Widths are estimated; Google may also rewrite titles and descriptions.",
      };
    },
  },
  "web-seo.keyword-density": {
    input: { label: "Page text", sample: "Free online tools are handy. Our free PDF tools run in your browser, so free online tools never upload your files. Try the free PDF merger and the free image compressor." },
    fields: [select("n", "Look at", [["1", "Single words"], ["2", "Two-word phrases"], ["3", "Three-word phrases"]]), toggle("stop", "Skip common words (the, and, of…)", true), textF("focus", "Focus keyword (optional)", "free online tools")],
    run: (t, v) => {
      const n = Number(v.n) || 1;
      const r = keywordDensity(t, n, on(v.stop));
      if (!r.total) return { note: "Paste some text." };
      const focus = (v.focus ?? "").trim().toLowerCase();
      const fc = focus ? (t.toLowerCase().match(new RegExp(`(?<![\\p{L}\\p{N}])${focus.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "gu")) ?? []).length : 0;
      const fWords = focus ? focus.split(/\s+/).length : 0;
      return {
        stats: [{ label: "Words", value: r.total }, ...(focus ? [{ label: `“${focus}”`, value: `${fc}× · ${((fc * fWords) / r.total * 100).toFixed(1)}%` }] : [])],
        table: { caption: "Most used", head: ["Phrase", "Count", "Density"], rows: r.rows.slice(0, 40).map(([k, c]) => [k, c, `${(((c * n) / r.total) * 100).toFixed(1)}%`]) },
        note: "Write for readers first; repeating a keyword far above 2–3% can read as spam.",
      };
    },
  },
  "web-seo.hreflang-generator": {
    input: { label: "Language versions: language code and URL, one per line", sample: "en https://example.com/\nen-GB https://example.com/uk/\nhi https://example.com/hi/\nfr https://example.com/fr/" },
    fields: [textF("xdefault", "x-default URL (fallback, optional)", "https://example.com/"), select("format", "Output", [["html", "HTML <link> tags"], ["sitemap", "Sitemap xhtml:link entries"]])],
    outputLabel: "hreflang tags", mono: true,
    run: (t, v) => {
      const rows = t.split(/\r?\n/).map((l) => l.trim().split(/[\s,]+/)).filter((p) => p.length >= 2);
      const bad = rows.filter(([c]) => !/^([a-z]{2,3})(-[A-Za-z]{2}|-[A-Za-z]{4}(-[A-Za-z]{2})?)?$/.test(c)).map(([c]) => c);
      const all = [...rows.map(([c, u]) => [c, u]), ...(v.xdefault ? [["x-default", v.xdefault]] : [])];
      const out = v.format === "sitemap" ? all.map(([c, u]) => `<xhtml:link rel="alternate" hreflang="${esc(c)}" href="${esc(u)}" />`).join("\n") : all.map(([c, u]) => `<link rel="alternate" hreflang="${esc(c)}" href="${esc(u)}" />`).join("\n");
      return { output: out, stats: [{ label: "Versions", value: rows.length }], note: `${bad.length ? `Check these codes: ${bad.join(", ")} (use ISO 639-1 language, optional ISO 3166 region, e.g. en-GB). ` : ""}Put the same full set on every language version, including a link to itself.` };
    },
  },
  "web-seo.redirect-generator": {
    input: { label: "Old and new URLs, one pair per line", sample: "/old-page /new-page\n/blog/2019/hello https://example.com/blog/hello\nhttps://example.com/pricing.html -> /pricing", mono: true },
    fields: [select("server", "Server", [["apache", "Apache (.htaccess)"], ["nginx", "Nginx"], ["netlify", "Netlify (_redirects)"], ["vercel", "Vercel (vercel.json)"]]), select("code", "Type", [["301", "301 permanent"], ["302", "302 temporary"]])],
    outputLabel: "Redirect rules", mono: true,
    run: (t, v) => { const r = redirectRules(t, v.server as "apache", v.code as "301"); return { output: r.out, stats: [{ label: "Redirects", value: r.n }], note: "Use 301 for moved pages so search engines pass their ranking to the new address. Avoid chains (A → B → C)." }; },
  },
  "web-seo.email-signature": {
    input: null,
    fields: [textF("name", "Name", "Asha Rao"), textF("title", "Job title", "Product Designer"), textF("company", "Company", "Example Studio"), textF("phone", "Phone", "+91 98765 43210"), textF("email", "Email", "asha@example.com"), textF("web", "Website", "https://example.com"), { id: "accent", label: "Accent colour", kind: "color", default: "#2563eb" }, numF("size", "Text size (px)", 14, 10, 20)],
    outputLabel: "HTML signature (paste into your email settings)", extension: "html", mono: true,
    run: (_t, v) => {
      const a = /^#[0-9a-f]{3,8}$/i.test(v.accent) ? v.accent : "#2563eb";
      const fs = Number(v.size) || 14;
      const link = (href: string, label: string) => `<a href="${esc(href)}" style="color:${a};text-decoration:none">${esc(label)}</a>`;
      const web = v.web ? link(v.web, v.web.replace(/^https?:\/\//, "").replace(/\/$/, "")) : "";
      const html = `<table cellpadding="0" cellspacing="0" style="font-family:Arial,Helvetica,sans-serif;font-size:${fs}px;color:#1f2937;line-height:1.4">
  <tr><td style="border-left:3px solid ${a};padding-left:12px">
    <div style="font-size:${fs + 2}px;font-weight:bold;color:#111827">${esc(v.name ?? "")}</div>
    <div>${esc(v.title ?? "")}${v.company ? ` · <span style="color:${a};font-weight:bold">${esc(v.company)}</span>` : ""}</div>
    <div style="margin-top:6px;color:#4b5563">${[v.phone ? esc(v.phone) : "", v.email ? link(`mailto:${v.email}`, v.email) : "", web].filter(Boolean).join(" &nbsp;|&nbsp; ")}</div>
  </td></tr>
</table>`;
      return { output: html, note: "Copy the HTML, or open the downloaded .html file in a browser, select the signature and paste it into Gmail or Outlook signature settings." };
    },
  },
};
