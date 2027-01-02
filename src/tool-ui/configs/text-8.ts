/** Developer references and helpers: URL tracking cleaner, HTTP status codes, MIME types, ports, semver
 * checker, curl to code and ULIDs. Merged by ./text.ts. */
import { cleanUrl, compareVersions, curlToFetch, curlToPython, HTTP_STATUS, MIME, parseCurl, parseVersion, PORTS, rangeToComparators, satisfies, ulid, ulidTime, versionText } from "@/engines/dev/reference";
import type { FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";

const on = (v: string | undefined) => v === "true";
const toggle = (id: string, label: string, def = false): FieldDef => ({ id, label, kind: "toggle", default: String(def) });
const textF = (id: string, label: string, def = "", placeholder?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder });
const numF = (id: string, label: string, def: number, min: number, max: number): FieldDef => ({ id, label, kind: "number", default: String(def), min, max, step: 1 });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const words = (q: string) => q.toLowerCase().split(/[\s,]+/).filter(Boolean);
const CLASS: Record<string, string> = { "1": "Informational", "2": "Success", "3": "Redirect", "4": "Client error", "5": "Server error" };

export const TEXT_CONFIGS_8: Record<string, TextConfig> = {
  "web-seo.url-cleaner": {
    input: { label: "Links (one per line, or paste text containing links)", sample: "https://shop.example.com/shoes/runner?color=blue&utm_source=newsletter&utm_medium=email&utm_campaign=sale&fbclid=IwAR3x\nhttps://www.google.com/url?q=https://news.example.org/story?id=42%26gclid%3Dabc&sa=D\nhttps://www.amazon.in/Wireless-Mouse-Silent/dp/B0ABCDEFGH/ref=sr_1_3?crid=2X&keywords=mouse&sr=8-3" },
    fields: [toggle("unwrap", "Unwrap Google, Facebook and YouTube redirect links", true), toggle("hash", "Remove #fragment too"), toggle("keepRef", "Keep ref= parameters")],
    outputLabel: "Clean links",
    run: (t, v) => {
      const links = t.match(/https?:\/\/[^\s<>"']+/g) ?? [];
      if (!links.length) return { note: "Paste one or more links starting with http:// or https://." };
      let total = 0;
      const rows: (string | number)[][] = [];
      const out = links.map((l) => { const r = cleanUrl(l.replace(/[).,;]+$/, ""), { unwrap: on(v.unwrap), keepRef: on(v.keepRef), dropHash: on(v.hash) }); if (!r) return l; total += r.removed.length; rows.push([r.url.length > 60 ? `${r.url.slice(0, 57)}…` : r.url, r.removed.join(", ") || "—"]); return r.url; });
      return { output: out.join("\n"), stats: [{ label: "Links", value: links.length }, { label: "Trackers removed", value: total }], table: { head: ["Clean link", "Removed"], rows } };
    },
  },
  "developer.http-status-codes": {
    input: { label: "Search: a code (404, 5xx) or words (rate limit, redirect)", sample: "429" },
    run: (t) => {
      const q = t.trim().toLowerCase();
      const cls = /^([1-5])xx$/.exec(q)?.[1];
      const hits = HTTP_STATUS.filter(([c, n, d]) => !q || (cls ? String(c)[0] === cls : /^\d+$/.test(q) ? String(c).startsWith(q) : words(q).every((w) => `${c} ${n} ${d}`.toLowerCase().includes(w))));
      return { stats: [{ label: "Matches", value: hits.length }], table: { head: ["Code", "Name", "Type", "Meaning"], rows: hits.map(([c, n, d]) => [c, n, CLASS[String(c)[0]], d]) }, note: hits.length ? undefined : "No code matches. Try a number like 403 or words like 'not found'." };
    },
  },
  "developer.mime-types": {
    input: { label: "Search: file extension (.webp), MIME type (image/) or word", sample: "docx" },
    run: (t) => {
      const q = t.trim().toLowerCase().replace(/^\./, "");
      const hits = MIME.filter(([e, m]) => !q || e.split(" ").includes(q) || m.includes(q) || e.includes(q));
      return { stats: [{ label: "Matches", value: hits.length }], table: { head: ["Extensions", "MIME type"], rows: hits.map(([e, m]) => [e.split(" ").map((x) => `.${x}`).join(" "), m]) }, note: "Use the MIME type as the Content-Type header, or in an <input accept> list." };
    },
  },
  "developer.port-numbers": {
    input: { label: "Search: a port number or a service (ssh, postgres, vpn)", sample: "5432" },
    run: (t) => {
      const q = t.trim().toLowerCase();
      const hits = PORTS.filter(([p, proto, d]) => !q || (/^\d+$/.test(q) ? String(p) === q || String(p).startsWith(q) : words(q).every((w) => `${p} ${proto} ${d}`.toLowerCase().includes(w))));
      return { stats: [{ label: "Matches", value: hits.length }], table: { head: ["Port", "Protocol", "Used for"], rows: hits.map(([p, proto, d]) => [p, proto, d]) }, note: hits.length ? "Ports 0–1023 are well-known (need admin rights to listen on most systems); 49152–65535 are for temporary connections." : "Not in the common list; it may be app-specific." };
    },
  },
  "developer.semver-checker": {
    input: { label: "Versions to check (one per line)", sample: "1.2.3\n1.4.0\n1.9.9\n2.0.0\n2.0.0-beta.1\n0.9.0", mono: true },
    fields: [textF("range", "Range", "^1.2.0", "^1.2.0 || >=2.1 <3")],
    outputLabel: "Matching versions",
    run: (t, v) => {
      const vs = t.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
      if (!vs.length) return { note: "Add some versions." };
      try {
        const sets = rangeToComparators(v.range || "*");
        const rows = vs.map((x) => { const p = parseVersion(x); return [x, p ? (satisfies(x, v.range || "*") ? "✓ matches" : "✗ no") : "not a version"]; });
        const ok = vs.filter((x) => parseVersion(x) && satisfies(x, v.range || "*"));
        const sorted = [...ok].sort((a, b) => compareVersions(parseVersion(a)!, parseVersion(b)!));
        return { output: sorted.join("\n"), stats: [{ label: "Match", value: `${ok.length} of ${vs.length}` }, { label: "Highest match", value: sorted[sorted.length - 1] ?? "none" }, { label: "Range means", value: sets.map((s) => s.map(([op, c]) => `${op}${versionText(c)}`).join(" ")).join("  or  ") }], table: { head: ["Version", "Result"], rows } };
      } catch (e) { return { error: e instanceof Error ? e.message : "Can't read the range." }; }
    },
  },
  "developer.curl-converter": {
    input: { label: "curl command", mono: true, sample: `curl -X POST https://api.example.com/v1/orders \\
  -H 'Authorization: Bearer YOUR_TOKEN' \\
  -H 'Content-Type: application/json' \\
  -d '{"item":"notebook","qty":3,"gift":false}'` },
    fields: [select("lang", "Convert to", [["fetch", "JavaScript fetch"], ["python", "Python requests"]])],
    outputLabel: "Code", mono: true,
    run: (t, v) => {
      if (!t.trim()) return { note: "Paste a curl command (for example from your browser's DevTools: Copy as cURL)." };
      try {
        const r = parseCurl(t);
        return { output: v.lang === "python" ? curlToPython(r) : curlToFetch(r), extension: v.lang === "python" ? "py" : "js", stats: [{ label: "Method", value: r.method }, { label: "Headers", value: r.headers.length }], note: /authorization|cookie|token|key/i.test(t) ? "This command contains credentials. It's converted on your device, but don't share the result publicly." : undefined };
      } catch (e) { return { error: e instanceof Error ? e.message : "Can't read the command." }; }
    },
  },
  "developer.ulid-generator": {
    input: null,
    fields: [numF("n", "How many to generate", 5, 1, 1000), toggle("lower", "Lowercase"), textF("decode", "ULID to decode (optional)", "", "01HF7YAT00ABCDEFGHJKMNPQRS")],
    regenerate: true,
    outputLabel: "ULIDs", mono: true,
    run: (_t, v) => {
      const n = Math.min(1000, Math.max(1, Math.round(Number(v.n)) || 5));
      const ids = Array.from({ length: n }, () => ulid()).sort();
      const out = on(v.lower) ? ids.map((x) => x.toLowerCase()) : ids;
      const dec = (v.decode ?? "").trim();
      if (dec) {
        const ms = ulidTime(dec);
        if (ms === null) return { error: "That isn't a valid ULID (26 characters of Crockford base32)." };
        return { output: out.join("\n"), stats: [{ label: "Created (UTC)", value: new Date(ms).toISOString().replace("T", " ").replace(".000Z", " UTC") }, { label: "Unix ms", value: ms }] };
      }
      return { output: out.join("\n"), note: "ULIDs sort by creation time and are URL-safe: 48 bits of time plus 80 random bits from your browser's secure generator." };
    },
  },
};
