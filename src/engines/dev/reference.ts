/** Developer reference and helpers: tracking-free URLs, HTTP status codes, MIME types, ports, semver ranges,
 * curl → code and ULIDs. */

// ---------- URL cleaner ----------
const TRACKING = /^(utm_[a-z_]+|fbclid|gclid|gclsrc|dclid|gbraid|wbraid|msclkid|mc_cid|mc_eid|igshid|igsh|si|yclid|twclid|ttclid|li_fat_id|_hsenc|_hsmi|__hstc|__hssc|__hsfp|hsctatracking|mkt_tok|vero_id|oly_anon_id|oly_enc_id|rb_clickid|s_cid|ncid|cmpid|spm|scm|_ga|_gl|ref_src|ref_url|feature|pp|sr_share|share_id|trk|trkCampaign|campaign_id|ad_id|adset_id|epik|srsltid|wt_mc|ved|ei|sca_esv|sxsrf|uact)$/i;
const REDIRECTS: [RegExp, string, string][] = [[/(^|\.)google\.[a-z.]+$/, "/url", "Google"], [/^l\.facebook\.com$|^lm\.facebook\.com$/, "/l.php", "Facebook"], [/^l\.instagram\.com$/, "/", "Instagram"], [/^out\.reddit\.com$/, "/", "Reddit"], [/^(www\.)?youtube\.com$/, "/redirect", "YouTube"], [/^t\.umblr\.com$/, "/redirect", "Tumblr"], [/^href\.li$/, "/", "href.li"]];
export function cleanUrl(raw: string, opts: { unwrap: boolean; keepRef: boolean; dropHash: boolean } = { unwrap: true, keepRef: false, dropHash: false }): { url: string; removed: string[] } | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  const removed: string[] = [];
  if (opts.unwrap) {
    for (let k = 0; k < 3; k++) {
      const hit = REDIRECTS.find(([host, path]) => host.test(u.hostname) && u.pathname.startsWith(path));
      const inner = hit ? u.searchParams.get("q") ?? u.searchParams.get("u") ?? u.searchParams.get("url") ?? u.searchParams.get("z") : null;
      if (!inner) break;
      try { u = new URL(inner); removed.push(`${hit![2]} redirect`); } catch { break; }
    }
  }
  for (const key of [...u.searchParams.keys()]) if (TRACKING.test(key) && !(opts.keepRef && /^ref/.test(key))) { removed.push(key); u.searchParams.delete(key); }
  if (/(^|\.)amazon\.[a-z.]+$/.test(u.hostname)) {
    const m = /\/(?:dp|gp\/product)\/([A-Z0-9]{10})/.exec(u.pathname);
    if (m) { if (u.pathname !== `/dp/${m[1]}` || u.search) removed.push("amazon extras"); u.pathname = `/dp/${m[1]}`; u.search = ""; }
  }
  if (opts.dropHash && u.hash) { removed.push("#fragment"); u.hash = ""; }
  return { url: u.toString().replace(/\?$/, ""), removed: [...new Set(removed)] };
}

