/** Batch N1 (2026-12-21): developer, security, text and study text-template tools. Merged by ./text.ts. */
import {
  branchName, buildQuery, cidrRange, conventionalCommit, doubledWords, ipv6Info, isoDate, linesToPairs, parseDate, parseGithubUrl, parseQuery,
  parseSubjects, passphrase, PASSPHRASE_WORDS, plusDays, rangeToCidrs, redact, REDACT_RULES, repeatedPhrases, requestSnippets, revisionDates,
  revisionIcs, smartQuotes, SR_PRESETS, stripHtml, studyPlan, visualizeWhitespace,
} from "@/engines/text/gaps";
import type { FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";

const textF = (id: string, label: string, def = "", placeholder?: string, width?: "full"): FieldDef => ({ id, label, kind: "text", default: def, placeholder, width });
const area = (id: string, label: string, def = "", rows = 4, placeholder?: string): FieldDef => ({ id, label, kind: "textarea", default: def, rows, placeholder, width: "full", mono: true });
const numF = (id: string, label: string, def: string, min: number, max: number): FieldDef => ({ id, label, kind: "number", default: def, min, max, step: 1 });
const toggle = (id: string, label: string, def = "false"): FieldDef => ({ id, label, kind: "toggle", default: def });
const dateF = (id: string, label: string, def = "today"): FieldDef => ({ id, label, kind: "date", default: def });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});

/* ---------- reference data ---------- */
const GIT: [string, string, string][] = [
  ["Setup", "git config --global user.name \"Your Name\"", "Set the name on your commits"],
  ["Setup", "git config --global user.email you@example.com", "Set the email on your commits"],
  ["Setup", "git config --global init.defaultBranch main", "New repositories start on main"],
  ["Start", "git init", "Turn the current folder into a repository"],
  ["Start", "git clone <url>", "Copy a remote repository to your computer"],
  ["Daily", "git status", "See changed, staged and untracked files"],
  ["Daily", "git add <file>", "Stage a file for the next commit"],
  ["Daily", "git add -p", "Stage changes hunk by hunk (review as you go)"],
  ["Daily", "git commit -m \"message\"", "Commit the staged changes"],
  ["Daily", "git commit --amend", "Change the last commit (message or content) before pushing"],
  ["Daily", "git diff", "Unstaged changes"],
  ["Daily", "git diff --staged", "Changes that will go into the next commit"],
  ["Daily", "git log --oneline --graph --all", "Compact history of every branch"],
  ["Daily", "git show <commit>", "What one commit changed"],
  ["Branches", "git branch", "List local branches"],
  ["Branches", "git switch -c <name>", "Create a branch and switch to it"],
  ["Branches", "git switch <name>", "Switch to an existing branch"],
  ["Branches", "git branch -d <name>", "Delete a merged branch (-D forces)"],
  ["Branches", "git branch -m <new>", "Rename the current branch"],
  ["Branches", "git merge <branch>", "Merge a branch into the current one"],
  ["Branches", "git rebase <branch>", "Replay your commits on top of another branch"],
  ["Branches", "git cherry-pick <commit>", "Copy one commit onto the current branch"],
  ["Remote", "git remote -v", "Show remote URLs"],
  ["Remote", "git remote add origin <url>", "Connect a remote"],
  ["Remote", "git fetch", "Download remote changes without merging"],
  ["Remote", "git pull --rebase", "Fetch and rebase your local commits on top"],
  ["Remote", "git push -u origin <branch>", "Push a new branch and track it"],
  ["Remote", "git push --force-with-lease", "Force-push safely (refuses if someone else pushed)"],
  ["Undo", "git restore <file>", "Discard unstaged changes to a file"],
  ["Undo", "git restore --staged <file>", "Unstage a file, keep the changes"],
  ["Undo", "git reset --soft HEAD~1", "Undo the last commit, keep its changes staged"],
  ["Undo", "git reset --hard HEAD~1", "Delete the last commit and its changes (careful)"],
  ["Undo", "git revert <commit>", "New commit that undoes an old one (safe after pushing)"],
  ["Undo", "git reflog", "Every position HEAD has been: find 'lost' commits"],
  ["Undo", "git clean -fdn", "Preview deleting untracked files (drop n to delete)"],
  ["Stash", "git stash", "Put uncommitted work aside"],
  ["Stash", "git stash pop", "Bring the last stash back"],
  ["Stash", "git stash list", "List stashes"],
  ["Inspect", "git blame <file>", "Who last changed each line"],
  ["Inspect", "git log -S \"text\"", "Commits that added or removed some text"],
  ["Inspect", "git bisect start", "Binary-search for the commit that broke something"],
  ["Tags", "git tag v1.0.0", "Tag the current commit"],
  ["Tags", "git push --tags", "Push tags to the remote"],
  ["Config", "git config --global alias.lg \"log --oneline --graph --all\"", "Make a shortcut (git lg)"],
  ["Config", "git config --global pull.rebase true", "Always rebase on pull"],
  ["Advanced", "git worktree add ../dir <branch>", "Check out a second branch in another folder"],
  ["Advanced", "git rebase -i HEAD~3", "Edit, squash or reorder the last 3 commits"],
  ["Advanced", "git submodule update --init --recursive", "Fetch submodules"],
  ["Advanced", "git sparse-checkout set <dir>", "Only check out part of a big repository"],
];

const HEADERS: [string, string, string][] = [
  ["Request", "Accept", "Formats the client wants back, e.g. application/json"],
  ["Request", "Accept-Language", "Preferred languages, e.g. hi-IN, en;q=0.8"],
  ["Request", "Accept-Encoding", "Compression the client understands: gzip, br, zstd"],
  ["Request", "Authorization", "Credentials: Bearer <token> or Basic <base64>"],
  ["Request", "Content-Type", "Format of the request body"],
  ["Request", "Cookie", "Cookies sent back to the server"],
  ["Request", "If-None-Match", "Send only if the ETag changed (gets 304 otherwise)"],
  ["Request", "If-Modified-Since", "Send only if changed since this date"],
  ["Request", "Origin", "Site that started the request (CORS)"],
  ["Request", "Referer", "Page the request came from"],
  ["Request", "User-Agent", "Browser or client name and version"],
  ["Request", "Range", "Ask for part of a file, e.g. bytes=0-1023"],
  ["Response", "Content-Type", "Format of the response body"],
  ["Response", "Content-Length", "Body size in bytes"],
  ["Response", "Content-Encoding", "Compression used: gzip, br"],
  ["Response", "Content-Disposition", "attachment; filename=\"x.pdf\" makes it a download"],
  ["Response", "Location", "Where to go next (redirects, created resources)"],
  ["Response", "Set-Cookie", "Store a cookie (add HttpOnly; Secure; SameSite)"],
  ["Response", "Retry-After", "Seconds to wait (429, 503)"],
  ["Response", "WWW-Authenticate", "How to authenticate (with 401)"],
  ["Caching", "Cache-Control", "max-age, no-store, no-cache, public, private, immutable"],
  ["Caching", "ETag", "Version fingerprint for conditional requests"],
  ["Caching", "Last-Modified", "When the resource last changed"],
  ["Caching", "Expires", "Old absolute expiry date (Cache-Control wins)"],
  ["Caching", "Vary", "Which request headers change the response (cache key)"],
  ["Caching", "Age", "Seconds the response has been in a shared cache"],
  ["CORS", "Access-Control-Allow-Origin", "Which origins may read the response"],
  ["CORS", "Access-Control-Allow-Methods", "Allowed methods for preflight"],
  ["CORS", "Access-Control-Allow-Headers", "Allowed request headers for preflight"],
  ["CORS", "Access-Control-Allow-Credentials", "true lets cookies be sent cross-origin"],
  ["CORS", "Access-Control-Max-Age", "How long to cache a preflight"],
  ["Security", "Content-Security-Policy", "Which sources may load scripts, styles, images, connections"],
  ["Security", "Strict-Transport-Security", "Always use HTTPS (HSTS), e.g. max-age=63072000; includeSubDomains"],
  ["Security", "X-Content-Type-Options", "nosniff: don't guess the content type"],
  ["Security", "X-Frame-Options", "DENY or SAMEORIGIN (older; CSP frame-ancestors is newer)"],
  ["Security", "Referrer-Policy", "How much referrer to send, e.g. strict-origin-when-cross-origin"],
  ["Security", "Permissions-Policy", "Turn off camera, microphone, geolocation and more"],
  ["Security", "Cross-Origin-Opener-Policy", "same-origin isolates your window from popups"],
  ["Security", "Cross-Origin-Embedder-Policy", "require-corp: needed for SharedArrayBuffer"],
  ["Other", "Connection", "keep-alive or close (HTTP/1.1)"],
  ["Other", "Host", "Domain the request is for"],
  ["Other", "Link", "Preload hints, pagination links"],
  ["Other", "Server-Timing", "Server performance timings visible in DevTools"],
  ["Other", "Alt-Svc", "Advertise HTTP/3 on another port"],
];

