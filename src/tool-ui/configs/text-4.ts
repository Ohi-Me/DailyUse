/** Batch J data and developer tools: CSV clean/select/filter/sort/transpose/profile, CSV to SQL, Markdown tables,
 * JSON diff, JSONPath, .gitignore, .env checker and sitemap.xml. Merged by ./text.ts. */
import {
  buildSitemap, columnIndex, columnList, csvToSql, dedupeRows, filterRows, jsonDiff, jsonPath, parseEnv, parseMarkdownTable, profile,
  readCsv, selectColumns, sortRows, toMarkdownTable, transpose, writeCsv, type Dialect, type FilterOp, type Rows,
} from "@/engines/dev/table";
import type { FieldDef } from "../parts/fields";
import type { TextConfig, TextResult } from "../templates/text-types";

const on = (v: string | undefined) => v === "true";
const toggle = (id: string, label: string, def = false): FieldDef => ({ id, label, kind: "toggle", default: String(def) });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const textF = (id: string, label: string, def = "", placeholder?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder });
const numF = (id: string, label: string, def: number, min: number, max: number): FieldDef => ({ id, label, kind: "number", default: String(def), min, max, step: 1 });

const SAMPLE_CSV = `name,email,city,amount,joined
Asha Rao,asha@example.com,Pune,1250.50,2026-01-04
Ben Lee,ben@example.com,London,980,2026-02-11
Asha Rao,ASHA@example.com,Pune,1250.50,2026-01-04
Chen Wei,chen@example.com,Singapore,,2026-03-20
Diego Ruiz,diego@example.com,Madrid,2100,2026-03-28
Ben Lee,ben@example.com,London,980,2026-02-11`;

const DELIM = select("delim", "Delimiter", [["auto", "Detect"], [",", "Comma"], ["tab", "Tab"], [";", "Semicolon"], ["|", "Pipe"]]);
const HEADER = toggle("header", "First row is a header", true);
const outDelim = (v: Record<string, string>) => (v.delim === "tab" ? "\t" : v.delim === "auto" || !v.delim ? "," : v.delim);
const csvOut = (rows: Rows, v: Record<string, string>, extra: TextResult = {}): TextResult =>
  ({ output: writeCsv(rows, outDelim(v)), ...extra, stats: [...(extra.stats ?? []), { label: "Rows out", value: Math.max(0, rows.length - (on(v.header) ? 1 : 0)) }] });
const needRows = (t: string, v: Record<string, string>) => {
  const rows = readCsv(t, v.delim);
  if (!rows.length) throw new Error("Paste some CSV first.");
  return rows;
};
const csvInput = { label: "CSV or spreadsheet data (paste from Excel works too)", sample: SAMPLE_CSV, mono: true };