// ---------- HTTP status codes ----------
export const HTTP_STATUS: [number, string, string][] = [
  [100, "Continue", "The server got the request headers; the client should send the body."], [101, "Switching Protocols", "Switching to another protocol, e.g. WebSocket."], [103, "Early Hints", "Preload hints sent before the final response."],
  [200, "OK", "The request succeeded."], [201, "Created", "A new resource was created (usually after POST)."], [202, "Accepted", "Accepted for processing, not finished yet."], [204, "No Content", "Success with no body to return."], [206, "Partial Content", "Part of a resource, for a Range request (video seeking, resumable downloads)."],
  [301, "Moved Permanently", "The resource has a new permanent URL; search engines move rankings to it."], [302, "Found", "Temporary redirect."], [303, "See Other", "Go GET another URL, typically after a form POST."], [304, "Not Modified", "The cached copy is still valid."], [307, "Temporary Redirect", "Temporary redirect that keeps the method and body."], [308, "Permanent Redirect", "Permanent redirect that keeps the method and body."],
  [400, "Bad Request", "The request is malformed (bad syntax, invalid JSON, missing fields)."], [401, "Unauthorized", "Authentication is missing or invalid: log in or send a valid token."], [402, "Payment Required", "Reserved; some APIs use it for billing problems."], [403, "Forbidden", "Authenticated but not allowed to access this."], [404, "Not Found", "Nothing exists at this URL."], [405, "Method Not Allowed", "The URL exists but not for this method (e.g. POST on a GET-only route)."], [406, "Not Acceptable", "Can't produce a format matching the Accept header."], [408, "Request Timeout", "The client took too long to send the request."], [409, "Conflict", "Conflicts with the current state, e.g. a duplicate or edit conflict."], [410, "Gone", "Removed for good, with no forwarding address."], [411, "Length Required", "A Content-Length header is needed."], [412, "Precondition Failed", "An If-Match or similar condition failed."], [413, "Content Too Large", "The request body is too big."], [414, "URI Too Long", "The URL is too long."], [415, "Unsupported Media Type", "The body's Content-Type isn't accepted."], [416, "Range Not Satisfiable", "The requested byte range is outside the file."], [418, "I'm a teapot", "An April Fools' joke code (RFC 2324)."], [422, "Unprocessable Content", "Well-formed but semantically invalid (validation errors)."], [425, "Too Early", "Refused to process a request that might be replayed."], [426, "Upgrade Required", "Switch to another protocol, such as TLS."], [428, "Precondition Required", "The request must be conditional."], [429, "Too Many Requests", "Rate limited: slow down and retry after the Retry-After time."], [431, "Request Header Fields Too Large", "Headers (often cookies) are too big."], [451, "Unavailable For Legal Reasons", "Blocked for legal reasons, such as a court order."],
  [500, "Internal Server Error", "A generic server-side error: check the server logs."], [501, "Not Implemented", "The server doesn't support this functionality."], [502, "Bad Gateway", "A proxy got an invalid response from the server behind it."], [503, "Service Unavailable", "Overloaded or down for maintenance; try again later."], [504, "Gateway Timeout", "A proxy timed out waiting for the server behind it."], [505, "HTTP Version Not Supported", "The HTTP version isn't supported."], [507, "Insufficient Storage", "The server is out of storage (WebDAV)."], [508, "Loop Detected", "An infinite loop was found while processing (WebDAV)."], [511, "Network Authentication Required", "Log in to the network first (captive portal)."],
];

// ---------- MIME types ----------
export const MIME: [string, string][] = [
  ["html htm", "text/html"], ["css", "text/css"], ["js mjs cjs", "text/javascript"], ["json", "application/json"], ["jsonld", "application/ld+json"], ["xml", "application/xml"], ["txt", "text/plain"], ["csv", "text/csv"], ["tsv", "text/tab-separated-values"], ["md markdown", "text/markdown"], ["ics", "text/calendar"], ["vcf", "text/vcard"], ["srt", "application/x-subrip"], ["vtt", "text/vtt"], ["yaml yml", "application/yaml"], ["toml", "application/toml"], ["wasm", "application/wasm"], ["webmanifest", "application/manifest+json"],
  ["png", "image/png"], ["jpg jpeg jfif", "image/jpeg"], ["gif", "image/gif"], ["webp", "image/webp"], ["avif", "image/avif"], ["svg", "image/svg+xml"], ["ico", "image/vnd.microsoft.icon"], ["bmp", "image/bmp"], ["tif tiff", "image/tiff"], ["heic", "image/heic"], ["heif", "image/heif"], ["jxl", "image/jxl"],
  ["mp3", "audio/mpeg"], ["wav", "audio/wav"], ["ogg oga", "audio/ogg"], ["opus", "audio/opus"], ["m4a", "audio/mp4"], ["aac", "audio/aac"], ["flac", "audio/flac"], ["weba", "audio/webm"], ["mid midi", "audio/midi"],
  ["mp4 m4v", "video/mp4"], ["webm", "video/webm"], ["ogv", "video/ogg"], ["mov", "video/quicktime"], ["avi", "video/x-msvideo"], ["mkv", "video/x-matroska"], ["3gp", "video/3gpp"], ["ts", "video/mp2t"],
  ["pdf", "application/pdf"], ["zip", "application/zip"], ["gz", "application/gzip"], ["tar", "application/x-tar"], ["7z", "application/x-7z-compressed"], ["rar", "application/vnd.rar"], ["bz2", "application/x-bzip2"],
  ["doc", "application/msword"], ["docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"], ["xls", "application/vnd.ms-excel"], ["xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"], ["ppt", "application/vnd.ms-powerpoint"], ["pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"], ["odt", "application/vnd.oasis.opendocument.text"], ["ods", "application/vnd.oasis.opendocument.spreadsheet"], ["odp", "application/vnd.oasis.opendocument.presentation"], ["rtf", "application/rtf"], ["epub", "application/epub+zip"],
  ["woff", "font/woff"], ["woff2", "font/woff2"], ["ttf", "font/ttf"], ["otf", "font/otf"], ["eot", "application/vnd.ms-fontobject"],
  ["bin exe dll", "application/octet-stream"], ["apk", "application/vnd.android.package-archive"], ["jar", "application/java-archive"], ["sh", "application/x-sh"], ["py", "text/x-python"], ["php", "application/x-httpd-php"], ["sql", "application/sql"], ["gpx", "application/gpx+xml"], ["kml", "application/vnd.google-earth.kml+xml"],
];