/* ---------- mock data ---------- */
const FIRST = "Aarav Aditi Ananya Arjun Diya Ishaan Kabir Meera Rohan Saanvi Vihaan Zara Liam Olivia Noah Emma Mateo Sofia Lucas Mia Yuki Hana Omar Layla Chen Wei Amara Kofi Elena Ivan".split(" ");
const LAST = "Sharma Patel Reddy Iyer Khan Singh Das Nair Gupta Mehta Smith Johnson Garcia Müller Rossi Silva Tanaka Kim Nguyen Okafor Mensah Ivanova Haddad Cohen".split(" ");
const CITY = ["Mumbai", "Delhi", "Bengaluru", "Chennai", "Kolkata", "Pune", "Hyderabad", "Jaipur", "London", "New York", "Toronto", "Sydney", "Berlin", "Paris", "Tokyo", "Singapore", "Dubai", "Nairobi", "São Paulo", "Mexico City"];
const COMPANY = ["Acme", "Globex", "Initech", "Umbrella", "Stark", "Wayne", "Hooli", "Vandelay", "Soylent", "Tyrell"];
const SUFFIX = ["Ltd", "Pvt Ltd", "Inc", "LLC", "GmbH", "Co"];
const WORD = "alpha beta river stone cloud green quick bright silver ocean paper garden swift calm north light forest echo".split(" ");

function makeRandom(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}

export function mockValue(type: string, r: () => number, row: number, ctx: Record<string, string>): string | number | boolean {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const [t, arg = ""] = type.split("(");
  const [lo, hi] = arg.replace(")", "").split("-").map(Number);
  const first = ctx.first ?? (ctx.first = pick(FIRST));
  const last = ctx.last ?? (ctx.last = pick(LAST));
  switch (t.trim().toLowerCase()) {
    case "id": return row + 1;
    case "uuid": return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const v = Math.floor(r() * 16); return (c === "x" ? v : (v & 3) | 8).toString(16); });
    case "first": case "firstname": return first;
    case "last": case "lastname": return last;
    case "name": case "fullname": return `${first} ${last}`;
    case "email": return `${first}.${last}${Math.floor(r() * 90 + 10)}@example.com`.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    case "phone": return `+91 ${Math.floor(r() * 4 + 6)}${String(Math.floor(r() * 1e9)).padStart(9, "0")}`;
    case "city": return pick(CITY);
    case "company": return `${pick(COMPANY)} ${pick(SUFFIX)}`;
    case "int": case "number": { const a = Number.isFinite(lo) ? lo : 1, b = Number.isFinite(hi) ? hi : 100; return Math.floor(a + r() * (b - a + 1)); }
    case "float": case "price": { const a = Number.isFinite(lo) ? lo : 0, b = Number.isFinite(hi) ? hi : 1000; return +(a + r() * (b - a)).toFixed(2); }
    case "bool": case "boolean": return r() < 0.5;
    case "date": return isoDate(new Date(2020, 0, 1 + Math.floor(r() * 365 * 6)));
    case "word": return pick(WORD);
    case "sentence": return Array.from({ length: 6 + Math.floor(r() * 6) }, () => pick(WORD)).join(" ").replace(/^./, (c) => c.toUpperCase()) + ".";
    case "status": return pick(["active", "pending", "inactive"]);
    default: return pick(WORD);
  }
}

const csvCell = (v: unknown) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const sqlVal = (v: unknown) => (typeof v === "number" ? String(v) : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : `'${String(v).replace(/'/g, "''")}'`);