const GITIGNORE: Record<string, string[]> = {
  node: ["node_modules/", "npm-debug.log*", "yarn-debug.log*", "yarn-error.log*", "pnpm-debug.log*", ".pnpm-store/", ".npm/", "coverage/", "*.tsbuildinfo", ".env", ".env.*", "!.env.example"],
  nextjs: [".next/", "out/", "next-env.d.ts", ".vercel/"],
  vite: ["dist/", "dist-ssr/", "*.local"],
  python: ["__pycache__/", "*.py[cod]", "*.egg-info/", ".eggs/", "build/", "dist/", ".venv/", "venv/", "env/", ".pytest_cache/", ".mypy_cache/", ".ruff_cache/", ".coverage", "htmlcov/", ".ipynb_checkpoints/"],
  django: ["*.log", "db.sqlite3", "db.sqlite3-journal", "media/", "staticfiles/", "local_settings.py"],
  java: ["*.class", "*.jar", "*.war", "*.ear", "hs_err_pid*", "target/", ".gradle/", "build/", "out/"],
  android: ["*.apk", "*.aab", ".gradle/", "local.properties", "/build", "captures/", ".externalNativeBuild/", ".cxx/", "*.keystore"],
  ios: ["xcuserdata/", "DerivedData/", "*.xcuserstate", "Pods/", "*.ipa", "*.dSYM.zip", "*.dSYM"],
  flutter: [".dart_tool/", ".flutter-plugins", ".flutter-plugins-dependencies", ".packages", "build/", ".pub-cache/"],
  go: ["*.exe", "*.exe~", "*.dll", "*.so", "*.dylib", "*.test", "*.out", "vendor/", "go.work"],
  rust: ["/target", "**/*.rs.bk", "*.pdb"],
  cpp: ["*.o", "*.obj", "*.so", "*.dylib", "*.dll", "*.a", "*.lib", "*.exe", "build/", "cmake-build-*/", "CMakeCache.txt", "CMakeFiles/"],
  dotnet: ["bin/", "obj/", "*.user", "*.suo", ".vs/", "*.nupkg", "TestResults/"],
  php: ["/vendor/", "composer.phar", ".phpunit.result.cache", "storage/*.key", "/public/hot", "/public/storage"],
  unity: ["/[Ll]ibrary/", "/[Tt]emp/", "/[Oo]bj/", "/[Bb]uild/", "/[Bb]uilds/", "/[Ll]ogs/", "/[Uu]ser[Ss]ettings/", "*.csproj", "*.sln", "*.pidb", "*.apk", "*.unitypackage"],
  terraform: [".terraform/", "*.tfstate", "*.tfstate.*", "crash.log", "*.tfvars", "*.tfvars.json", "override.tf", ".terraformrc"],
  jupyter: [".ipynb_checkpoints/", "*/.ipynb_checkpoints/*", "profile_default/", "ipython_config.py"],
  latex: ["*.aux", "*.log", "*.out", "*.toc", "*.bbl", "*.blg", "*.fls", "*.fdb_latexmk", "*.synctex.gz"],
  macos: [".DS_Store", ".AppleDouble", ".LSOverride", "._*", ".Spotlight-V100", ".Trashes"],
  windows: ["Thumbs.db", "ehthumbs.db", "Desktop.ini", "$RECYCLE.BIN/", "*.lnk"],
  linux: ["*~", ".fuse_hidden*", ".directory", ".Trash-*", ".nfs*"],
  vscode: [".vscode/*", "!.vscode/settings.json", "!.vscode/tasks.json", "!.vscode/launch.json", "!.vscode/extensions.json", "*.code-workspace"],
  jetbrains: [".idea/", "*.iml", "*.iws", "out/"],
  vim: ["[._]*.s[a-v][a-z]", "[._]*.sw[a-p]", "Session.vim", "tags"],
  secrets: [".env", ".env.*", "!.env.example", "*.pem", "*.key", "*.p12", "*.pfx", "secrets.*", "credentials.json"],
};
const GI_ALIASES: Record<string, string> = { "next": "nextjs", "next.js": "nextjs", "react": "vite", "vue": "vite", "svelte": "vite", "js": "node", "javascript": "node", "typescript": "node", "ts": "node", "npm": "node", "py": "python", "c": "cpp", "c++": "cpp", "csharp": "dotnet", "c#": "dotnet", ".net": "dotnet", "kotlin": "android", "swift": "ios", "xcode": "ios", "laravel": "php", "mac": "macos", "osx": "macos", "win": "windows", "code": "vscode", "idea": "jetbrains", "intellij": "jetbrains", "pycharm": "jetbrains", "webstorm": "jetbrains", "golang": "go", "env": "secrets" };

const fmtVal = (v: unknown) => { const s = JSON.stringify(v); return s === undefined ? "undefined" : s.length > 80 ? `${s.slice(0, 77)}…` : s; };

