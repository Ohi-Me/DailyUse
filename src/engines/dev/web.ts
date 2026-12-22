/** Web and developer helpers: SEO tags, robots.txt, UTM links, JSON-LD, CSS, chmod, subnets, user agents, Base32, hex. */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ------------------------------------------------------------------ SEO tags

export interface MetaInput {
  title: string;
  description: string;
  url?: string;
  image?: string;
  siteName?: string;
  author?: string;
  themeColor?: string;
  noindex?: boolean;
}

export function metaTags(m: MetaInput): string {
  const lines = [
    `<meta charset="utf-8" />`,
    `<meta name="viewport" content="width=device-width, initial-scale=1" />`,
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
  ];
  if (m.url) lines.push(`<link rel="canonical" href="${esc(m.url)}" />`);
  if (m.author) lines.push(`<meta name="author" content="${esc(m.author)}" />`);
  if (m.themeColor) lines.push(`<meta name="theme-color" content="${esc(m.themeColor)}" />`);
  lines.push(`<meta name="robots" content="${m.noindex ? "noindex, nofollow" : "index, follow"}" />`);
  return lines.join("\n");
}

export function openGraphTags(m: MetaInput & { type: string; card: string }): string {
  const lines = [
    `<meta property="og:type" content="${esc(m.type)}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
  ];
  if (m.url) lines.push(`<meta property="og:url" content="${esc(m.url)}" />`);
  if (m.image) lines.push(`<meta property="og:image" content="${esc(m.image)}" />`);
  if (m.siteName) lines.push(`<meta property="og:site_name" content="${esc(m.siteName)}" />`);
  lines.push(`<meta name="twitter:card" content="${esc(m.card)}" />`, `<meta name="twitter:title" content="${esc(m.title)}" />`, `<meta name="twitter:description" content="${esc(m.description)}" />`);
  if (m.image) lines.push(`<meta name="twitter:image" content="${esc(m.image)}" />`);
  return lines.join("\n");
}

/** Common AI training and answer crawlers, by their published user-agent tokens. */
export const AI_CRAWLERS = ["GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "anthropic-ai", "Google-Extended", "CCBot", "PerplexityBot", "Bytespider", "Applebot-Extended", "meta-externalagent"];

export function robotsTxt(o: { mode: "allow" | "block"; disallow: string[]; sitemap?: string; blockAi: boolean; crawlDelay?: number }): string {
  const out = ["User-agent: *"];
  if (o.mode === "block") out.push("Disallow: /");
  else if (o.disallow.length) for (const p of o.disallow) out.push(`Disallow: ${p.startsWith("/") ? p : `/${p}`}`);
  else out.push("Allow: /");
  if (o.crawlDelay && o.crawlDelay > 0) out.push(`Crawl-delay: ${o.crawlDelay}`);
  if (o.blockAi) for (const bot of AI_CRAWLERS) out.push("", `User-agent: ${bot}`, "Disallow: /");
  if (o.sitemap) out.push("", `Sitemap: ${o.sitemap}`);
  return `${out.join("\n")}\n`;
}

/** Adds utm_* parameters, keeping any existing query and fragment. Throws on an invalid URL. */
export function utmUrl(base: string, p: Partial<Record<"source" | "medium" | "campaign" | "term" | "content" | "id", string>>): string {
  const url = new URL(base);
  for (const [k, v] of Object.entries(p)) {
    if (v?.trim()) url.searchParams.set(`utm_${k}`, v.trim());
    else url.searchParams.delete(`utm_${k}`);
  }
  return url.toString();
}

/** "Q: … / A: …" blocks → question and answer pairs (answers may run over several lines). */
export function parseFaq(text: string): { q: string; a: string }[] {
  const items: { q: string; a: string }[] = [];
  let cur: { q: string; a: string } | null = null;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const q = /^(?:q|question)\s*[:.)-]\s*(.+)$/i.exec(line);
    const a = /^(?:a|answer)\s*[:.)-]\s*(.+)$/i.exec(line);
    if (q) {
      cur = { q: q[1], a: "" };
      items.push(cur);
    } else if (cur) cur.a = `${cur.a} ${a ? a[1] : line}`.trim();
  }
  return items.filter((i) => i.q && i.a);
}

export function jsonLd(data: Record<string, unknown>): string {
  return `<script type="application/ld+json">\n${JSON.stringify({ "@context": "https://schema.org", ...data }, null, 2).replace(/</g, "\\u003c")}\n</script>`;
}

// ------------------------------------------------------------------ CSS

type CssToken = { text: string; kind: "code" | "string" | "comment" };

/** Splits CSS into code and protected parts (strings, comments) so edits never touch string contents. */
function cssTokens(css: string): CssToken[] {
  const out: CssToken[] = [];
  let i = 0;
  let code = "";
  const flush = () => {
    if (code) out.push({ text: code, kind: "code" });
    code = "";
  };
  while (i < css.length) {
    const c = css[i];
    if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      const stop = end < 0 ? css.length : end + 2;
      flush();
      out.push({ text: css.slice(i, stop), kind: "comment" });
      i = stop;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c) j += css[j] === "\\" ? 2 : 1;
      flush();
      out.push({ text: css.slice(i, j + 1), kind: "string" });
      i = j + 1;
    } else {
      code += c;
      i++;
    }
  }
  flush();
  return out;
}

/** Removes comments (except /*! licence notes) and spare whitespace. Space before a colon is kept: "a :hover" ≠ "a:hover". */
export function minifyCss(css: string, keepLicense = true): string {
  let out = "";
  for (const t of cssTokens(css)) {
    if (t.kind === "string") out += t.text;
    else if (t.kind === "comment") out += keepLicense && t.text.startsWith("/*!") ? t.text : "";
    else {
      let code = t.text.replace(/\s+/g, " ").replace(/\s*([{};,>~])\s*/g, "$1").replace(/:\s+/g, ":").replace(/;}/g, "}");
      // Whitespace left next to a removed or kept comment is only needed between two words.
      if (out === "" || /[{};,>~]$|\*\/$/.test(out)) code = code.trimStart();
      out += code;
    }
  }
  return out.trim();
}

/** One declaration per line, blocks indented, a space after each property colon. */
export function beautifyCss(css: string, indent = "  "): string {
  let depth = 0;
  let out = "";
  for (const t of cssTokens(minifyCss(css))) {
    if (t.kind !== "code") {
      out += t.text;
      continue;
    }
    for (const c of t.text) {
      if (c === "{") {
        depth++;
        out = `${out.trimEnd()} {\n${indent.repeat(depth)}`;
      } else if (c === "}") {
        depth = Math.max(0, depth - 1);
        const body = out.trimEnd();
        const needsSemi = !/[{;}]$/.test(body) && !body.endsWith("*/");
        out = `${body}${needsSemi ? ";" : ""}\n${indent.repeat(depth)}}\n${indent.repeat(depth)}`;
      } else if (c === ";") out += `;\n${indent.repeat(depth)}`;
      else out += c;
    }
  }
  return out
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim())
    .map((l) => (l.endsWith(";") && !/^\s*@/.test(l) ? l.replace(/:\s*/, ": ") : l))
    .join("\n");
}

// ------------------------------------------------------------------ JavaScript strings

export function escapeJs(s: string, quote: '"' | "'" | "`"): string {
  let out = "";
  for (const c of s) {
    const cp = c.codePointAt(0)!;
    if (c === "\\") out += "\\\\";
    else if (c === quote) out += `\\${c}`;
    else if (c === "\n") out += "\\n";
    else if (c === "\r") out += "\\r";
    else if (c === "\t") out += "\\t";
    else if (quote === "`" && c === "$") out += "\\$";
    else if (cp < 0x20 || cp === 0x2028 || cp === 0x2029 || cp === 0x7f) out += `\\u${cp.toString(16).padStart(4, "0")}`;
    else out += c;
  }
  return out;
}

export function unescapeJs(s: string): string {
  const simple: Record<string, string> = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", "0": "\0", "\n": "" };
  return s.replace(/\\(?:u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|([\s\S]))/g, (_m, cp?: string, u4?: string, x2?: string, ch?: string) => {
    if (cp) return String.fromCodePoint(parseInt(cp, 16));
    if (u4) return String.fromCharCode(parseInt(u4, 16));
    if (x2) return String.fromCharCode(parseInt(x2, 16));
    return simple[ch!] ?? ch!;
  });
}

// ------------------------------------------------------------------ chmod

const RWX = ["---", "--x", "-w-", "-wx", "r--", "r-x", "rw-", "rwx"];

/** Accepts "755", "0644", "4755" or "rwxr-xr-x" (optionally with a leading file-type character). */
export function parseChmod(input: string): { octal: string; symbolic: string; special: number; bits: number[] } | null {
  const t = input.trim();
  let special = 0;
  let bits: number[];
  if (/^[0-7]{3,4}$/.test(t)) {
    const d = t.padStart(4, "0").split("").map(Number);
    special = d[0];
    bits = d.slice(1);
  } else {
    const m = /^[-dlcbps]?([r-][w-][xsS-])([r-][w-][xsS-])([r-][w-][xtT-])$/.exec(t);
    if (!m) return null;
    bits = [m[1], m[2], m[3]].map((g) => (g[0] === "r" ? 4 : 0) + (g[1] === "w" ? 2 : 0) + (/[xst]/.test(g[2]) ? 1 : 0));
    special = (/[sS]/.test(m[1][2]) ? 4 : 0) + (/[sS]/.test(m[2][2]) ? 2 : 0) + (/[tT]/.test(m[3][2]) ? 1 : 0);
  }
  const sym = bits.map((b) => RWX[b].split(""));
  const mark = (i: number, bit: number, ch: string) => {
    if (special & bit) sym[i][2] = sym[i][2] === "x" ? ch : ch.toUpperCase();
  };
  mark(0, 4, "s");
  mark(1, 2, "s");
  mark(2, 1, "t");
  return { octal: `${special || ""}${bits.join("")}`, symbolic: sym.map((s) => s.join("")).join(""), special, bits };
}

// ------------------------------------------------------------------ IPv4 subnets

const ipToInt = (ip: string): number | null => {
  const p = ip.trim().split(".");
  if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null;
  return p.reduce((a, x) => a * 256 + +x, 0);
};
const intToIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");

/** "192.168.1.10/24" or "192.168.1.10 255.255.255.0". */
export function subnet(input: string) {
  const m = /^\s*([\d.]+)\s*(?:\/\s*(\d{1,2})|\s+([\d.]+))\s*$/.exec(input);
  if (!m) return null;
  const ip = ipToInt(m[1]);
  if (ip === null) return null;
  let prefix: number;
  if (m[2] !== undefined) prefix = +m[2];
  else {
    const maskInt = ipToInt(m[3]);
    if (maskInt === null) return null;
    const bin = maskInt.toString(2).padStart(32, "0");
    if (!/^1*0*$/.test(bin)) return null;
    prefix = bin.indexOf("0") < 0 ? 32 : bin.indexOf("0");
  }
  if (prefix > 32) return null;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (ip & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - prefix);
  const small = prefix >= 31;
  const a = ip >>> 24;
  const b = (ip >>> 16) & 255;
  const isPrivate = a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  return {
    ip: intToIp(ip), prefix, mask: intToIp(mask), wildcard: intToIp(~mask >>> 0), network: intToIp(network), broadcast: intToIp(broadcast),
    first: intToIp(small ? network : network + 1), last: intToIp(small ? broadcast : broadcast - 1), total, usable: small ? total : total - 2,
    cls: a < 128 ? "A" : a < 192 ? "B" : a < 224 ? "C" : a < 240 ? "D (multicast)" : "E (reserved)",
    scope: isPrivate ? "Private (RFC 1918)" : a === 127 ? "Loopback" : a === 169 && b === 254 ? "Link-local" : a === 100 && b >= 64 && b <= 127 ? "Carrier-grade NAT" : "Public",
    binaryMask: mask.toString(2).padStart(32, "0").replace(/(.{8})(?!$)/g, "$1."),
  };
}

// ------------------------------------------------------------------ user agents

export function parseUserAgent(ua: string) {
  const find = (re: RegExp) => re.exec(ua)?.[1]?.replace(/_/g, ".");
  let browser = "Unknown";
  let version: string | undefined;
  const checks: [string, RegExp][] = [
    ["Edge", /Edg(?:e|A|iOS)?\/([\d.]+)/], ["Opera", /(?:OPR|Opera)\/([\d.]+)/], ["Samsung Internet", /SamsungBrowser\/([\d.]+)/],
    ["UC Browser", /UCBrowser\/([\d.]+)/], ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/], ["Chrome", /(?:Chrome|CriOS)\/([\d.]+)/],
    ["Safari", /Version\/([\d.]+).*Safari/],
  ];
  for (const [name, re] of checks) {
    const v = find(re);
    if (v) {
      browser = name;
      version = v;
      break;
    }
  }
  let os = "Unknown";
  if (/Windows NT 10/.test(ua)) os = "Windows 10 or 11";
  else if (/Windows NT 6\.3/.test(ua)) os = "Windows 8.1";
  else if (/Windows NT 6\.1/.test(ua)) os = "Windows 7";
  else if (/Windows/.test(ua)) os = "Windows";
  else if (/iPhone|iPad|iPod/.test(ua)) os = `iOS ${find(/OS ([\d_]+)/) ?? ""}`.trim();
  else if (/Android/.test(ua)) os = `Android ${find(/Android ([\d.]+)/) ?? ""}`.trim();
  else if (/CrOS/.test(ua)) os = "ChromeOS";
  else if (/Mac OS X/.test(ua)) os = `macOS ${find(/Mac OS X ([\d_.]+)/) ?? ""}`.trim();
  else if (/Linux/.test(ua)) os = "Linux";
  const bot = /bot|crawl|spider|slurp/i.test(ua);
  const device = bot ? "Bot / crawler" : /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? "Tablet" : /Mobi|iPhone|Android/.test(ua) ? "Mobile" : "Desktop";
  const engine = /Firefox|FxiOS/.test(ua) && /Gecko\//.test(ua) ? "Gecko" : /AppleWebKit/.test(ua) ? (/Chrome|Edg|OPR/.test(ua) && !/iPhone|iPad/.test(ua) ? "Blink" : "WebKit") : "Unknown";
  return { browser, version, os, device, engine };
}

// ------------------------------------------------------------------ Base32 (RFC 4648) and hex

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes: Uint8Array, pad = true): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const b of bytes) {
    value = ((value << 8) | b) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return pad ? out.padEnd(Math.ceil(out.length / 8) * 8, "=") : out;
}

export function base32Decode(text: string): Uint8Array | null {
  const t = text.toUpperCase().replace(/[\s=]/g, "");
  if (!/^[A-Z2-7]*$/.test(t)) return null;
  const out: number[] = [];
  let bits = 0;
  let value = 0;
  for (const c of t) {
    value = ((value << 5) | B32.indexOf(c)) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export const toHex = (bytes: Uint8Array, sep = " ") => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join(sep);

export function fromHex(text: string): Uint8Array | null {
  const t = text.replace(/0x/gi, "").replace(/[\s,:-]/g, "");
  if (!/^[0-9a-f]*$/i.test(t) || t.length % 2) return null;
  return new Uint8Array(t.match(/../g)?.map((h) => parseInt(h, 16)) ?? []);
}