export const TEXT_CONFIGS_10: Record<string, TextConfig> = {
  "developer.query-string-parser": {
    input: { label: "URL or query string", placeholder: "https://example.com/search?q=shoes&size=9&utm_source=x", sample: "https://shop.example.com/search?q=running+shoes&size=9&color=blue%20%26%20white&utm_source=newsletter&utm_medium=email#reviews", mono: true },
    fields: [area("set", "Add or change parameters (key=value per line; key= removes)", "", 3, "page=2\nutm_source="), toggle("sort", "Sort parameters A–Z"), toggle("dropUtm", "Remove tracking (utm_*, fbclid, gclid)")],
    outputLabel: "Rebuilt URL",
    mono: true,
    run: (text, v) => {
      let pairs = parseQuery(text);
      for (const [k, val] of linesToPairs(v.set ?? "")) { pairs = pairs.filter(([pk]) => pk !== k); if (val !== "") pairs.push([k, val]); }
      if (v.dropUtm === "true") pairs = pairs.filter(([k]) => !/^(utm_|fbclid$|gclid$|msclkid$|mc_eid$|igshid$)/i.test(k));
      if (v.sort === "true") pairs.sort((a, b) => a[0].localeCompare(b[0]));
      const base = text.trim().includes("?") || /^https?:/.test(text.trim()) ? text.trim().split("#")[0] : "";
      const hash = text.includes("#") ? `#${text.split("#").slice(1).join("#")}` : "";
      return {
        output: buildQuery(pairs, base) + hash,
        stats: [{ label: "Parameters", value: pairs.length }, { label: "Duplicated keys", value: pairs.length - new Set(pairs.map(([k]) => k)).size }],
        table: { head: ["#", "Key", "Value (decoded)", "Encoded"], rows: pairs.map(([k, val], i) => [i + 1, k, val, encodeURIComponent(val)]) },
        note: "Values are decoded (+ and %20 become spaces) and encoded again with encodeURIComponent when the URL is rebuilt.",
      };
    },
  },
  "developer.request-snippet-generator": {
    input: null,
    fields: [select("method", "Method", ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"].map((m): [string, string] => [m, m]), "POST"), seg("to", "Show", [["all", "All"], ["curl", "curl"], ["fetch", "fetch"], ["axios", "axios"], ["python", "Python"], ["httpie", "HTTPie"]]), textF("url", "URL", "https://api.example.com/v1/users", undefined, "full"), area("headers", "Headers (Name: value per line)", "Authorization: Bearer YOUR_TOKEN\nAccept: application/json", 3), area("body", "Body", "{\n  \"name\": \"Asha\",\n  \"role\": \"admin\"\n}", 5), toggle("json", "Body is JSON", "true")],
    outputLabel: "Code",
    mono: true,
    run: (_t, v) => {
      if (!/^https?:\/\//.test(v.url ?? "")) return { error: "Enter a URL starting with http:// or https://" };
      if (v.json === "true" && v.body?.trim()) { try { JSON.parse(v.body); } catch { return { error: "The body isn't valid JSON. Fix it or switch off “Body is JSON”." }; } }
      const s = requestSnippets({ method: v.method ?? "GET", url: v.url ?? "", headers: linesToPairs(v.headers ?? "", ":"), body: v.body ?? "", json: v.json === "true" });
      const names: Record<string, string> = { curl: "curl (bash)", fetch: "JavaScript fetch", axios: "axios", python: "Python requests", httpie: "HTTPie" };
      const keys = v.to && v.to !== "all" ? [v.to] : Object.keys(names);
      return { output: keys.map((k) => (keys.length > 1 ? `# ${names[k]}\n${s[k as keyof typeof s]}` : s[k as keyof typeof s])).join("\n\n"), note: "Nothing is sent: the request is only written out. Replace YOUR_TOKEN before running it." };
    },
  },
  "developer.conventional-commit": {
    input: null,
    fields: [select("type", "Type", [["feat", "feat: a new feature"], ["fix", "fix: a bug fix"], ["docs", "docs: documentation"], ["style", "style: formatting only"], ["refactor", "refactor: no behaviour change"], ["perf", "perf: faster"], ["test", "test: tests"], ["build", "build: build system / deps"], ["ci", "ci: CI config"], ["chore", "chore: other"], ["revert", "revert: undo a commit"]]), textF("scope", "Scope (optional)", "auth", "api, ui, auth"), textF("subject", "Short description", "add password reset by email", undefined, "full"), area("body", "Why (body, optional)", "", 3, "Explain what and why, not how."), textF("breaking", "Breaking change (optional)", "", "e.g. tokens now expire after 1 hour", "full"), textF("issues", "Closes issues (optional)", "", "#42, JIRA-12")],
    outputLabel: "Commit message",
    mono: true,
    run: (_t, v) => {
      if (!v.subject?.trim()) return { error: "Write a short description." };
      const c = conventionalCommit({ type: v.type ?? "feat", scope: v.scope, subject: v.subject, body: v.body, breaking: v.breaking, issues: v.issues });
      const bump = v.breaking?.trim() ? "major" : v.type === "feat" ? "minor" : ["fix", "perf"].includes(v.type ?? "") ? "patch" : "none";
      return { output: c.message, stats: [{ label: "Header length", value: c.message.split("\n")[0].length }, { label: "Semantic version bump", value: bump }], note: c.warnings.length ? c.warnings.join(" ") : "Follows Conventional Commits 1.0. Paste into git commit (or git commit -F file)." };
    },
  },
  "developer.git-branch-name": {
    input: { label: "Task or ticket titles (one per line)", placeholder: "Fix login error on Safari", sample: "Fix login button not working on Safari\nAdd dark mode to settings page\nUpdate README with install steps" },
    fields: [select("prefix", "Prefix", [["auto", "Auto (from the words)"], ["feature", "feature/"], ["fix", "fix/"], ["chore", "chore/"], ["docs", "docs/"], ["hotfix", "hotfix/"], ["", "None"]]), textF("ticket", "Ticket ID (optional)", "", "PROJ-123"), numF("max", "Max length of the slug", "40", 10, 80), seg("sep", "Separator", [["-", "kebab-case"], ["_", "snake_case"]])],
    outputLabel: "Branch names",
    mono: true,
    run: (text, v) => {
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const auto = (t: string) => (/\b(fix|bug|error|crash|broken|not working|issue)\b/i.test(t) ? "fix" : /\b(doc|docs|readme|guide)\b/i.test(t) ? "docs" : /\b(update|upgrade|bump|clean|refactor|rename)\b/i.test(t) ? "chore" : "feature");
      const out = lines.map((l) => branchName(l, { prefix: v.prefix === "auto" ? auto(l) : v.prefix, ticket: v.ticket, max: Number(v.max) || 40, sep: v.sep || "-" }));
      return { output: out.join("\n"), table: { head: ["Title", "Branch", "Command"], rows: lines.map((l, i) => [l, out[i], `git switch -c ${out[i]}`]) } };
    },
  },
  "developer.github-url-parser": {
    input: { label: "GitHub link", placeholder: "https://github.com/owner/repo/blob/main/src/index.ts", sample: "https://github.com/vercel/next.js/blob/canary/packages/next/package.json", mono: true },
    outputLabel: "Raw file link",
    mono: true,
    run: (text) => {
      const r = parseGithubUrl(text);
      if (!r) return { error: "That isn't a github.com or raw.githubusercontent.com link." };
      return { output: r["Raw file"] ?? r.Repository, table: { head: ["Item", "Value"], rows: Object.entries(r).map(([k, val]) => [k, val]) }, note: "Raw links serve the file itself (for curl, scripts and imports). The jsDelivr link is a free CDN mirror of public repositories." };
    },
  },
  "developer.ipv6-calculator": {
    input: { label: "IPv6 address (optional /prefix)", placeholder: "2001:db8::1/64", sample: "2001:db8:0:0:0:ff00:42:8329/64", mono: true },
    outputLabel: "Compressed",
    mono: true,
    run: (text) => {
      const i = ipv6Info(text);
      if (!i) return { error: "That isn't a valid IPv6 address. Use 8 groups of hex digits; :: may replace one run of zero groups." };
      const rows: (string | number)[][] = [["Full (expanded)", i.full], ["Compressed (RFC 5952)", i.short], ["Type", i.type], ["Reverse DNS (PTR)", i.reverse], ["Binary", i.binary]];
      if (i.prefix !== null) rows.push(["Prefix", `/${i.prefix}`], ["Addresses in the network", i.prefix >= 64 ? `2^${128 - i.prefix} = ${(BigInt(2) ** BigInt(128 - i.prefix)).toLocaleString("en-US")}` : `2^${128 - i.prefix}`], ["/64 subnets inside", i.prefix <= 64 ? `2^${64 - i.prefix}` : "—"]);
      return { output: i.short, stats: [{ label: "Type", value: i.type }], table: { head: ["Item", "Value"], rows } };
    },
  },
  "developer.ip-range-to-cidr": {
    input: null,
    fields: [seg("mode", "Convert", [["range", "Range → CIDR"], ["cidr", "CIDR → range"]]), textF("start", "First IP", "192.168.1.10"), textF("end", "Last IP", "192.168.1.200"), textF("cidr", "CIDR blocks (comma or space separated)", "10.0.0.0/22, 172.16.5.0/28", undefined, "full")],
    outputLabel: "Result",
    mono: true,
    run: (_t, v) => {
      if (v.mode === "cidr") {
        const list = (v.cidr ?? "").split(/[\s,]+/).filter(Boolean).map((c) => [c, cidrRange(c)] as const);
        if (!list.length || list.some(([, r]) => !r)) return { error: "Enter CIDR blocks like 10.0.0.0/24." };
        return { output: list.map(([c, r]) => `${c}: ${r!.first} – ${r!.last}`).join("\n"), table: { head: ["CIDR", "First", "Last", "Addresses"], rows: list.map(([c, r]) => [c, r!.first, r!.last, r!.count.toLocaleString("en-US")]) } };
      }
      const blocks = rangeToCidrs(v.start ?? "", v.end ?? "");
      if (!blocks) return { error: "Enter two IPv4 addresses with the first one lower." };
      return { output: blocks.join("\n"), stats: [{ label: "CIDR blocks", value: blocks.length }], table: { head: ["CIDR", "First", "Last", "Addresses"], rows: blocks.map((b) => { const r = cidrRange(b)!; return [b, r.first, r.last, r.count]; }) }, note: "The smallest set of blocks that covers exactly this range, for firewall rules, allow-lists and cloud security groups." };
    },
  },
  "security.passphrase-generator": {
    input: null,
    fields: [numF("n", "Words", "5", 3, 12), select("sep", "Separator", [["-", "Hyphen (-)"], [" ", "Space"], [".", "Dot (.)"], ["_", "Underscore (_)"], ["", "None"]]), toggle("cap", "Capitalise words", "true"), toggle("num", "Add a digit", "true"), numF("count", "How many", "5", 1, 20)],
    outputLabel: "Passphrases",
    mono: true,
    regenerate: true,
    run: (_t, v) => {
      const list = Array.from({ length: Math.max(1, Math.min(20, Number(v.count) || 5)) }, () => passphrase(Number(v.n) || 5, { sep: v.sep ?? "-", capitalize: v.cap === "true", number: v.num === "true" }));
      const bits = list[0].bits;
      const years = 2 ** bits / 1e10 / 2 / 31_557_600;
      return {
        output: list.map((p) => p.phrase).join("\n"),
        stats: [{ label: "Strength", value: `${bits.toFixed(0)} bits` }, { label: "Word list", value: `${PASSPHRASE_WORDS.length} words` }, { label: "Offline guessing at 10 billion/s", value: years > 1e6 ? "millions of years" : years > 1 ? `${years.toFixed(0)} years` : "under a year — add words" }],
        meter: { score: bits >= 80 ? 4 : bits >= 64 ? 3 : bits >= 50 ? 2 : 1, label: bits >= 64 ? "Strong" : "OK for low-value accounts" },
        note: "Words are picked with crypto.getRandomValues (no bias) in your browser. Strength assumes the attacker knows the word list; it comes from the randomness, not from the words being secret.",
      };
    },
  },
  "security.text-redactor": {
    input: { label: "Text to redact", placeholder: "Paste an email, chat, log or document…", sample: "Hi team, customer Priya Sharma (priya.sharma@example.com, +91 98765 43210) paid with card 4111 1111 1111 1111.\nPAN ABCDE1234F, Aadhaar 2345 6789 0123. Server 10.24.8.17 logged it at https://admin.example.com/orders/88." },
    fields: [...REDACT_RULES.map((r) => toggle(r.id, r.label, r.id === "url" || r.id === "ip" ? "false" : "true")), seg("style", "Replace with", [["block", "█████"], ["label", "[EMAIL]"], ["mask", "Keep last 4"]]), textF("words", "Also hide these words (comma separated)", "Priya Sharma", "names, company, project", "full")],
    outputLabel: "Redacted text",
    run: (text, v) => {
      const r = redact(text, REDACT_RULES.filter((x) => v[x.id] === "true").map((x) => x.id), (v.style as "block" | "label" | "mask") || "block", (v.words ?? "").split(","));
      const total = Object.values(r.counts).reduce((a, b) => a + b, 0);
      return { output: r.text, stats: [{ label: "Items hidden", value: total }, ...Object.entries(r.counts).map(([label, value]) => ({ label, value }))], note: "Pattern matching can miss unusual formats, so read the result before you share it. Nothing leaves your browser." };
    },
  },
  "text.repeated-phrase-finder": {
    input: { label: "Text", placeholder: "Paste an essay, article or script…", sample: "In this essay I will explain why climate change matters. Climate change matters because it affects food, water and health. In this essay I will also show what we can do. What we can do is reduce waste, and what we can do at home is save energy." },
    fields: [numF("n", "Phrase length (words)", "3", 2, 8), numF("min", "Shown when used at least", "2", 2, 20)],
    run: (text, v) => {
      const list = repeatedPhrases(text, Number(v.n) || 3, Number(v.min) || 2);
      return { stats: [{ label: "Repeated phrases", value: list.length }], table: { head: ["Phrase", "Times"], rows: list.slice(0, 200).map((p) => [p.phrase, p.count]) }, note: list.length ? "Repeated phrases make writing feel padded. Keep key terms; vary the rest." : "No phrase of that length repeats. Try a shorter length." };
    },
  },
  "text.duplicate-word-finder": {
    input: { label: "Text", placeholder: "Paste text to check for “the the” mistakes…", sample: "Thank you for the the quick reply.\nI will send the report by by Friday, and and the slides too." },
    fields: [toggle("fix", "Fix them in the output", "true")],
    outputLabel: "Text",
    run: (text, v) => {
      const list = doubledWords(text);
      return { output: v.fix === "true" ? text.replace(/\b(\p{L}+)(\s+)\1\b/giu, "$1") : text, stats: [{ label: "Doubled words", value: list.length }], table: { head: ["Line", "Word"], rows: list.map((d) => [d.line, `${d.word} ${d.word}`]) }, note: list.length ? "Some doubles are correct (“had had”, “that that”); check each before sending." : "No accidental doubled words found." };
    },
  },
  "text.strip-html": {
    input: { label: "HTML", placeholder: "<p>Paste HTML…</p>", sample: "<h1>Welcome</h1><p>Read our <a href=\"https://example.com/guide\">guide</a> &amp; FAQ.</p><ul><li>Fast</li><li>Free</li></ul><script>track()</script>", mono: true },
    fields: [toggle("links", "Keep link URLs in brackets"), toggle("breaks", "Keep paragraphs and list bullets", "true")],
    outputLabel: "Plain text",
    run: (text, v) => { const out = stripHtml(text, v.links === "true", v.breaks !== "false"); return { output: out, stats: [{ label: "Characters before", value: text.length }, { label: "After", value: out.length }], note: "Scripts, styles and comments are removed with their content; entities like &amp; are decoded." }; },
  },
  "text.smart-quotes": {
    input: { label: "Text", placeholder: "Paste text…", sample: "She said, \"It's Rohan's book -- not mine...\"\n'Quoted' text and 90's music." },
    fields: [seg("to", "Convert to", [["curly", "Curly “typographic”"], ["straight", "Straight \"plain\""]])],
    outputLabel: "Converted text",
    run: (text, v) => { const out = smartQuotes(text, v.to === "straight" ? "straight" : "curly"); return { output: out, note: v.to === "straight" ? "Straight quotes are safest for code, CSV and forms." : "Curly quotes, apostrophes, ellipses (…) and em dashes (—) for print and publishing. Check abbreviations like ’90s." }; },
  },
  "text.whitespace-visualizer": {
    input: { label: "Text", placeholder: "Paste text with odd spacing…", sample: "name\tage \nAsha  31\u00a0\nRavi\u200b 28\r\n", mono: true },
    outputLabel: "Visible whitespace",
    mono: true,
    run: (text) => { const r = visualizeWhitespace(text); return { output: r.out, stats: Object.entries(r.counts).map(([label, value]) => ({ label, value })), note: "· space, → tab, ⍽ non-breaking space, ¶ line break, ␍ carriage return (Windows), ⟦U+200B⟧ invisible characters." }; },
  },
  "developer.git-cheat-sheet": {
    input: null,
    fields: [textF("q", "Search", "", "undo, branch, stash, push…", "full")],
    run: (_t, v) => {
      const q = (v.q ?? "").toLowerCase().trim();
      const rows = GIT.filter((g) => !q || g.join(" ").toLowerCase().includes(q));
      return { stats: [{ label: "Commands", value: rows.length }], table: { head: ["Topic", "Command", "What it does"], rows }, note: rows.length ? "Angle brackets <…> are placeholders. Commands marked careful delete work; check git status first." : "Nothing matches. Try ‘undo’, ‘branch’ or ‘remote’." };
    },
  },
  "developer.http-headers-reference": {
    input: null,
    fields: [textF("q", "Search", "", "cache, cors, cookie, security…", "full")],
    run: (_t, v) => {
      const q = (v.q ?? "").toLowerCase().trim();
      const rows = HEADERS.filter((h) => !q || h.join(" ").toLowerCase().includes(q));
      return { stats: [{ label: "Headers", value: rows.length }], table: { head: ["Group", "Header", "Meaning"], rows } };
    },
  },
  "developer.mock-data-generator": {
    input: null,
    fields: [area("cols", "Columns (name: type per line)", "id: id\nname: name\nemail: email\ncity: city\nage: int(18-65)\nsalary: float(20000-150000)\njoined: date\nactive: bool", 6), numF("rows", "Rows", "10", 1, 1000), seg("fmt", "Format", [["json", "JSON"], ["csv", "CSV"], ["sql", "SQL INSERT"]]), textF("table", "SQL table name", "users")],
    outputLabel: "Mock data",
    mono: true,
    regenerate: true,
    run: (_t, v) => {
      const cols = linesToPairs(v.cols ?? "", ":").map(([k, t]) => [k, t || "word"] as const);
      if (!cols.length) return { error: "Add at least one column, like “name: name”." };
      const r = makeRandom(Math.floor(Math.random() * 2 ** 31));
      const n = Math.max(1, Math.min(1000, Number(v.rows) || 10));
      const rows = Array.from({ length: n }, (_, i) => { const ctx: Record<string, string> = {}; return Object.fromEntries(cols.map(([k, t]) => [k, mockValue(t, r, i, ctx)])); });
      const fmt = v.fmt || "json";
      const out = fmt === "csv" ? [cols.map(([k]) => csvCell(k)).join(","), ...rows.map((row) => cols.map(([k]) => csvCell(row[k])).join(","))].join("\n")
        : fmt === "sql" ? rows.map((row) => `INSERT INTO ${(v.table || "users").replace(/[^\w.]/g, "")} (${cols.map(([k]) => k).join(", ")}) VALUES (${cols.map(([k]) => sqlVal(row[k])).join(", ")});`).join("\n")
        : JSON.stringify(rows, null, 2);
      return { output: out, extension: fmt, stats: [{ label: "Rows", value: n }, { label: "Columns", value: cols.length }], note: "Types: id, uuid, name, first, last, email, phone, city, company, int(min-max), float(min-max), date, bool, word, sentence, status. All data is made up." };
    },
  },
  "education.study-planner": {
    input: null,
    fields: [dateF("start", "Start date"), dateF("exam", "Exam date", "today+60"), area("subjects", "Subjects (one per line; add a number for weight)", "Physics 3\nChemistry 2\nMaths 3\nEnglish 1", 5), numF("hours", "Study hours a day", "6", 1, 16), numF("slots", "Subjects per day", "2", 1, 4), select("rest", "Weekly rest day", [["0", "Sunday"], ["6", "Saturday"], ["5", "Friday"], ["none", "No rest day"]]), numF("rev", "Revision days before the exam", "10", 0, 60), numF("mock", "Mock test every (study days, 0 = off)", "7", 0, 30)],
    outputLabel: "Study plan",
    extension: "txt",
    run: (_t, v) => {
      const start = parseDate(v.start ?? ""), exam = parseDate(v.exam ?? "");
      if (!start || !exam) return { note: "Pick the start date and your exam date." };
      if (exam <= start) return { error: "The exam date must be after the start date." };
      const subjects = parseSubjects(v.subjects ?? "");
      if (!subjects.length) return { error: "Add at least one subject." };
      const days = studyPlan({ start, exam, subjects, hoursPerDay: Number(v.hours) || 6, slots: Number(v.slots) || 2, restDay: v.rest === "none" ? null : Number(v.rest), revisionDays: Number(v.rev) || 0, mockEvery: Number(v.mock) || 0 });
      const hoursBy = new Map<string, number>();
      for (const d of days) for (const it of d.items) { const m = it.match(/^(.*) \(([\d.]+) h\)$/); if (m) hoursBy.set(m[1], (hoursBy.get(m[1]) ?? 0) + Number(m[2])); }
      const label = { study: "Study", revision: "Revision", rest: "Rest", mock: "Study + mock" } as const;
      return {
        output: [`STUDY PLAN — exam on ${isoDate(exam)}`, "", ...days.map((d) => `${d.date} ${d.weekday}  ${label[d.kind].padEnd(12)} ${d.items.join(" · ") || "Rest and recharge"}`)].join("\n"),
        stats: [{ label: "Days left", value: days.length }, { label: "Study days", value: days.filter((d) => d.kind === "study" || d.kind === "mock").length }, { label: "Revision days", value: days.filter((d) => d.kind === "revision").length }, ...[...hoursBy].map(([s, h]) => ({ label: `${s} hours`, value: Math.round(h) }))],
        table: { head: ["Date", "Day", "Type", "Plan"], rows: days.map((d) => [d.date, d.weekday, label[d.kind], d.items.join(" · ") || "Rest"]) },
        note: "Subjects with a higher number get more sessions, spread out so you see each one often. Download the plan or print the page; move days around as life happens.",
      };
    },
  },
  "education.revision-scheduler": {
    input: { label: "Topics (one per line; add “| YYYY-MM-DD” if learned on another day)", placeholder: "Thermodynamics\nOrganic reactions | 2026-12-18", sample: "Indian Polity: Fundamental Rights\nModern History: 1857 revolt\nEconomy: Inflation basics" },
    fields: [dateF("learned", "Learned on (default for topics without a date)"), select("preset", "Intervals", [["classic", "Classic: 1, 3, 7, 14, 30, 60 days"], ["exam", "Exam soon: 1, 2, 4, 7, 12, 20 days"], ["long", "Long-term: 1, 7, 16, 35, 70, 140 days"], ["custom", "Custom"]]), textF("custom", "Custom gaps (days, comma separated)", "1, 4, 10, 21", undefined, "full")],
    outputLabel: "Calendar file (.ics) — import into Google Calendar, Outlook or your phone",
    extension: "ics",
    mono: true,
    run: (text, v) => {
      const base = parseDate(v.learned ?? "");
      if (!base) return { note: "Pick the date you learned the topics." };
      const gaps = v.preset === "custom" ? (v.custom ?? "").split(/[\s,]+/).map(Number).filter((n) => n > 0 && n < 1000) : SR_PRESETS[v.preset ?? "classic"] ?? SR_PRESETS.classic;
      if (!gaps.length) return { error: "Enter at least one gap in days, e.g. 1, 3, 7." };
      const topics = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const [name, d] = l.split("|").map((s) => s.trim()); return { name, date: (d && parseDate(d)) || base }; });
      const items = topics.flatMap((t) => revisionDates(t.date, gaps).map((date, i) => ({ topic: t.name, date, round: i + 1 }))).sort((a, b) => a.date.getTime() - b.date.getTime());
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const due = items.filter((i) => i.date.getTime() <= today.getTime() && i.date.getTime() > plusDays(today, -1).getTime()).length;
      return {
        output: revisionIcs(items),
        stats: [{ label: "Topics", value: topics.length }, { label: "Revision sessions", value: items.length }, { label: "Due today", value: due }, { label: "Last revision", value: items.length ? isoDate(items[items.length - 1].date) : "—" }],
        table: { head: ["Date", "Topic", "Round"], rows: items.map((i) => [isoDate(i.date), i.topic, i.round]) },
        note: "Spaced repetition: each review comes just before you would forget, so the gaps grow. Download the .ics to get reminders at 9 am on each day, even with this site closed.",
      };
    },
  },
};

/* Batch N4 (2026-12-22): list and line helpers, Indian-language digits. Merged by ./text.ts. */
const DIGIT_BASES: Record<string, [string, number]> = {
  western: ["Western 0123456789", 0x30], devanagari: ["Devanagari (Hindi, Marathi, Nepali) ०१२", 0x966], bengali: ["Bengali / Assamese ০১২", 0x9e6], gurmukhi: ["Gurmukhi (Punjabi) ੦੧੨", 0xa66],
  gujarati: ["Gujarati ૦૧૨", 0xae6], odia: ["Odia ୦୧୨", 0xb66], tamil: ["Tamil ௦௧௨", 0xbe6], telugu: ["Telugu ౦౧౨", 0xc66], kannada: ["Kannada ೦೧೨", 0xce6],
  malayalam: ["Malayalam ൦൧൨", 0xd66], arabic: ["Arabic-Indic ٠١٢", 0x660], urdu: ["Urdu / Persian ۰۱۲", 0x6f0],
};
/** Rewrites every decimal digit (any of the scripts above) in the target script. */
export function convertDigits(text: string, to: string): { out: string; changed: number } {
  const base = (DIGIT_BASES[to] ?? DIGIT_BASES.western)[1];
  const starts = Object.values(DIGIT_BASES).map(([, b]) => b);
  let changed = 0;
  const out = Array.from(text).map((ch) => {
    const cp = ch.codePointAt(0)!;
    const s = starts.find((b) => cp >= b && cp <= b + 9);
    if (s === undefined) return ch;
    const r = String.fromCodePoint(base + cp - s);
    if (r !== ch) changed++;
    return r;
  }).join("");
  return { out, changed };
}

/** Joins lines into a list: plain, quoted, SQL IN (...), JSON array; or splits a list back into lines. */
export function listConvert(text: string, o: { mode: string; quote: string; sep: string; trim: boolean; unique: boolean; skipEmpty: boolean }): string {
  if (o.mode === "split") {
    return text.replace(/^\s*[[(]|[\])]\s*;?\s*$/g, "").split(o.sep === " " ? /\s+/ : /[,;|\t\r\n]+/).map((x) => (o.trim ? x.trim() : x)).map((x) => x.replace(/^(["'`])(.*)\1$/, "$2")).filter((x) => !o.skipEmpty || x.trim()).join("\n");
  }
  let items = text.split(/\r?\n/).map((x) => (o.trim ? x.trim() : x));
  if (o.skipEmpty) items = items.filter((x) => x.trim());
  if (o.unique) items = [...new Set(items)];
  const q = o.mode === "json" ? '"' : o.mode === "sql" ? "'" : o.quote;
  const esc = (x: string) => (q === '"' ? x.replace(/\\/g, "\\\\").replace(/"/g, '\\"') : q === "'" ? x.replace(/'/g, "''") : x);
  const parts = items.map((x) => `${q}${esc(x)}${q}`);
  if (o.mode === "json") return `[${parts.join(", ")}]`;
  if (o.mode === "sql") return `(${parts.join(", ")})`;
  return parts.join(o.sep === "\\n" ? "\n" : o.sep);
}

export const TEXT_CONFIGS_N4: Record<string, TextConfig> = {
  "text.add-prefix-suffix": {
    input: { label: "Lines", placeholder: "One item per line…", sample: "apple\nbanana\n\ncherry" },
    fields: [textF("prefix", "Add before each line", "- ", "e.g. - or {n}. "), textF("suffix", "Add after each line", "", "e.g. , or ;"), toggle("skip", "Skip empty lines", "true"), numF("start", "Start {n} at", "1", -100000, 1000000)],
    outputLabel: "Result",
    run: (text, v) => {
      let n = Number(v.start) || 1, count = 0;
      const out = text.split(/\r?\n/).map((l) => {
        if (v.skip !== "false" && !l.trim()) return l;
        const r = `${(v.prefix ?? "").replace(/\{n\}/g, String(n))}${l}${(v.suffix ?? "").replace(/\{n\}/g, String(n))}`;
        n++; count++;
        return r;
      }).join("\n");
      return { output: out, stats: [{ label: "Lines changed", value: count }], note: "Use {n} in the prefix or suffix for a running number, e.g. “{n}. ” or “Q{n}: ”." };
    },
  },
  "text.list-to-comma": {
    input: { label: "List", placeholder: "One item per line, or a comma list to split…", sample: "Mumbai\nDelhi\nBengaluru\nDelhi\nChennai" },
    fields: [select("mode", "Convert to", [["join", "Comma-separated (join lines)"], ["sql", "SQL IN ('a', 'b')"], ["json", "JSON array [\"a\", \"b\"]"], ["split", "Lines (split a list)"]]), select("quote", "Quote each item", [["", "No quotes"], ["\"", "Double \""], ["'", "Single '"], ["`", "Backtick `"]]), select("sep", "Separator", [[", ", "Comma + space"], [",", "Comma"], [";", "Semicolon"], [" | ", "Pipe"], ["\\t", "Tab"], ["\\n", "New line"], [" ", "Space"]]), toggle("trim", "Trim spaces", "true"), toggle("unique", "Remove duplicates"), toggle("skip", "Skip empty lines", "true")],
    outputLabel: "Result",
    run: (text, v) => {
      const sep = v.sep === "\\t" ? "\t" : v.sep ?? ", ";
      const out = listConvert(text, { mode: v.mode ?? "join", quote: v.quote ?? "", sep, trim: v.trim !== "false", unique: v.unique === "true", skipEmpty: v.skip !== "false" });
      const n = v.mode === "split" ? out.split("\n").length : text.split(/\r?\n/).filter((x) => x.trim()).length;
      return { output: out, stats: [{ label: "Items", value: n }] };
    },
  },
  "language.indian-digits": {
    input: { label: "Text with numbers", placeholder: "Paste text…", sample: "मूल्य: ₹१,२५० | ফোন: ৯৮৭৬৫ ৪৩২১০ | Total 2026" },
    fields: [select("to", "Convert all digits to", Object.entries(DIGIT_BASES).map(([k, [l]]) => [k, l]))],
    outputLabel: "Converted",
    run: (text, v) => { const r = convertDigits(text, v.to ?? "western"); return { output: r.out, stats: [{ label: "Digits converted", value: r.changed }], note: "Only the digits change; words, punctuation and ₹ signs stay as they are. Useful for forms and spreadsheets that need 0–9." }; },
  },
};

/* Batch N6 (2026-12-22): developer generators. */
const b64url = (bytes: Uint8Array) => { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const utf8 = (s: string) => new TextEncoder().encode(s);

/** Signs a JWT with HMAC (HS256/384/512) using WebCrypto. */
export async function signJwt(payload: Record<string, unknown>, secret: string, alg: "HS256" | "HS384" | "HS512" = "HS256"): Promise<string> {
  const head = b64url(utf8(JSON.stringify({ alg, typ: "JWT" }))), body = b64url(utf8(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey("raw", utf8(secret), { name: "HMAC", hash: `SHA-${alg.slice(2)}` }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, utf8(`${head}.${body}`)));
  return `${head}.${body}.${b64url(sig)}`;
}

type JType = { kind: "string" | "integer" | "number" | "boolean" | "null" | "any" } | { kind: "array"; of: JType } | { kind: "object"; name: string; fields: [string, JType, boolean][] };
const pascal = (s: string) => (s.replace(/[^A-Za-z0-9]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : "")).replace(/^[a-z]/, (c) => c.toUpperCase()) || "Field").replace(/^(\d)/, "_$1");
const snake = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").toLowerCase().replace(/^(\d)/, "_$1") || "field";

/** Infers a type tree from sample JSON; arrays of objects merge their keys (keys missing in some items become optional). */
export function inferJson(value: unknown, name = "Root"): JType {
  if (value === null) return { kind: "null" };
  if (Array.isArray(value)) {
    if (!value.length) return { kind: "array", of: { kind: "any" } };
    const objs = value.filter((x) => x && typeof x === "object" && !Array.isArray(x)) as Record<string, unknown>[];
    if (objs.length === value.length) {
      const keys = [...new Set(objs.flatMap(Object.keys))];
      const merged: Record<string, unknown> = {};
      for (const k of keys) merged[k] = objs.find((o) => o[k] !== null && o[k] !== undefined)?.[k] ?? null;
      const t = inferJson(merged, name) as Extract<JType, { kind: "object" }>;
      t.fields = t.fields.map(([k, ft]) => [k, ft, objs.every((o) => k in o && o[k] !== null)]);
      return { kind: "array", of: t };
    }
    const kinds = value.map((x) => inferJson(x, name).kind);
    const first = inferJson(value[0], name);
    return { kind: "array", of: kinds.every((k) => k === first.kind) ? first : kinds.every((k) => k === "integer" || k === "number") ? { kind: "number" } : { kind: "any" } };
  }
  if (typeof value === "object") return { kind: "object", name: pascal(name), fields: Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, inferJson(v, k.endsWith("s") && Array.isArray(v) ? k.slice(0, -1) : k), v !== null]) };
  if (typeof value === "string") return { kind: "string" };
  if (typeof value === "number") return { kind: Number.isInteger(value) ? "integer" : "number" };
  if (typeof value === "boolean") return { kind: "boolean" };
  return { kind: "any" };
}

function collect(t: JType, out: Extract<JType, { kind: "object" }>[] = []): Extract<JType, { kind: "object" }>[] {
  if (t.kind === "array") collect(t.of, out);
  if (t.kind === "object") {
    let n = t.name, i = 2;
    while (out.some((o) => o.name === n && o !== t)) n = `${t.name}${i++}`;
    t.name = n;
    if (!out.includes(t)) out.push(t);
    t.fields.forEach(([, ft]) => collect(ft, out));
  }
  return out;
}

/** Turns sample JSON into Go structs, Python dataclasses, Pydantic models or C# classes. */
export function jsonToCode(json: string, lang: "go" | "dataclass" | "pydantic" | "csharp", root = "Root"): string {
  let t = inferJson(JSON.parse(json), root);
  if (t.kind === "array") t = t.of;
  if (t.kind !== "object") throw new Error("The JSON needs an object (or an array of objects) at the top.");
  const classes = collect(t);
  const ty = (x: JType, opt: boolean): string => {
    switch (lang) {
      case "go": { const b = x.kind === "string" ? "string" : x.kind === "integer" ? "int64" : x.kind === "number" ? "float64" : x.kind === "boolean" ? "bool" : x.kind === "array" ? `[]${ty(x.of, false)}` : x.kind === "object" ? x.name : "interface{}"; return opt && x.kind === "object" ? `*${b}` : b; }
      case "csharp": { const b = x.kind === "string" ? "string" : x.kind === "integer" ? "long" : x.kind === "number" ? "double" : x.kind === "boolean" ? "bool" : x.kind === "array" ? `List<${ty(x.of, false)}>` : x.kind === "object" ? x.name : "object"; return opt ? `${b}?` : b; }
      default: { const b = x.kind === "string" ? "str" : x.kind === "integer" ? "int" : x.kind === "number" ? "float" : x.kind === "boolean" ? "bool" : x.kind === "array" ? `list[${ty(x.of, false)}]` : x.kind === "object" ? x.name : "Any"; return opt ? `Optional[${b}]` : b; }
    }
  };
  const ordered = [...classes].reverse();
  if (lang === "go") return ordered.map((c) => `type ${c.name} struct {\n${c.fields.map(([k, ft, req]) => `\t${pascal(k)} ${ty(ft, !req)} \`json:"${k}${req ? "" : ",omitempty"}"\``).join("\n")}\n}`).join("\n\n");
  if (lang === "csharp") return `using System.Collections.Generic;\nusing System.Text.Json.Serialization;\n\n${ordered.map((c) => `public class ${c.name}\n{\n${c.fields.map(([k, ft, req]) => `    [JsonPropertyName("${k}")]\n    public ${ty(ft, !req)} ${pascal(k)} { get; set; }`).join("\n\n")}\n}`).join("\n\n")}`;
  const header = lang === "pydantic" ? "from typing import Any, Optional\n\nfrom pydantic import BaseModel, Field\n" : "from dataclasses import dataclass\nfrom typing import Any, Optional\n";
  return `${header}\n${ordered.map((c) => {
    const fields = [...c.fields].sort((a, b) => Number(b[2]) - Number(a[2]));
    const line = ([k, ft, req]: [string, JType, boolean]) => {
      const n = snake(k), alias = n !== k;
      if (lang === "pydantic") return `    ${n}: ${ty(ft, !req)}${alias ? ` = Field(${req ? "" : "None, "}alias="${k}")` : req ? "" : " = None"}`;
      return `    ${n}: ${ty(ft, !req)}${req ? "" : " = None"}`;
    };
    return `${lang === "pydantic" ? `class ${c.name}(BaseModel)` : `@dataclass\nclass ${c.name}`}:\n${fields.length ? fields.map(line).join("\n") : "    pass"}`;
  }).join("\n\n\n")}\n`;
}

/** JSON Schema (draft 2020-12) inferred from sample JSON. */
export function jsonSchema(json: string, title = "Root"): Record<string, unknown> {
  const conv = (x: JType): Record<string, unknown> => {
    if (x.kind === "array") return { type: "array", items: conv(x.of) };
    if (x.kind === "object") return { type: "object", properties: Object.fromEntries(x.fields.map(([k, ft]) => [k, conv(ft)])), required: x.fields.filter(([, , r]) => r).map(([k]) => k), additionalProperties: false };
    if (x.kind === "any") return {};
    return { type: x.kind };
  };
  return { $schema: "https://json-schema.org/draft/2020-12/schema", title, ...conv(inferJson(JSON.parse(json), title)) };
}

/** Safe SVG clean-up: comments, metadata, editor data, XML prolog, whitespace and long decimals. */
export function optimizeSvg(svg: string, o: { decimals: number; removeTitle: boolean }): string {
  const round = (s: string) => s.replace(/-?\d*\.\d+(?:e-?\d+)?/gi, (n) => String(Number(Number(n).toFixed(o.decimals))));
  let s = svg.replace(/<\?xml[\s\S]*?\?>/g, "").replace(/<!DOCTYPE[\s\S]*?>/gi, "").replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, "").replace(/<(sodipodi|inkscape):[^>]*?(\/>|>[\s\S]*?<\/\1:[^>]*>)/gi, "")
    .replace(/\s+(?:inkscape|sodipodi|sketch|serif|data-name)(?::[\w-]+)?="[^"]*"/gi, "").replace(/\s+xmlns:(?:inkscape|sodipodi|sketch|serif|dc|cc|rdf)="[^"]*"/gi, "");
  if (o.removeTitle) s = s.replace(/<title>[\s\S]*?<\/title>/gi, "").replace(/<desc>[\s\S]*?<\/desc>/gi, "");
  if (!/xlink:/.test(s.replace(/xmlns:xlink="[^"]*"/, ""))) s = s.replace(/\s+xmlns:xlink="[^"]*"/, "");
  s = s.replace(/\s(d|points|transform|viewBox|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|width|height|stroke-width|offset)="([^"]*)"/g, (_, a: string, val: string) => ` ${a}="${round(val).replace(/\s+/g, " ").replace(/ ?([A-Za-z]) ?/g, "$1").replace(/ ,|, /g, ",").trim()}"`);
  return s.replace(/>\s+</g, "><").replace(/\s{2,}/g, " ").replace(/<g>\s*<\/g>/g, "").trim();
}

/** Conservative HTML minifier: keeps <pre>, <textarea>, <script> and <style> bodies as they are. */
export function minifyHtml(html: string, o: { comments: boolean }): string {
  const keep: string[] = [];
  let s = html.replace(/<(pre|textarea|script|style)\b[\s\S]*?<\/\1>/gi, (m) => `\u0000${keep.push(m) - 1}\u0000`);
  if (o.comments) s = s.replace(/<!--(?!\[if)[\s\S]*?-->/g, "");
  s = s.replace(/\s+/g, " ").replace(/>\s+</g, "><").replace(/>\s+\u0000/g, ">\u0000").replace(/\u0000\s+</g, "\u0000<").replace(/\s+(\/?>)/g, "$1").trim();
  return s.replace(/\u0000(\d+)\u0000/g, (_, i: string) => keep[+i]);
}

/** Parses ISO, RFC 2822, Unix seconds/milliseconds and DD/MM/YYYY strings. */
export function parseAnyDate(input: string, dayFirst = true): Date | null {
  const s = input.trim();
  if (!s) return null;
  if (/^-?\d{9,11}$/.test(s)) return new Date(Number(s) * 1000);
  if (/^-?\d{12,14}$/.test(s)) return new Date(Number(s));
  const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) { const [d, mo] = dayFirst ? [+m[1], +m[2]] : [+m[2], +m[1]]; return new Date(+m[3], mo - 1, d, +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)); }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export const TEXT_CONFIGS_N6: Record<string, TextConfig> = {
  "developer.jwt-generator": {
    input: { label: "Payload (JSON)", placeholder: '{"sub": "123", "name": "Asha"}', sample: '{\n  "sub": "user_123",\n  "name": "Asha Verma",\n  "role": "admin"\n}', mono: true },
    fields: [textF("secret", "Secret key", "change-this-secret", "your-256-bit-secret", "full"), select("alg", "Algorithm", [["HS256", "HS256"], ["HS384", "HS384"], ["HS512", "HS512"]]), toggle("iat", "Add issued-at (iat)", "true"), numF("exp", "Expires in (minutes, 0 = never)", "60", 0, 5256000)],
    outputLabel: "Signed JWT",
    run: async (text, v) => {
      let payload: Record<string, unknown>;
      try { const p = JSON.parse(text || "{}"); if (!p || typeof p !== "object" || Array.isArray(p)) throw new Error(); payload = p; } catch { return { error: "The payload must be a JSON object, like {\"sub\": \"123\"}." }; }
      const now = Math.floor(Date.now() / 1000), exp = Number(v.exp) || 0;
      if (v.iat !== "false") payload.iat = now;
      if (exp > 0) payload.exp = now + exp * 60;
      if (!v.secret) return { error: "Enter a secret key." };
      const token = await signJwt(payload, v.secret, (v.alg as "HS256") || "HS256");
      return { output: token, stats: [{ label: "Length", value: token.length }, ...(exp > 0 ? [{ label: "Expires", value: new Date((now + exp * 60) * 1000).toLocaleString() }] : [])], note: "Signed in your browser; the secret never leaves this page. Use a long random secret (32+ characters) for real systems, and never put passwords in a JWT payload — anyone can decode it." };
    },
  },
  "developer.json-to-code": {
    input: { label: "Sample JSON", placeholder: "Paste a JSON object or array…", sample: '{\n  "id": 42,\n  "name": "Asha",\n  "email": "asha@example.com",\n  "isActive": true,\n  "score": 87.5,\n  "address": { "city": "Pune", "pin": "411001" },\n  "orders": [ { "orderId": "A1", "total": 499 }, { "orderId": "A2", "total": 1299, "coupon": "NEW10" } ]\n}', mono: true },
    fields: [seg("lang", "Language", [["go", "Go"], ["pydantic", "Pydantic"], ["dataclass", "Python dataclass"], ["csharp", "C#"]]), textF("root", "Root type name", "User")],
    outputLabel: "Code",
    mono: true,
    run: (text, v) => {
      try { const out = jsonToCode(text, (v.lang as "go") || "go", v.root || "Root"); return { output: out, extension: v.lang === "go" ? "go" : v.lang === "csharp" ? "cs" : "py", note: "Types are guessed from the sample: fields missing or null in some items become optional. Check numbers that could be decimals." }; }
      catch (e) { return { error: e instanceof SyntaxError ? `Not valid JSON: ${e.message}` : (e as Error).message }; }
    },
  },
  "developer.json-schema-generator": {
    input: { label: "Sample JSON", placeholder: "Paste sample JSON…", sample: '{\n  "id": 7,\n  "title": "Notebook",\n  "price": 59.5,\n  "tags": ["paper", "a5"],\n  "stock": { "warehouse": "BLR", "qty": 120 }\n}', mono: true },
    fields: [textF("title", "Schema title", "Product"), toggle("strict", "No extra properties (additionalProperties: false)", "true")],
    outputLabel: "JSON Schema",
    mono: true,
    run: (text, v) => {
      try {
        let s = JSON.stringify(jsonSchema(text, v.title || "Root"), null, 2);
        if (v.strict === "false") s = s.replace(/,\n\s*"additionalProperties": false/g, "");
        return { output: s, extension: "json", note: "Draft 2020-12. Every key in the sample is marked required; remove the ones that are optional, and add formats (email, date-time) or limits as needed." };
      } catch (e) { return { error: `Not valid JSON: ${(e as Error).message}` }; }
    },
  },
  "developer.svg-optimizer": {
    input: { label: "SVG code", placeholder: "<svg …>…</svg>", sample: '<?xml version="1.0" encoding="UTF-8"?>\n<!-- Generator: Design App 1.0 -->\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="24.000000" height="24.000000" viewBox="0 0 24 24" inkscape:version="1.2">\n  <metadata><rdf:RDF/></metadata>\n  <title>Check icon</title>\n  <g>\n    <path d="M 4.2500001 12.4999999 L 9.1234567 17.3333333 L 19.7500000 6.6666667" stroke="#000" stroke-width="2.0000" fill="none"/>\n  </g>\n</svg>', mono: true },
    fields: [numF("dec", "Decimal places", "2", 0, 6), toggle("title", "Remove <title> and <desc>")],
    outputLabel: "Optimised SVG",
    mono: true,
    run: (text, v) => {
      if (!/<svg[\s>]/i.test(text)) return { error: "Paste SVG markup that contains an <svg> element." };
      const out = optimizeSvg(text, { decimals: Math.max(0, Math.min(6, Number(v.dec) || 2)), removeTitle: v.title === "true" });
      const before = new Blob([text]).size, after = new Blob([out]).size;
      return { output: out, extension: "svg", stats: [{ label: "Before", value: `${before} B` }, { label: "After", value: `${after} B` }, { label: "Saved", value: `${before ? Math.round((1 - after / before) * 100) : 0}%` }], note: "Safe clean-up only (comments, editor metadata, prolog, whitespace, long decimals). Keep 2+ decimals for small icons; check the result in the preview of SVG to PNG." };
    },
  },
  "developer.html-minifier": {
    input: { label: "HTML", placeholder: "Paste HTML…", sample: "<!DOCTYPE html>\n<html>\n  <head>\n    <!-- page title -->\n    <title>  Hello  </title>\n    <style>\n      body { margin: 0; }\n    </style>\n  </head>\n  <body>\n    <h1>  Welcome   to the site </h1>\n    <pre>  keep   this\n  spacing</pre>\n  </body>\n</html>", mono: true },
    fields: [toggle("comments", "Remove comments", "true")],
    outputLabel: "Minified HTML",
    mono: true,
    run: (text, v) => { const out = minifyHtml(text, { comments: v.comments !== "false" }); const b = new Blob([text]).size, a = new Blob([out]).size; return { output: out, extension: "html", stats: [{ label: "Before", value: `${b} B` }, { label: "After", value: `${a} B` }, { label: "Saved", value: `${b ? Math.round((1 - a / b) * 100) : 0}%` }], note: "Whitespace between tags is removed and runs of spaces collapse to one; <pre>, <textarea>, <script> and <style> stay untouched. Use the CSS minifier for stylesheets." }; },
  },
  "date-time.date-format-converter": {
    input: { label: "Dates or timestamps (one per line)", placeholder: "2026-12-22T10:30:00+05:30\n1766379000\n22/12/2026", sample: "2026-12-22T10:30:00+05:30\n1766379000\n22/12/2026 18:45\nTue, 22 Dec 2026 05:00:00 GMT" },
    fields: [seg("order", "Slash dates are", [["dmy", "Day first (22/12)"], ["mdy", "Month first (12/22)"]])],
    outputLabel: "Formats",
    run: (text, v) => {
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      const pad = (n: number) => String(n).padStart(2, "0");
      const rows: string[][] = [];
      const blocks = lines.map((l) => {
        const d = parseAnyDate(l, v.order !== "mdy");
        if (!d) return `${l}\n  → not recognised`;
        const off = -d.getTimezoneOffset(), sign = off >= 0 ? "+" : "-", oh = pad(Math.floor(Math.abs(off) / 60)), om = pad(Math.abs(off) % 60);
        const local = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${oh}:${om}`;
        const f: [string, string][] = [["ISO 8601 (UTC)", d.toISOString()], ["ISO 8601 (local)", local], ["RFC 2822", d.toUTCString()], ["Unix seconds", String(Math.floor(d.getTime() / 1000))], ["Unix milliseconds", String(d.getTime())], ["DD/MM/YYYY", `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`], ["MM/DD/YYYY", `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`], ["Readable", d.toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" })], ["SQL DATETIME", local.slice(0, 19).replace("T", " ")]];
        f.forEach(([k, val]) => rows.push([l, k, val]));
        return `${l}\n${f.map(([k, val]) => `  ${k.padEnd(18)} ${val}`).join("\n")}`;
      });
      return { output: blocks.join("\n\n"), table: rows.length ? { head: ["Input", "Format", "Value"], rows } : undefined, note: `Local times use this device's time zone (${Intl.DateTimeFormat().resolvedOptions().timeZone}). 10-digit numbers are read as Unix seconds, 13-digit as milliseconds.` };
    },
  },
};
