/**
 * Batch N1 (2026-12-21): pure helpers for developer, security, text and study tools that close the
 * competitor gaps (query strings, request snippets, IPv6, CIDR ranges, passphrases, redaction,
 * repeated phrases, study plans, spaced-repetition schedules with .ics export).
 */

/* ---------- query strings ---------- */
export function parseQuery(input: string): [string, string][] {
  const s = input.trim();
  const q = s.includes("?") ? s.slice(s.indexOf("?") + 1) : s.startsWith("http") ? "" : s;
  const noHash = q.split("#")[0];
  if (!noHash) return [];
  return noHash.split("&").filter(Boolean).map((pair) => {
    const i = pair.indexOf("=");
    const dec = (x: string) => { try { return decodeURIComponent(x.replace(/\+/g, " ")); } catch { return x; } };
    return i < 0 ? [dec(pair), ""] : [dec(pair.slice(0, i)), dec(pair.slice(i + 1))];
  });
}

export function buildQuery(pairs: [string, string][], base = ""): string {
  const q = pairs.filter(([k]) => k).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&");
  const b = base.trim().split("?")[0];
  return b ? (q ? `${b}?${q}` : b) : q;
}

/** "key: value" or "key=value" lines → pairs. */
export function linesToPairs(text: string, sep: ":" | "=" = "="): [string, string][] {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(sep);
    return i < 0 ? [l, ""] : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  });
}

/* ---------- request snippets ---------- */
export interface RequestSpec { method: string; url: string; headers: [string, string][]; body: string; json: boolean }
const shq = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const jsq = (s: string) => JSON.stringify(s);

export function requestSnippets(r: RequestSpec): Record<"curl" | "fetch" | "axios" | "httpie" | "python", string> {
  const m = r.method.toUpperCase() || "GET";
  const headers = [...r.headers];
  const hasBody = r.body.trim() !== "" && m !== "GET" && m !== "HEAD";
  if (hasBody && r.json && !headers.some(([k]) => k.toLowerCase() === "content-type")) headers.push(["Content-Type", "application/json"]);
  const curl = [`curl -X ${m} ${shq(r.url)}`, ...headers.map(([k, v]) => `  -H ${shq(`${k}: ${v}`)}`), ...(hasBody ? [`  --data-raw ${shq(r.body)}`] : [])].join(" \\\n");
  const hObj = headers.length ? `{\n${headers.map(([k, v]) => `    ${jsq(k)}: ${jsq(v)}`).join(",\n")}\n  }` : "{}";
  const bodyJs = hasBody ? (r.json ? `JSON.stringify(${r.body.trim()})` : jsq(r.body)) : "";
  const fetch = `const res = await fetch(${jsq(r.url)}, {\n  method: ${jsq(m)},\n  headers: ${hObj},${hasBody ? `\n  body: ${bodyJs},` : ""}\n});\nconst data = await res.${r.json ? "json" : "text"}();`;
  const axios = `const { data } = await axios({\n  method: ${jsq(m.toLowerCase())},\n  url: ${jsq(r.url)},\n  headers: ${hObj},${hasBody ? `\n  data: ${r.json ? r.body.trim() : jsq(r.body)},` : ""}\n});`;
  const httpie = [`http ${m} ${shq(r.url)}`, ...headers.map(([k, v]) => shq(`${k}:${v}`))].join(" ") + (hasBody ? ` <<< ${shq(r.body)}` : "");
  const py = `import requests\n\nres = requests.request(\n    ${jsq(m)},\n    ${jsq(r.url)},\n    headers={${headers.map(([k, v]) => `${jsq(k)}: ${jsq(v)}`).join(", ")}},${hasBody ? `\n    ${r.json ? `json=${r.body.trim()}` : `data=${jsq(r.body)}`},` : ""}\n)\nprint(res.status_code, res.text)`;
  return { curl, fetch, axios, httpie, python: py };
}