// ---------- Ports ----------
export const PORTS: [number, string, string][] = [
  [20, "TCP", "FTP data"], [21, "TCP", "FTP control"], [22, "TCP", "SSH, SFTP, SCP"], [23, "TCP", "Telnet (unencrypted)"], [25, "TCP", "SMTP mail relay"], [53, "TCP/UDP", "DNS"], [67, "UDP", "DHCP server"], [68, "UDP", "DHCP client"], [69, "UDP", "TFTP"], [80, "TCP", "HTTP"], [110, "TCP", "POP3"], [119, "TCP", "NNTP (Usenet)"], [123, "UDP", "NTP time sync"], [137, "UDP", "NetBIOS name"], [139, "TCP", "NetBIOS session (SMB over NetBIOS)"], [143, "TCP", "IMAP"], [161, "UDP", "SNMP"], [162, "UDP", "SNMP traps"], [179, "TCP", "BGP"], [389, "TCP", "LDAP"], [443, "TCP/UDP", "HTTPS (UDP for HTTP/3 QUIC)"], [445, "TCP", "SMB file sharing"], [465, "TCP", "SMTP over TLS (submission)"], [500, "UDP", "IPsec IKE"], [514, "UDP", "Syslog"], [520, "UDP", "RIP"], [546, "UDP", "DHCPv6 client"], [547, "UDP", "DHCPv6 server"], [587, "TCP", "SMTP submission (STARTTLS)"], [631, "TCP", "IPP printing (CUPS)"], [636, "TCP", "LDAPS"], [853, "TCP", "DNS over TLS"], [873, "TCP", "rsync"], [993, "TCP", "IMAPS"], [995, "TCP", "POP3S"], [1080, "TCP", "SOCKS proxy"], [1194, "UDP", "OpenVPN"], [1433, "TCP", "Microsoft SQL Server"], [1521, "TCP", "Oracle database"], [1701, "UDP", "L2TP"], [1723, "TCP", "PPTP"], [1883, "TCP", "MQTT"], [2049, "TCP", "NFS"], [2375, "TCP", "Docker API (unencrypted)"], [2376, "TCP", "Docker API (TLS)"], [3000, "TCP", "Common dev server (Node, Rails, Grafana)"], [3306, "TCP", "MySQL / MariaDB"], [3389, "TCP", "Remote Desktop (RDP)"], [3478, "UDP", "STUN / TURN (WebRTC)"], [4000, "TCP", "Common dev server"], [5000, "TCP", "Flask dev server, Docker registry, UPnP"], [5060, "UDP", "SIP (VoIP)"], [5173, "TCP", "Vite dev server"], [5222, "TCP", "XMPP client"], [5353, "UDP", "mDNS (Bonjour)"], [5432, "TCP", "PostgreSQL"], [5672, "TCP", "AMQP (RabbitMQ)"], [5900, "TCP", "VNC"], [6379, "TCP", "Redis"], [6443, "TCP", "Kubernetes API server"], [8000, "TCP", "Common dev server (Django, Python http.server)"], [8080, "TCP", "HTTP alternate / proxy"], [8443, "TCP", "HTTPS alternate"], [8883, "TCP", "MQTT over TLS"], [9000, "TCP", "PHP-FPM, SonarQube, MinIO"], [9090, "TCP", "Prometheus"], [9092, "TCP", "Kafka"], [9200, "TCP", "Elasticsearch"], [11211, "TCP/UDP", "Memcached"], [25565, "TCP", "Minecraft server"], [27017, "TCP", "MongoDB"], [51820, "UDP", "WireGuard"],
];

