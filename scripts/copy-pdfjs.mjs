// Copies the pdf.js worker and its data files (fonts, CMaps, WASM decoders, ICC profiles) from node_modules into
// public/pdfjs, so PDF rendering is served from this site and nothing is fetched from a CDN. Runs before dev/build.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = dirname(require.resolve("pdfjs-dist/package.json"));
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const out = join(process.cwd(), "public", "pdfjs");
const stamp = join(out, "VERSION");

if (existsSync(stamp) && readFileSync(stamp, "utf8").trim() === version) process.exit(0);
mkdirSync(out, { recursive: true });
cpSync(join(root, "build", "pdf.worker.min.mjs"), join(out, "pdf.worker.min.mjs"));
for (const dir of ["standard_fonts", "cmaps", "wasm", "iccs"]) cpSync(join(root, dir), join(out, dir), { recursive: true });
cpSync(join(root, "LICENSE"), join(out, "LICENSE"));
writeFileSync(stamp, version);
console.log(`pdf.js ${version} assets copied to public/pdfjs`);
