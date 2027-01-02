/**
 * Runs after `next build`. Next.js needs inline scripts, so the site-wide header has to allow them. This adds a stricter
 * policy to each finished page: only that page's own inline scripts, by hash. A script injected later never runs.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = ".next/server/app";
const MARK = '<meta http-equiv="Content-Security-Policy"';
const CHARSET = '<meta charSet="utf-8"/>';
const files = readdirSync(ROOT, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".html"));
let done = 0;
const skipped = [];

for (const f of files) {
  const path = join(ROOT, f), meta = path.replace(/\.html$/, ".meta");
  const html = readFileSync(path, "utf8");
  if (html.includes(MARK)) continue;
  // Pages finished per request add scripts this step can't know, so they keep the site-wide header.
  if ((existsSync(meta) && "postponed" in JSON.parse(readFileSync(meta, "utf8"))) || !html.includes(CHARSET)) {
    skipped.push(f);
    continue;
  }
  const hashes = new Set();
  for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\ssrc=/.test(attrs) || /type="application\/(ld\+)?json"/.test(attrs)) continue;
    hashes.add(`'sha256-${createHash("sha256").update(code).digest("base64")}'`);
  }
  const policy = `script-src 'self' 'wasm-unsafe-eval' ${[...hashes].join(" ")}; script-src-attr 'none'; object-src 'none'; base-uri 'none'`;
  writeFileSync(path, html.replace(CHARSET, `${CHARSET}${MARK} content="${policy}"/>`));
  done++;
}
console.log(`Script policy added to ${done} pages${skipped.length ? `; skipped ${skipped.length}: ${skipped.slice(0, 8).join(", ")}` : ""}`);
if (!done && files.length) process.exit(1);