// ---------- Semver ----------
type V = [number, number, number, string[]];
export function parseVersion(s: string): V | null {
  const m = /^\s*v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?\s*$/.exec(s);
  return m ? [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0), m[4] ? m[4].split(".") : []] : null;
}
export function compareVersions(a: V, b: V): number {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return (a[i] as number) < (b[i] as number) ? -1 : 1;
  const pa = a[3], pb = b[3];
  if (!pa.length || !pb.length) return pa.length === pb.length ? 0 : pa.length ? -1 : 1;
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if (pa[i] === undefined) return -1; if (pb[i] === undefined) return 1;
    const na = /^\d+$/.test(pa[i]), nb = /^\d+$/.test(pb[i]);
    if (na && nb && +pa[i] !== +pb[i]) return +pa[i] < +pb[i] ? -1 : 1;
    if (na !== nb) return na ? -1 : 1;
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  }
  return 0;
}
/** Expand a range to comparator sets (npm style: ^ ~ x * hyphen || and plain comparators). */
export function rangeToComparators(range: string): [string, V][][] {
  return range.split("||").map((part) => {
    const p = part.trim().replace(/\s*-\s+/, " - ");
    if (!p || p === "*" || /^x$/i.test(p)) return [[">=", [0, 0, 0, []] as V]];
    const hy = /^(\S+)\s+-\s+(\S+)$/.exec(p);
    if (hy) { const lo = parseVersion(hy[1].replace(/[xX*]/g, "0")), hi = parseVersion(hy[2].replace(/\.[xX*]/g, "")); if (!lo || !hi) throw new Error(`Can't read “${p}”.`); return [[">=", lo], [hy[2].split(".").length < 3 || /[xX*]/.test(hy[2]) ? "<" : "<=", hy[2].split(".").length < 3 || /[xX*]/.test(hy[2]) ? bump(hi, hy[2].replace(/\.[xX*]/g, "").split(".").length - 1) : hi]]; }
    return p.split(/\s+/).flatMap((tok): [string, V][] => {
      const m = /^(\^|~|>=|<=|>|<|=)?v?([\dxX*]+(?:\.[\dxX*]+){0,2}(?:-[0-9A-Za-z.-]+)?)$/.exec(tok);
      if (!m) throw new Error(`Can't read “${tok}”.`);
      const op = m[1] ?? "", parts = m[2].split("-")[0].split(".");
      const wild = parts.findIndex((x) => /[xX*]/.test(x));
      const given = wild < 0 ? parts.length : wild;
      const base = parseVersion(m[2].replace(/[xX*]/g, "0"))!;
      if ((given < 3 && (op === "" || op === "=")) || (wild >= 0 && op === "")) return given === 0 ? [[">=", [0, 0, 0, []]]] : [[">=", base], ["<", bump(base, given - 1)]];
      if (op === "^") { const lvl = base[0] > 0 || given === 1 ? 0 : base[1] > 0 || given === 2 ? 1 : 2; return [[">=", base], ["<", bump(base, lvl)]]; }
      if (op === "~") return [[">=", base], ["<", bump(base, given === 1 ? 0 : 1)]];
      return [[op || "=", base]];
    });
  });
}
const bump = (v: V, lvl: number): V => (lvl <= 0 ? [v[0] + 1, 0, 0, ["0"]] : lvl === 1 ? [v[0], v[1] + 1, 0, ["0"]] : [v[0], v[1], v[2] + 1, ["0"]]);
export function satisfies(version: string, range: string): boolean {
  const v = parseVersion(version);
  if (!v) throw new Error(`“${version}” isn't a version.`);
  return rangeToComparators(range).some((set) => set.every(([op, c]) => {
    const r = compareVersions(v, c);
    // Prereleases only match when a comparator in the set has the same major.minor.patch with a prerelease.
    if (v[3].length && !set.some(([, x]) => x[3].length && x[3][0] !== "0" && x[0] === v[0] && x[1] === v[1] && x[2] === v[2])) return false;
    return op === ">=" ? r >= 0 : op === "<=" ? r <= 0 : op === ">" ? r > 0 : op === "<" ? r < 0 : r === 0;
  }));
}
export const versionText = (v: V) => `${v[0]}.${v[1]}.${v[2]}${v[3].length && v[3][0] !== "0" ? `-${v[3].join(".")}` : ""}`;