export const TEXT_CONFIGS_4: Record<string, TextConfig> = {
  "data.csv-deduplicate": {
    input: csvInput,
    fields: [DELIM, HEADER, textF("cols", "Compare only these columns (optional)", "", "e.g. email or 2,3 or B-C"), toggle("case", "Ignore upper/lower case", true), toggle("trim", "Ignore spaces at the ends", true), select("keep", "Keep", [["first", "First copy"], ["last", "Last copy"]])],
    outputLabel: "Rows without duplicates", extension: "csv", mono: true,
    run: (t, v) => {
      const rows = needRows(t, v);
      const header = on(v.header) ? rows[0] : null;
      const cols = v.cols?.trim() ? columnList(v.cols, header, Math.max(...rows.map((r) => r.length))) : undefined;
      const r = dedupeRows(rows, { header: on(v.header), cols, ignoreCase: on(v.case), trim: on(v.trim), keep: v.keep as "first" | "last" });
      return csvOut(r.rows, v, { stats: [{ label: "Duplicates removed", value: r.removed }] });
    },
  },
  "data.csv-column-selector": {
    input: csvInput,
    fields: [DELIM, HEADER, textF("cols", "Columns to keep, in this order", "name, email", "e.g. name, email or 1,3 or A-C"), toggle("invert", "Remove these columns instead")],
    outputLabel: "Selected columns", extension: "csv", mono: true,
    run: (t, v) => {
      const rows = needRows(t, v);
      const width = Math.max(...rows.map((r) => r.length));
      let cols = columnList(v.cols ?? "", on(v.header) ? rows[0] : null, width);
      if (on(v.invert)) cols = Array.from({ length: width }, (_, i) => i).filter((i) => !cols.includes(i));
      if (!cols.length) throw new Error("Name at least one column.");
      return csvOut(selectColumns(rows, cols), v, { stats: [{ label: "Columns", value: cols.length }] });
    },
  },
  "data.csv-filter": {
    input: csvInput,
    fields: [DELIM, HEADER, textF("col", "Column", "amount", "name, number or letter"),
      select("op", "Condition", [["gt", "is greater than"], ["gte", "is at least"], ["lt", "is less than"], ["lte", "is at most"], ["equals", "equals"], ["not-equals", "does not equal"], ["contains", "contains"], ["not-contains", "does not contain"], ["starts", "starts with"], ["ends", "ends with"], ["empty", "is empty"], ["not-empty", "is not empty"], ["regex", "matches regex"]]),
      textF("value", "Value", "1000"), toggle("case", "Ignore upper/lower case", true)],
    outputLabel: "Matching rows", extension: "csv", mono: true,
    run: (t, v) => {
      const rows = needRows(t, v);
      const col = columnIndex(v.col ?? "", on(v.header) ? rows[0] : null);
      if (col < 0) throw new Error(`Column “${v.col}” not found.`);
      const r = filterRows(rows, { header: on(v.header), col, op: v.op as FilterOp, value: v.value ?? "", ignoreCase: on(v.case) });
      return csvOut(r.rows, v, { stats: [{ label: "Matched", value: `${r.matched} of ${r.total}` }] });
    },
  },
  "data.csv-sorter": {
    input: csvInput,
    fields: [DELIM, HEADER, textF("col", "Sort by column", "amount", "name, number or letter"), select("mode", "Compare as", [["auto", "Detect"], ["number", "Numbers"], ["text", "Text (natural order)"]]), toggle("desc", "Largest / Z first")],
    outputLabel: "Sorted rows", extension: "csv", mono: true,
    run: (t, v) => {
      const rows = needRows(t, v);
      const col = columnIndex(v.col ?? "", on(v.header) ? rows[0] : null);
      if (col < 0) throw new Error(`Column “${v.col}” not found.`);
      return csvOut(sortRows(rows, { header: on(v.header), col, mode: v.mode as "auto", desc: on(v.desc) }), v, { note: "Empty cells always go last." });
    },
  },
  "data.csv-transpose": {
    input: csvInput,
    fields: [DELIM],
    outputLabel: "Transposed (rows ↔ columns)", extension: "csv", mono: true,
    run: (t, v) => {
      const out = transpose(needRows(t, v));
      return { output: writeCsv(out, outDelim(v)), stats: [{ label: "Rows", value: out.length }, { label: "Columns", value: out[0]?.length ?? 0 }] };
    },
  },
  "data.csv-profiler": {
    input: csvInput,
    fields: [DELIM, HEADER],
    run: (t, v) => {
      const rows = needRows(t, v);
      const p = profile(rows, on(v.header));
      const n = (x?: number) => (x === undefined ? "" : Number.isInteger(x) ? String(x) : x.toFixed(2));
      return {
        stats: [{ label: "Rows", value: rows.length - (on(v.header) ? 1 : 0) }, { label: "Columns", value: p.length }, { label: "Empty cells", value: p.reduce((s, c) => s + c.empty, 0) }],
        table: { caption: "Column summary", head: ["Column", "Type", "Filled", "Empty", "Unique", "Min", "Max", "Mean", "Most common"],
          rows: p.map((c) => [c.name, c.type, c.filled, c.empty, c.unique, c.min ?? "", c.max ?? "", n(c.mean), c.top.map(([k, x]) => `${k.length > 20 ? `${k.slice(0, 19)}…` : k} (${x})`).join(", ")]) },
      };
    },
  },
  "data.csv-to-sql": {
    input: csvInput,
    fields: [DELIM, HEADER, textF("table", "Table name", "customers"), select("dialect", "Database", [["postgres", "PostgreSQL"], ["mysql", "MySQL / MariaDB"], ["sqlite", "SQLite"], ["sqlserver", "SQL Server"], ["generic", "Standard SQL"]]), toggle("create", "Include CREATE TABLE", true), numF("batch", "Rows per INSERT", 100, 1, 10000)],
    outputLabel: "SQL", extension: "sql", mono: true,
    run: (t, v) => {
      const rows = needRows(t, v);
      return { output: csvToSql(rows, { table: v.table ?? "my_table", dialect: v.dialect as Dialect, header: on(v.header), create: on(v.create), batch: Number(v.batch) || 100 }), stats: [{ label: "Rows", value: rows.length - (on(v.header) ? 1 : 0) }], note: "Column types are guessed from the values; check them before running on a real database." };
    },
  },
  "developer.markdown-table": {
    input: { label: "CSV, tab-separated (from Excel) or an existing Markdown table", sample: "Plan\tPrice\tUsers\nFree\t0\t1\nTeam\t12.50\t10\nBusiness\t40\t100", mono: true },
    fields: [HEADER, select("align", "Alignment", [["auto", "Numbers right, text left"], ["left", "Left"], ["center", "Centre"], ["right", "Right"]]), toggle("pretty", "Line up the columns", true)],
    outputLabel: "Markdown table", extension: "md", mono: true,
    run: (t, v) => {
      const md = parseMarkdownTable(t);
      const rows = md ?? readCsv(t, "auto");
      if (!rows.length) throw new Error("Paste a table first.");
      return { output: toMarkdownTable(rows, { header: md ? true : on(v.header), align: v.align as "auto", pretty: on(v.pretty) }), note: md ? "Re-formatted your Markdown table." : undefined };
    },
  },
  "developer.json-diff": {
    input: { label: "Original JSON", sample: '{"name":"DailyUse","version":1,"tags":["tools","free"],"owner":{"city":"Pune"}}', mono: true },
    second: { label: "Changed JSON", sample: '{"name":"DailyUse","version":2,"tags":["tools","free","private"],"owner":{"city":"Mumbai","country":"IN"}}' },
    fields: [toggle("order", "Ignore the order of array items")],
    run: (t, v, s) => {
      const parse = (x: string, which: string) => { try { return JSON.parse(x); } catch (e) { throw new Error(`${which} JSON is not valid: ${(e as Error).message}`); } };
      if (!t.trim() || !s.trim()) return { note: "Paste both JSON documents." };
      const changes = jsonDiff(parse(t, "The original"), parse(s, "The changed"), { ignoreOrder: on(v.order) });
      const count = (k: string) => changes.filter((c) => c.kind === k).length;
      return {
        stats: [{ label: "Added", value: count("added") }, { label: "Removed", value: count("removed") }, { label: "Changed", value: count("changed") + count("type") }],
        table: changes.length ? { caption: "Differences", head: ["Path", "Change", "Before", "After"], rows: changes.slice(0, 1000).map((c) => [c.path, c.kind === "type" ? "type changed" : c.kind, c.kind === "added" ? "" : fmtVal(c.from), c.kind === "removed" ? "" : fmtVal(c.to)]) } : undefined,
        note: changes.length ? undefined : "The two documents are the same (key order is ignored).",
      };
    },
  },
  "developer.jsonpath-tester": {
    input: { label: "JSON", sample: '{"store":{"book":[{"title":"Sapiens","price":12.5,"tags":["history"]},{"title":"Dune","price":8.99,"tags":["sci-fi"]},{"title":"Atomic Habits","price":15}],"bicycle":{"color":"red","price":199}}}', mono: true },
    fields: [textF("path", "JSONPath", "$.store.book[?(@.price < 13)].title", "$..price")],
    outputLabel: "Matches (JSON)", mono: true, extension: "json",
    run: (t, v) => {
      let data: unknown;
      try { data = JSON.parse(t); } catch (e) { throw new Error(`The JSON is not valid: ${(e as Error).message}`); }
      const found = jsonPath(data, v.path || "$");
      return {
        output: JSON.stringify(found.map((f) => f.value), null, 2), stats: [{ label: "Matches", value: found.length }],
        table: found.length ? { caption: "Where each match is", head: ["Path", "Value"], rows: found.slice(0, 500).map((f) => [f.path, fmtVal(f.value)]) } : undefined,
        note: "Supports $, .key, ['key'], [0], [-1], [*], .., [start:end:step], [a,b] and filters like [?(@.price < 10 && @.tags)].",
      };
    },
  },
  "developer.gitignore-generator": {
    input: { label: "What is in your project? (names separated by commas or spaces)", sample: "node, nextjs, vscode, macos, windows, secrets" },
    fields: [toggle("comments", "Add section headings", true)],
    outputLabel: ".gitignore", extension: "gitignore", mono: true,
    run: (t, v) => {
      const asked = t.toLowerCase().split(/[\s,]+/).filter(Boolean);
      const known: string[] = [], unknown: string[] = [];
      for (const a of asked) { const k = GITIGNORE[a] ? a : GI_ALIASES[a]; if (k) { if (!known.includes(k)) known.push(k); } else unknown.push(a); }
      const seen = new Set<string>();
      const parts = known.map((k) => {
        const lines = GITIGNORE[k].filter((l) => !seen.has(l) && (seen.add(l), true));
        return lines.length ? `${on(v.comments) ? `# ${k}\n` : ""}${lines.join("\n")}` : "";
      }).filter(Boolean);
      return {
        output: parts.join("\n\n") + (parts.length ? "\n" : ""),
        note: `${unknown.length ? `Not recognised: ${unknown.join(", ")}. ` : ""}Available: ${Object.keys(GITIGNORE).join(", ")}.`,
      };
    },
  },
  "developer.env-checker": {
    input: { label: ".env file", sample: "# App\nDATABASE_URL=postgres://localhost:5432/app\nAPI_KEY=\"abc 123\"\nDEBUG=true\nDEBUG=false\nSECRET KEY=oops\nPORT=3000 # web port", mono: true },
    second: { label: ".env.example to compare with (optional)", sample: "DATABASE_URL=\nAPI_KEY=\nPORT=\nSENTRY_DSN=" },
    fields: [toggle("mask", "Hide values in the report", true)],
    run: (t, v, s) => {
      const env = parseEnv(t);
      const ex = s.trim() ? parseEnv(s) : null;
      const keys = new Set(env.entries.map((e) => e.key));
      const missing = ex ? ex.entries.filter((e) => !keys.has(e.key)).map((e) => e.key) : [];
      const extra = ex ? [...keys].filter((k) => !ex.entries.some((e) => e.key === k)) : [];
      const empty = env.entries.filter((e) => !e.value).map((e) => e.key);
      const show = (val: string) => (on(v.mask) ? (val ? `${"•".repeat(Math.min(8, val.length))} (${val.length})` : "(empty)") : val || "(empty)");
      const issues = [...env.problems, ...missing.map((k) => `${k} is in the example but missing here.`), ...extra.map((k) => `${k} is not in the example.`), ...empty.map((k) => `${k} is empty.`)];
      return {
        output: issues.length ? issues.join("\n") : "No problems found.",
        stats: [{ label: "Variables", value: keys.size }, { label: "Problems", value: issues.length }, ...(ex ? [{ label: "Missing vs example", value: missing.length }] : [])],
        table: { caption: "Variables", head: ["Line", "Name", "Value"], rows: env.entries.map((e) => [e.line, e.key, show(e.value)]) },
        note: "Checked in your browser; secrets never leave this page.",
      };
    },
  },
  "web-seo.sitemap-generator": {
    input: { label: "Page URLs or paths, one per line", sample: "/\n/about\n/blog/first-post\nhttps://example.com/contact\n/about#team" },
    fields: [textF("base", "Site address (for paths)", "https://example.com"), { id: "lastmod", label: "Last modified (optional)", kind: "date", default: "" },
      select("changefreq", "Change frequency", [["none", "Leave out"], ["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"], ["yearly", "Yearly"]]),
      select("priority", "Priority", [["none", "Leave out"], ["1.0", "1.0"], ["0.8", "0.8"], ["0.5", "0.5"], ["0.3", "0.3"]])],
    outputLabel: "sitemap.xml", extension: "xml", mono: true,
    run: (t, v) => {
      const r = buildSitemap(t.split(/\r?\n/), { base: v.base, lastmod: v.lastmod, changefreq: v.changefreq, priority: v.priority });
      return { output: r.xml, stats: [{ label: "URLs", value: r.count }], note: r.bad.length ? `Skipped (not valid web addresses): ${r.bad.join(", ")}` : "Duplicates and #fragments are removed. Upload it to your site root and add it in robots.txt and Search Console." };
    },
  },
};