/* ---------- git ---------- */
export function branchName(title: string, opts: { prefix?: string; ticket?: string; max?: number; sep?: string } = {}): string {
  const sep = opts.sep ?? "-";
  const stop = new Set(["a", "an", "the", "of", "to", "and", "for", "in", "on", "with", "is"]);
  const words = title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter((w) => w && !stop.has(w));
  let slug = words.join(sep);
  const max = opts.max ?? 50;
  if (slug.length > max) slug = slug.slice(0, max).replace(new RegExp(`\\${sep}[^\\${sep}]*$`), "");
  const ticket = (opts.ticket ?? "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  return [opts.prefix ? `${opts.prefix}/` : "", ticket ? `${ticket}${sep}` : "", slug].join("");
}

export function conventionalCommit(c: { type: string; scope?: string; subject: string; body?: string; breaking?: string; issues?: string }): { message: string; warnings: string[] } {
  const warnings: string[] = [];
  let subject = c.subject.trim().replace(/\.$/, "");
  if (/^[A-Z]/.test(subject) && !/^[A-Z]{2,}/.test(subject)) { subject = subject[0].toLowerCase() + subject.slice(1); }
  if (/^(added|fixed|updated|removed|changed)\b/i.test(subject)) warnings.push("Use the imperative mood: “add”, not “added”.");
  const head = `${c.type}${c.scope?.trim() ? `(${c.scope.trim()})` : ""}${c.breaking?.trim() ? "!" : ""}: ${subject}`;
  if (head.length > 72) warnings.push(`The header is ${head.length} characters; keep it under 72 (50 is ideal).`);
  const parts = [head];
  if (c.body?.trim()) parts.push(wrap(c.body.trim(), 72));
  const footer: string[] = [];
  if (c.breaking?.trim()) footer.push(`BREAKING CHANGE: ${c.breaking.trim()}`);
  for (const i of (c.issues ?? "").split(/[\s,]+/).filter(Boolean)) footer.push(`Closes ${i.startsWith("#") || i.includes("-") ? i : `#${i}`}`);
  if (footer.length) parts.push(footer.join("\n"));
  return { message: parts.join("\n\n"), warnings };
}

function wrap(text: string, width: number): string {
  return text.split(/\n/).map((para) => {
    const out: string[] = []; let line = "";
    for (const w of para.split(/\s+/)) { if ((line + " " + w).trim().length > width) { out.push(line); line = w; } else line = (line + " " + w).trim(); }
    if (line) out.push(line);
    return out.join("\n");
  }).join("\n");
}

export function parseGithubUrl(url: string): Record<string, string> | null {
  const m = url.trim().match(/^(?:https?:\/\/)?(?:www\.)?(github\.com|raw\.githubusercontent\.com)\/([^/]+)\/([^/#?]+)(?:\/(.*))?$/);
  if (!m) return null;
  const [, host, owner, repo0, rest = ""] = m;
  const repo = repo0.replace(/\.git$/, "");
  const out: Record<string, string> = { owner, repo, "Repository": `https://github.com/${owner}/${repo}`, "Clone (HTTPS)": `https://github.com/${owner}/${repo}.git`, "Clone (SSH)": `git@github.com:${owner}/${repo}.git` };
  let branch = "", path = "";
  if (host === "raw.githubusercontent.com") { const [b, ...p] = rest.split("/"); branch = b; path = p.join("/"); }
  else { const mm = rest.match(/^(blob|tree|raw)\/([^/]+)\/?(.*)$/); if (mm) { branch = mm[2]; path = mm[3]; } else if (/^(issues|pull)\/\d+/.test(rest)) out[rest.startsWith("pull") ? "Pull request" : "Issue"] = `#${rest.split("/")[1]}`; }
  if (branch) out.branch = branch;
  if (path) {
    out.path = path;
    out["Raw file"] = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
    out["Blob page"] = `https://github.com/${owner}/${repo}/blob/${branch}/${path}`;
    out["jsDelivr CDN"] = `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${path}`;
  }
  out["ZIP download"] = `https://github.com/${owner}/${repo}/archive/refs/heads/${branch || "main"}.zip`;
  return out;
}

/* ---------- IPv6 and IPv4 ranges ---------- */
export function expandIpv6(ip: string): string | null {
  let s = ip.trim().toLowerCase().split("%")[0];
  const prefix = s.includes("/") ? s.slice(s.indexOf("/")) : "";
  s = s.replace(/\/\d+$/, "");
  const tail: string[] = [];
  const v4 = s.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const o = v4[1].split(".").map(Number);
    if (o.some((x) => x > 255)) return null;
    s = s.slice(0, -v4[1].length) + `${((o[0] << 8) | o[1]).toString(16)}:${((o[2] << 8) | o[3]).toString(16)}`;
  }
  if ((s.match(/::/g) ?? []).length > 1) return null;
  const [l, r] = s.includes("::") ? s.split("::") : [s, null];
  const left = l ? l.split(":").filter((x) => x !== "") : [];
  const right = r === null ? [] : r ? r.split(":").filter((x) => x !== "") : [];
  const groups = [...left, ...right, ...tail];
  const missing = 8 - groups.length;
  if (r === null && missing !== 0) return null;
  if (r !== null && missing < 1) return null;
  const full = r === null ? groups : [...left, ...Array(missing).fill("0"), ...right, ...tail];
  if (full.length !== 8 || full.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return full.map((g) => g.padStart(4, "0")).join(":") + prefix;
}

export function compressIpv6(ip: string): string | null {
  const full = expandIpv6(ip);
  if (!full) return null;
  const prefix = full.includes("/") ? full.slice(full.indexOf("/")) : "";
  const g = full.replace(/\/\d+$/, "").split(":").map((x) => x.replace(/^0+(?=.)/, ""));
  let best = -1, bestLen = 0;
  for (let i = 0; i < 8; ) {
    if (g[i] !== "0") { i++; continue; }
    let j = i; while (j < 8 && g[j] === "0") j++;
    if (j - i > bestLen && j - i > 1) { best = i; bestLen = j - i; }
    i = j;
  }
  const out = best < 0 ? g.join(":") : `${g.slice(0, best).join(":")}::${g.slice(best + bestLen).join(":")}`;
  return out + prefix;
}

export function ipv6Info(ip: string): { full: string; short: string; type: string; prefix: number | null; reverse: string; binary: string } | null {
  const full = expandIpv6(ip);
  const short = compressIpv6(ip);
  if (!full || !short) return null;
  const addr = full.replace(/\/\d+$/, "");
  const pm = full.match(/\/(\d+)$/);
  const prefix = pm ? Number(pm[1]) : null;
  const hex = addr.replace(/:/g, "");
  const first = parseInt(hex.slice(0, 4), 16);
  const type = hex === "0".repeat(32) ? "Unspecified (::)" : hex === "0".repeat(31) + "1" ? "Loopback (::1)" : hex.startsWith("00000000000000000000ffff") ? "IPv4-mapped" : (first & 0xffc0) === 0xfe80 ? "Link-local (fe80::/10)" : (first & 0xfe00) === 0xfc00 ? "Unique local (fc00::/7, private)" : (first & 0xff00) === 0xff00 ? "Multicast (ff00::/8)" : hex.startsWith("20010db8") ? "Documentation (2001:db8::/32)" : (first & 0xe000) === 0x2000 ? "Global unicast (public internet)" : "Reserved / other";
  const reverse = hex.split("").reverse().join(".") + ".ip6.arpa";
  const binary = addr.split(":").map((x) => parseInt(x, 16).toString(2).padStart(16, "0")).join(":");
  return { full, short, type, prefix, reverse, binary };
}

const ip4 = (s: string): number | null => {
  const p = s.trim().split(".");
  if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || Number(x) > 255)) return null;
  return p.reduce((a, x) => a * 256 + Number(x), 0);
};
const ip4s = (n: number) => [24, 16, 8, 0].map((sh) => Math.floor(n / 2 ** sh) % 256).join(".");

/** Smallest list of CIDR blocks that exactly covers start…end. */
export function rangeToCidrs(start: string, end: string): string[] | null {
  let a = ip4(start); const b = ip4(end);
  if (a === null || b === null || a > b) return null;
  const out: string[] = [];
  while (a <= b) {
    let size = 32;
    while (size > 0) {
      const block = 2 ** (32 - (size - 1));
      if (a % block !== 0 || a + block - 1 > b) break;
      size--;
    }
    out.push(`${ip4s(a)}/${size}`);
    a += 2 ** (32 - size);
  }
  return out;
}

export function cidrRange(cidr: string): { first: string; last: string; count: number } | null {
  const [ip, p] = cidr.trim().split("/");
  const n = ip4(ip ?? ""); const bits = Number(p);
  if (n === null || !Number.isInteger(bits) || bits < 0 || bits > 32) return null;
  const size = 2 ** (32 - bits);
  const first = Math.floor(n / size) * size;
  return { first: ip4s(first), last: ip4s(first + size - 1), count: size };
}

/* ---------- passphrases ---------- */
const WORDS = `able acid aged also area army away baby back bake ball band bank barn base bath bead beam bean bear beat bell belt bend best bike bird bite blue boat body bold bolt bone book boot born boss bowl brick bring brush bulb bump burn bush busy cabin cable cake calm camel camp canal candy cape card care cargo carpet cart case cash cast cave chair chalk charm chef chess chest chief chip city clam clay clean cliff clock cloud clown coal coast coat code coin cold comb cook cool copper coral cord corn cost couch cover crab craft crane crisp crop crow crown cube cup curl curve cycle daily dairy dance dark dash dawn deck deep deer delta denim desk dial diary dice dime dish dock dome door dose dove draft dragon drama dream dress drift drill drum duck dune dust eagle early earth easel east echo edge eel elbow elder elm ember empty end epic equal fable face fact fair fall farm fast fawn feast fern ferry fiber field film final fine fire fish flag flame flash fleet flint float flock flour flute foam focus fog folk food foot force forest fork fort fossil fox frame fresh frog frost fruit fuel game gap garden gate gear gecko gem giant gift ginger glad glass globe glove glow goat gold golf good goose grape grass gravel great green grid grill grin group grove guard guest guide gull habit hair half hall hammer hand happy harbor hat hawk hazel heart heat hedge helmet herb hero hill hive hobby holly honey hook hope horn horse host hotel house humble hut ice icon idea igloo inch ink iron island ivory ivy jacket jade jam jar jazz jeep jelly jet jewel jog joke judge juice jump jungle kayak keen kettle key kite kiwi knee knife knot koala label lace ladder lake lamp lane laser latch lava lawn layer leaf lemon lens level lever light lilac lily lime linen lion list llama loaf lobby lock lodge logic loop lotus lucky lunar lunch magic magnet mango maple marble march market mask meadow medal melon menu merry metal meter mild mill mint mirror mist model mole monk moon moose moss motor mouse mud mug music nail name navy neat nest net noble noodle north note novel nut oak oasis ocean olive omega onion open opera orbit orchid otter oven owl pact paddle page paint palm panda paper park party paste path peach pearl pedal pencil pepper piano pickle pilot pine pipe pixel pizza plain plane planet plant plate plum poem polar pond pony pool poppy porch pot prism prize proud pulse pump puppy purple quartz quest quick quiet quilt rabbit radar radio raft rain ramp ranch raven razor ready reef relay ribbon rice ridge ring river road robin robot rocket roof room root rope rose round royal ruby rug ruler saddle safe sail salad salt sand satin sauce scale scarf school scout sea seal season seed shade shark sheep shelf shell shield ship shirt shoe shore silk silver siren skate sketch sky sled slope smile snack snail snow soap sock sofa solar song soup south space spark spice spider spoon spring square squid stable stamp star steam steel stem stone storm story stove straw stream street sugar suit summer sun swan sweet swift table tail tango tank tape taxi tea teal tent thread thumb tiger tile timber toast token tomato tool topaz torch tower toy track trail train tree tribe trophy truck tulip tuna tunnel turtle twig uncle unity urban valley valve vapor vase velvet verse vest view villa violet violin vivid voice wagon walnut wand wave wax wheat wheel whale willow wind window wing winter wire wise wolf wood wool world yacht yard yarn year yellow yoga yogurt zebra zero zinc zone`.split(" ");
export const PASSPHRASE_WORDS: readonly string[] = [...new Set(WORDS)];

export function passphrase(count: number, opts: { sep?: string; capitalize?: boolean; number?: boolean; random?: (n: number) => number } = {}): { phrase: string; bits: number } {
  const rnd = opts.random ?? ((n: number) => { const a = new Uint32Array(1); let x: number; const lim = Math.floor(0x100000000 / n) * n; do { crypto.getRandomValues(a); x = a[0]; } while (x >= lim); return x % n; });
  const n = Math.max(3, Math.min(12, Math.round(count)));
  const words = Array.from({ length: n }, () => PASSPHRASE_WORDS[rnd(PASSPHRASE_WORDS.length)]).map((w) => (opts.capitalize ? w[0].toUpperCase() + w.slice(1) : w));
  let bits = n * Math.log2(PASSPHRASE_WORDS.length);
  if (opts.number) { const pos = rnd(n); words[pos] += String(rnd(10)); bits += Math.log2(10 * n); }
  return { phrase: words.join(opts.sep ?? "-"), bits };
}

/* ---------- redaction ---------- */
export const REDACT_RULES: { id: string; label: string; re: RegExp }[] = [
  { id: "email", label: "Email addresses", re: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  { id: "card", label: "Card numbers", re: /\b(?:\d[ -]?){12,18}\d\b/g },
  { id: "aadhaar", label: "Aadhaar numbers", re: /\b[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}\b/g },
  { id: "pan", label: "PAN numbers", re: /\b[A-Z]{5}\d{4}[A-Z]\b/g },
  { id: "phone", label: "Phone numbers", re: /(?:\+\d{1,3}[ -]?)?(?:\(\d{2,4}\)[ -]?)?\d{3,5}[ -]?\d{3,5}(?:[ -]?\d{2,4})?\b/g },
  { id: "ip", label: "IP addresses", re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g },
  { id: "url", label: "Links", re: /https?:\/\/[^\s)]+/g },
  { id: "iban", label: "IBAN / bank accounts", re: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g },
];

export function redact(text: string, ids: string[], style: "block" | "label" | "mask" = "block", custom: string[] = []): { text: string; counts: Record<string, number> } {
  const counts: Record<string, number> = {};
  let out = text;
  const rep = (label: string, m: string) => (style === "label" ? `[${label.toUpperCase()}]` : style === "mask" ? m.replace(/[A-Za-z0-9]/g, (c, i: number) => (i < m.length - 4 ? "•" : c)) : "█".repeat(Math.min(m.length, 12)));
  for (const r of REDACT_RULES) {
    if (!ids.includes(r.id)) continue;
    out = out.replace(new RegExp(r.re.source, r.re.flags), (m) => {
      if (r.id === "phone" && m.replace(/\D/g, "").length < 7) return m;
      counts[r.label] = (counts[r.label] ?? 0) + 1;
      return rep(r.id === "aadhaar" ? "aadhaar" : r.label.split(" ")[0], m);
    });
  }
  for (const w of custom.map((s) => s.trim()).filter(Boolean)) {
    const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    out = out.replace(re, (m) => { counts["Custom words"] = (counts["Custom words"] ?? 0) + 1; return rep("redacted", m); });
  }
  return { text: out, counts };
}

/* ---------- text analysis ---------- */
export function repeatedPhrases(text: string, n: number, min = 2): { phrase: string; count: number }[] {
  const words = text.toLowerCase().replace(/[^\p{L}\p{N}'\s]+/gu, " ").split(/\s+/).filter(Boolean);
  const map = new Map<string, number>();
  for (let i = 0; i + n <= words.length; i++) { const p = words.slice(i, i + n).join(" "); map.set(p, (map.get(p) ?? 0) + 1); }
  return [...map].filter(([, c]) => c >= min).map(([phrase, count]) => ({ phrase, count })).sort((a, b) => b.count - a.count || a.phrase.localeCompare(b.phrase));
}

/** Accidental doubles like "the the" (case-insensitive, across line breaks). */
export function doubledWords(text: string): { word: string; line: number }[] {
  const out: { word: string; line: number }[] = [];
  const re = /\b(\p{L}+)\s+(\1)\b/giu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push({ word: m[1], line: text.slice(0, m.index).split("\n").length });
  return out;
}

export function stripHtml(html: string, keepLinks = false, keepBreaks = true): string {
  let s = html.replace(/<(script|style|noscript|template)[\s\S]*?<\/\1>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  if (keepLinks) s = s.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)");
  if (keepBreaks) s = s.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|h[1-6]|li|tr|blockquote|section|article|header|footer)>/gi, "\n").replace(/<li\b[^>]*>/gi, "• ");
  s = s.replace(/<[^>]+>/g, "");
  const ent: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", copy: "©", reg: "®" };
  s = s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => (e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ent[e.toLowerCase()] ?? m));
  return s.split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function smartQuotes(text: string, to: "curly" | "straight"): string {
  if (to === "straight") return text.replace(/[‘’‚‛′]/g, "'").replace(/[“”„‟″]/g, '"').replace(/…/g, "...").replace(/[–—]/g, (d) => (d === "—" ? "--" : "-"));
  return text
    .replace(/(^|[\s([{<\u2014-])"/g, "$1“").replace(/"/g, "”")
    .replace(/(\w)'(\w)/g, "$1’$2")
    .replace(/(^|[\s([{<\u2014-])'/g, "$1‘").replace(/'/g, "’")
    .replace(/\.\.\./g, "…").replace(/ -- /g, " — ").replace(/--/g, "—");
}

export function visualizeWhitespace(text: string): { out: string; counts: Record<string, number> } {
  const counts: Record<string, number> = { Spaces: 0, Tabs: 0, "Line breaks": 0, "Non-breaking spaces": 0, "Zero-width / invisible": 0, "Trailing spaces (lines)": 0, "Windows line endings (CRLF)": 0 };
  const lines = text.split("\n");
  const out = lines.map((line, i) => {
    if (/[ \t]+\r?$/.test(line)) counts["Trailing spaces (lines)"]++;
    if (line.endsWith("\r")) counts["Windows line endings (CRLF)"]++;
    const v = line.replace(/\r$/, "").replace(/[ \t\u00a0\u200b-\u200d\u2060\ufeff\u2002-\u200a\u3000]/g, (c) => {
      if (c === " ") { counts.Spaces++; return "·"; }
      if (c === "\t") { counts.Tabs++; return "→"; }
      if (c === "\u00a0") { counts["Non-breaking spaces"]++; return "⍽"; }
      counts["Zero-width / invisible"]++;
      return `⟦U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}⟧`;
    });
    if (i < lines.length - 1) counts["Line breaks"]++;
    return v + (i < lines.length - 1 ? (line.endsWith("\r") ? "␍¶" : "¶") : "");
  }).join("\n");
  return { out, counts };
}

/* ---------- study planning ---------- */
const DAY = 86_400_000;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parseDate = (s: string): Date | null => { const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null; };
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export interface Subject { name: string; weight: number }
/** "Physics 3" / "Maths, 2" / "History" → subjects with a relative weight (default 1). */
export function parseSubjects(text: string): Subject[] {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^(.*?)[\s,:|-]+(\d+(?:\.\d+)?)\s*$/);
    return m ? { name: m[1].trim(), weight: Math.max(0.1, Number(m[2])) } : { name: l, weight: 1 };
  });
}

export interface PlanDay { date: string; weekday: string; kind: "study" | "revision" | "rest" | "mock"; items: string[]; hours: number }

/**
 * Study days split by subject weight (largest remainder, interleaved so no subject runs for weeks),
 * the last `revisionDays` before the exam for revision rounds, a weekly rest day and a mock test every
 * `mockEvery` days. Deterministic so the printout matches the screen.
 */
export function studyPlan(o: { start: Date; exam: Date; subjects: Subject[]; hoursPerDay: number; restDay: number | null; revisionDays: number; mockEvery: number; slots: number }): PlanDay[] {
  const total = Math.round((o.exam.getTime() - o.start.getTime()) / DAY);
  if (total < 1 || !o.subjects.length) return [];
  const days: PlanDay[] = [];
  const wd = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short" });
  const revStart = Math.max(0, total - Math.max(0, Math.min(o.revisionDays, total - 1)));
  const studyIdx: number[] = [];
  for (let i = 0; i < total; i++) {
    const d = addDays(o.start, i);
    const rest = o.restDay !== null && d.getDay() === o.restDay && i < revStart;
    days.push({ date: iso(d), weekday: wd(d), kind: rest ? "rest" : i >= revStart ? "revision" : "study", items: [], hours: rest ? 0 : o.hoursPerDay });
    if (!rest && i < revStart) studyIdx.push(i);
  }
  const slots = Math.max(1, Math.min(4, o.slots));
  const sumW = o.subjects.reduce((a, s) => a + s.weight, 0);
  const totalSlots = studyIdx.length * slots;
  // Weighted round robin (smooth weighted, like nginx) gives a fair interleaved order.
  const cur = o.subjects.map(() => 0);
  const seq: number[] = [];
  for (let k = 0; k < totalSlots; k++) {
    let best = 0;
    o.subjects.forEach((s, i) => { cur[i] += s.weight; if (cur[i] > cur[best]) best = i; });
    cur[best] -= sumW;
    seq.push(best);
  }
  const perSlot = +(o.hoursPerDay / slots).toFixed(2);
  studyIdx.forEach((di, n) => {
    const pick = seq.slice(n * slots, n * slots + slots);
    days[di].items = pick.map((si) => `${o.subjects[si].name} (${perSlot} h)`);
    if (o.mockEvery > 0 && (n + 1) % o.mockEvery === 0) { days[di].kind = "mock"; days[di].items.push("Mock test + error log"); }
  });
  const rev = days.filter((d) => d.kind === "revision");
  rev.forEach((d, i) => {
    const round = rev.length > o.subjects.length * 2 ? (i < rev.length / 2 ? 1 : 2) : 1;
    const s = o.subjects[i % o.subjects.length];
    d.items = i === rev.length - 1 ? ["Light revision: formula sheets and notes only", "Sleep early"] : [`Revise ${s.name} (round ${round})`, "Past-paper questions", ...(i % 3 === 2 ? ["Full mock test"] : [])];
  });
  return days;
}

/* ---------- spaced repetition ---------- */
export const SR_PRESETS: Record<string, number[]> = {
  classic: [1, 3, 7, 14, 30, 60],
  exam: [1, 2, 4, 7, 12, 20],
  long: [1, 7, 16, 35, 70, 140],
};

export function revisionDates(learned: Date, gaps: number[]): Date[] {
  return gaps.map((g) => addDays(learned, g));
}

const icsDate = (d: Date) => iso(d).replace(/-/g, "");
const icsEsc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

export function revisionIcs(items: { topic: string; date: Date; round: number }[], stamp = new Date()): string {
  const st = stamp.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const ev = items.map((it, i) => [
    "BEGIN:VEVENT", `UID:rev-${icsDate(it.date)}-${i}@dailyuse`, `DTSTAMP:${st}`, `DTSTART;VALUE=DATE:${icsDate(it.date)}`, `DTEND;VALUE=DATE:${icsDate(addDays(it.date, 1))}`,
    `SUMMARY:${icsEsc(`Revise: ${it.topic} (round ${it.round})`)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(`Revise ${it.topic}`)}`, "TRIGGER:PT9H", "END:VALARM", "END:VEVENT",
  ].join("\r\n"));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DailyUse//Revision scheduler//EN", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n") + "\r\n";
}

export const isoDate = iso;
export const plusDays = addDays;