// ---------- curl → code ----------
export interface CurlReq { method: string; url: string; headers: [string, string][]; body?: string; user?: string; form: [string, string][] }
export function shellSplit(s: string): string[] {
  const out: string[] = [];
  let cur = "", q: string | null = null, has = false;
  const src = s.replace(/\\\r?\n/g, " ").replace(/\^\r?\n/g, " ");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === q) q = null; else if (c === "\\" && q === '"' && /["\\$`]/.test(src[i + 1] ?? "")) cur += src[++i]; else cur += c; continue; }
    if (c === "'" || c === '"') { q = c; has = true; continue; }
    if (c === "$" && src[i + 1] === "'") { q = "'"; has = true; i++; continue; }
    if (c === "\\" && i + 1 < src.length) { cur += src[++i]; has = true; continue; }
    if (/\s/.test(c)) { if (cur || has) out.push(cur); cur = ""; has = false; continue; }
    cur += c; has = true;
  }
  if (q) throw new Error("A quote is not closed.");
  if (cur || has) out.push(cur);
  return out;
}
export function parseCurl(cmd: string): CurlReq {
  const a = shellSplit(cmd.trim());
  if (a[0] !== "curl") throw new Error("Paste a command that starts with curl.");
  const r: CurlReq = { method: "", url: "", headers: [], form: [] };
  const data: string[] = [];
  let get = false;
  for (let i = 1; i < a.length; i++) {
    const t = a[i];
    const val = () => { const eq = t.indexOf("="); return t.startsWith("--") && eq > 0 ? t.slice(eq + 1) : a[++i]; };
    const name = t.startsWith("--") ? t.split("=")[0] : t;
    if (name === "-X" || name === "--request") r.method = val().toUpperCase();
    else if (/^-X[A-Z]+$/.test(t)) r.method = t.slice(2);
    else if (name === "-H" || name === "--header") { const h = val(); const c = h.indexOf(":"); if (c > 0) r.headers.push([h.slice(0, c).trim(), h.slice(c + 1).trim()]); }
    else if (["-d", "--data", "--data-raw", "--data-binary", "--data-ascii", "--data-urlencode"].includes(name)) data.push(val());
    else if (name === "--json") { data.push(val()); if (!r.headers.some(([k]) => /^content-type$/i.test(k))) r.headers.push(["Content-Type", "application/json"]); if (!r.headers.some(([k]) => /^accept$/i.test(k))) r.headers.push(["Accept", "application/json"]); }
    else if (name === "-F" || name === "--form") { const f = val(); const e = f.indexOf("="); r.form.push([f.slice(0, e), f.slice(e + 1)]); }
    else if (name === "-u" || name === "--user") r.user = val();
    else if (name === "-A" || name === "--user-agent") r.headers.push(["User-Agent", val()]);
    else if (name === "-e" || name === "--referer") r.headers.push(["Referer", val()]);
    else if (name === "-b" || name === "--cookie") r.headers.push(["Cookie", val()]);
    else if (name === "-G" || name === "--get") get = true;
    else if (name === "--url") r.url = val();
    else if (["-o", "--output", "-w", "--write-out", "--connect-timeout", "-m", "--max-time", "--retry", "-x", "--proxy", "--cacert", "--cert", "--key", "-T", "--upload-file"].includes(name)) i++;
    else if (!t.startsWith("-")) r.url ||= t;
  }
  if (!r.url) throw new Error("No URL found in the command.");
  if (get && data.length) { r.url += (r.url.includes("?") ? "&" : "?") + data.join("&"); data.length = 0; }
  if (data.length) { r.body = data.join("&"); if (!r.headers.some(([k]) => /^content-type$/i.test(k)) && !r.body.trim().startsWith("{")) r.headers.push(["Content-Type", "application/x-www-form-urlencoded"]); }
  r.method ||= data.length || r.form.length ? "POST" : "GET";
  return r;
}
const js = (s: string) => JSON.stringify(s);
const py = (s: string) => JSON.stringify(s);
export function curlToFetch(r: CurlReq): string {
  const headers = [...r.headers];
  if (r.user) headers.push(["Authorization", `Basic \${btoa(${js(r.user)})}`]);
  const h = headers.map(([k, v]) => `    ${js(k)}: ${k === "Authorization" && r.user && v.startsWith("Basic ${") ? `\`${v}\`` : js(v)},`).join("\n");
  let body = "";
  if (r.form.length) body = `  body: (() => { const f = new FormData(); ${r.form.map(([k, v]) => `f.append(${js(k)}, ${v.startsWith("@") ? `/* file: ${v.slice(1)} */ new Blob()` : js(v)});`).join(" ")} return f; })(),\n`;
  else if (r.body !== undefined) { let jsonBody: unknown; try { jsonBody = JSON.parse(r.body); } catch { /* not JSON */ } body = jsonBody !== undefined ? `  body: JSON.stringify(${JSON.stringify(jsonBody, null, 2).replace(/\n/g, "\n  ")}),\n` : `  body: ${js(r.body)},\n`; }
  return `const response = await fetch(${js(r.url)}, {\n  method: ${js(r.method)},\n${h ? `  headers: {\n${h}\n  },\n` : ""}${body}});\nconst data = await response.${r.headers.some(([k, v]) => /^accept$/i.test(k) && /json/.test(v)) || r.body?.trim().startsWith("{") ? "json" : "text"}();\nconsole.log(response.status, data);\n`;
}
export function curlToPython(r: CurlReq): string {
  const lines = ["import requests", ""];
  const headers = r.headers.filter(([k]) => !/^content-type$/i.test(k) || !(r.body?.trim().startsWith("{")));
  if (headers.length) lines.push(`headers = {\n${headers.map(([k, v]) => `    ${py(k)}: ${py(v)},`).join("\n")}\n}`);
  let jsonBody: unknown;
  if (r.body !== undefined) { try { jsonBody = JSON.parse(r.body); } catch { /* not JSON */ } }
  if (jsonBody !== undefined) lines.push(`json_data = ${JSON.stringify(jsonBody, null, 4).replace(/\btrue\b/g, "True").replace(/\bfalse\b/g, "False").replace(/\bnull\b/g, "None")}`);
  else if (r.body !== undefined) lines.push(`data = ${py(r.body)}`);
  if (r.form.length) lines.push(`files = {\n${r.form.map(([k, v]) => `    ${py(k)}: ${v.startsWith("@") ? `open(${py(v.slice(1))}, "rb")` : `(None, ${py(v)})`},`).join("\n")}\n}`);
  const args = [py(r.url), headers.length ? "headers=headers" : "", jsonBody !== undefined ? "json=json_data" : r.body !== undefined ? "data=data" : "", r.form.length ? "files=files" : "", r.user ? `auth=(${r.user.split(":").map(py).join(", ")})` : ""].filter(Boolean);
  lines.push("", `response = requests.${["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"].includes(r.method) ? r.method.toLowerCase() : "request"}(${r.method === "GET" || ["POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"].includes(r.method) ? "" : `${py(r.method)}, `}${args.join(", ")})`, "print(response.status_code, response.text)");
  return lines.join("\n") + "\n";
}

// ---------- ULID ----------
const CROCK = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export function ulid(time = Date.now(), rand: Uint8Array = crypto.getRandomValues(new Uint8Array(10))): string {
  let t = "", x = time;
  for (let i = 0; i < 10; i++) { t = CROCK[x % 32] + t; x = Math.floor(x / 32); }
  let bits = 0, val = 0, r = "";
  for (const b of rand) { val = (val << 8) | b; bits += 8; while (bits >= 5) { r += CROCK[(val >> (bits - 5)) & 31]; bits -= 5; } val &= (1 << bits) - 1; }
  return t + r;
}
export function ulidTime(id: string): number | null {
  const s = id.trim().toUpperCase();
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(s)) return null;
  let t = 0;
  for (const c of s.slice(0, 10)) t = t * 32 + CROCK.indexOf(c);
  return t;
}
