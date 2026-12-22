/** Reference formatting in APA 7, MLA 9, Chicago (bibliography), Harvard and IEEE, plus BibTeX in and out. */

export type SourceType = "book" | "article" | "website" | "chapter";
export type CiteStyle = "apa" | "mla" | "chicago" | "harvard" | "ieee" | "bibtex";
export type Markup = "plain" | "html" | "markdown";
export interface Person { family: string; given: string }
export interface Source {
  type: SourceType; authors: Person[]; title: string; container?: string; publisher?: string; year?: string; month?: string; day?: string;
  volume?: string; issue?: string; pages?: string; url?: string; doi?: string; accessed?: string; edition?: string; editors?: Person[];
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MLA_MON = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];

/** "Last, First Middle" or "First Middle Last" (or an organisation in {braces} / with no space). */
export function parsePerson(s: string): Person {
  const t = s.trim().replace(/\s+/g, " ");
  if (/^\{.*\}$/.test(t)) return { family: t.slice(1, -1), given: "" };
  if (t.includes(",")) { const [f, ...g] = t.split(","); return { family: f.trim(), given: g.join(" ").trim() }; }
  const parts = t.split(" ");
  if (parts.length === 1) return { family: t, given: "" };
  // Keep particles with the family name: van, von, de, da, del, di, le, la, bin, al
  let i = parts.length - 1;
  while (i > 1 && /^(van|von|de|da|del|della|di|du|le|la|bin|al|ter|ten)$/i.test(parts[i - 1])) i--;
  return { family: parts.slice(i).join(" "), given: parts.slice(0, i).join(" ") };
}
export const parsePeople = (s: string) => s.split(/\n|;|\s+and\s+/).map((x) => x.trim()).filter(Boolean).map(parsePerson);

const initials = (given: string, spaced = true) => given.split(/[\s]+/).filter(Boolean).map((g) => g.split("-").map((p) => `${p[0].toUpperCase()}.`).join("-")).join(spaced ? " " : "");
const end = (s: string) => (/[.?!]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const pagesDash = (p?: string) => (p ?? "").replace(/\s*[-–—]+\s*/g, "–");
const doiUrl = (d?: string) => (d ? `https://doi.org/${d.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").trim()}` : "");
const join = (xs: string[], last = "and", oxford = true) => xs.length <= 1 ? xs.join("") : xs.length === 2 ? `${xs[0]}${oxford && last === "&" ? "," : ""} ${last} ${xs[1]}` : `${xs.slice(0, -1).join(", ")}, ${last} ${xs[xs.length - 1]}`;

function dateLong(s: Source, style: "apa" | "mla" | "chicago" | "harvard"): string {
  const m = s.month ? Number(s.month) : 0, d = s.day ? Number(s.day) : 0;
  if (style === "apa") return [s.year || "n.d.", m ? `, ${MONTHS[m - 1]}${d ? ` ${d}` : ""}` : ""].join("");
  if (style === "mla") return [d || "", m ? MLA_MON[m - 1] : "", s.year ?? ""].filter(Boolean).join(" ");
  if (style === "chicago") return m ? `${MONTHS[m - 1]}${d ? ` ${d}` : ""}, ${s.year}` : s.year ?? "";
  return [d || "", m ? MONTHS[m - 1] : "", s.year ?? ""].filter(Boolean).join(" ");
}
function accessedText(iso: string | undefined, style: CiteStyle): string {
  if (!iso) return "";
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(+dt)) return iso;
  const d = dt.getUTCDate(), m = dt.getUTCMonth(), y = dt.getUTCFullYear();
  if (style === "mla") return `${d} ${MLA_MON[m]} ${y}`;
  if (style === "ieee") return `${MONTHS[m].slice(0, 3)}${m === 4 ? "" : "."} ${d}, ${y}`;
  return `${d} ${MONTHS[m]} ${y}`;
}

export function formatCitation(s: Source, style: CiteStyle, markup: Markup = "plain"): string {
  const it = (x?: string) => (!x ? "" : markup === "html" ? `<i>${x}</i>` : markup === "markdown" ? `*${x}*` : x);
  const A = s.authors.filter((p) => p.family);
  const doi = doiUrl(s.doi), link = doi || s.url || "";
  const ed = s.edition ? (/^\d+$/.test(s.edition) ? `${s.edition}${["th", "st", "nd", "rd"][(+s.edition % 100 > 10 && +s.edition % 100 < 14) || +s.edition % 10 > 3 ? 0 : +s.edition % 10]} ed.` : s.edition) : "";
  switch (style) {
    case "apa": {
      const names = A.map((p) => (p.given ? `${p.family}, ${initials(p.given)}` : p.family));
      const au = names.length > 20 ? `${names.slice(0, 19).join(", ")}, . . . ${names[names.length - 1]}` : join(names, "&");
      const date = `(${s.type === "website" || s.type === "article" && s.month ? dateLong(s, "apa") : s.year || "n.d."}).`;
      const head = au ? `${end(au)} ${date}` : "";
      const title = s.title.trim();
      if (s.type === "article") {
        const vol = [s.volume ? it(s.volume) : "", s.issue ? `(${s.issue})` : ""].join("");
        return [head, end(title), [it(s.container), vol, pagesDash(s.pages)].filter(Boolean).join(", ") + ".", link].filter(Boolean).join(" ").replace(/^ /, "") || `${end(title)} ${date}`;
      }
      if (s.type === "website") return (au ? [head, `${it(title)}.`] : [`${it(title)}.`, date]).concat([s.container ? `${s.container}.` : "", link]).filter(Boolean).join(" ");
      if (s.type === "chapter") {
        const eds = (s.editors ?? []).map((p) => `${p.given ? `${initials(p.given)} ` : ""}${p.family}`);
        return [head, end(title), `In ${eds.length ? `${join(eds, "&")} (${eds.length > 1 ? "Eds." : "Ed."}), ` : ""}${it(s.container)}${s.pages ? ` (pp. ${pagesDash(s.pages)})` : ""}.`, s.publisher ? end(s.publisher) : "", link].filter(Boolean).join(" ");
      }
      return [au ? head : "", `${it(title)}${ed ? ` (${ed})` : ""}.`, au ? "" : date, s.publisher ? end(s.publisher) : "", link].filter(Boolean).join(" ");
    }
    case "mla": {
      const first = A[0] ? (A[0].given ? `${A[0].family}, ${A[0].given}` : A[0].family) : "";
      const au = A.length === 0 ? "" : A.length === 1 ? first : A.length === 2 ? `${first}, and ${A[1].given} ${A[1].family}`.replace(/\s+/g, " ") : `${first}, et al`;
      const head = au ? `${end(au)} ` : "";
      const acc = s.accessed ? ` Accessed ${accessedText(s.accessed, "mla")}.` : "";
      if (s.type === "book") return `${head}${it(s.title.trim())}.${ed ? ` ${ed},` : ""} ${[s.publisher, s.year].filter(Boolean).join(", ")}.`.replace(/\s+\./, ".");
      const where = [it(s.container), s.volume ? `vol. ${s.volume}` : "", s.issue ? `no. ${s.issue}` : "", s.type === "website" ? dateLong(s, "mla") : s.year, s.pages ? `pp. ${pagesDash(s.pages)}` : "", (doi || s.url || "").replace(/^https?:\/\//, "")].filter(Boolean).join(", ");
      return `${head}“${end(s.title.trim())}” ${where}.${s.type === "website" ? acc : ""}`;
    }
    case "chicago": {
      const names = A.map((p, i) => (i === 0 ? (p.given ? `${p.family}, ${p.given}` : p.family) : `${p.given} ${p.family}`.trim()));
      const au = names.length > 10 ? `${names.slice(0, 7).join(", ")}, et al` : names.length === 2 ? `${names[0]}, and ${names[1]}` : join(names, "and");
      const head = au ? `${end(au)} ` : "";
      if (s.type === "book") return `${head}${it(s.title.trim())}.${ed ? ` ${ed}` : ""} ${[s.publisher, s.year].filter(Boolean).join(", ")}.${link ? ` ${link}.` : ""}`;
      if (s.type === "article") return `${head}“${end(s.title.trim())}” ${it(s.container)}${s.volume ? ` ${s.volume}` : ""}${s.issue ? `, no. ${s.issue}` : ""}${s.year ? ` (${s.year})` : ""}${s.pages ? `: ${pagesDash(s.pages)}` : ""}.${link ? ` ${link}.` : ""}`;
      return `${head}“${end(s.title.trim())}” ${s.container ? `${s.container}. ` : ""}${dateLong(s, "chicago") ? `${dateLong(s, "chicago")}. ` : s.accessed ? `Accessed ${accessedText(s.accessed, "chicago")}. ` : ""}${link ? `${link}.` : ""}`.trim();
    }
    case "harvard": {
      const names = A.map((p) => (p.given ? `${p.family}, ${initials(p.given, false)}` : p.family));
      const au = names.length > 3 ? `${names[0]} et al.` : join(names, "and", false);
      const head = `${au || it(s.title.trim())} (${s.year || "no date"})`;
      if (s.type === "article") return `${head} '${s.title.trim()}', ${it(s.container)}${s.volume ? `, ${s.volume}` : ""}${s.issue ? `(${s.issue})` : ""}${s.pages ? `, pp. ${pagesDash(s.pages)}` : ""}.${doi ? ` doi: ${doi.replace("https://doi.org/", "")}.` : ""}`;
      if (s.type === "website") return `${head} ${au ? `${it(s.title.trim())}. ` : ""}Available at: ${s.url ?? ""}${s.accessed ? ` (Accessed: ${accessedText(s.accessed, "harvard")})` : ""}.`;
      return `${head} ${au ? `${it(s.title.trim())}. ` : ""}${ed ? `${ed} ` : ""}${s.publisher ? `${s.publisher}.` : ""}`.trim();
    }
    case "ieee": {
      const names = A.map((p) => `${p.given ? `${initials(p.given)} ` : ""}${p.family}`);
      const au = names.length > 6 ? `${names[0]} et al.` : join(names, "and");
      const head = au ? `${au}, ` : "";
      const mon = s.month ? `${MONTHS[+s.month - 1].slice(0, 3)}${+s.month === 5 ? "" : "."} ` : "";
      if (s.type === "book") return `${head}${it(s.title.trim())}${ed ? `, ${ed}` : ""}. ${[s.publisher, s.year].filter(Boolean).join(", ")}.`;
      if (s.type === "article") return `${head}“${s.title.trim()},” ${it(s.container)}${s.volume ? `, vol. ${s.volume}` : ""}${s.issue ? `, no. ${s.issue}` : ""}${s.pages ? `, pp. ${pagesDash(s.pages)}` : ""}${s.year ? `, ${mon}${s.year}` : ""}${s.doi ? `, doi: ${doiUrl(s.doi).replace("https://doi.org/", "")}` : ""}.`;
      return `${head}“${s.title.trim()},” ${s.container ? `${it(s.container)}. ` : ""}${s.accessed ? `Accessed: ${accessedText(s.accessed, "ieee")}. ` : ""}[Online]. Available: ${s.url ?? ""}`;
    }
    case "bibtex": return toBibtex(s);
  }
}

export function toBibtex(s: Source): string {
  const kind = s.type === "article" ? "article" : s.type === "book" ? "book" : s.type === "chapter" ? "incollection" : "misc";
  const word = (s.title.match(/[A-Za-z]{4,}/)?.[0] ?? "ref").toLowerCase();
  const key = `${(s.authors[0]?.family ?? "anon").toLowerCase().replace(/[^a-z]/g, "")}${s.year ?? ""}${word}`;
  const f: [string, string | undefined][] = [
    ["author", s.authors.map((p) => (p.given ? `${p.family}, ${p.given}` : `{${p.family}}`)).join(" and ")],
    ["title", s.title], [kind === "article" ? "journal" : kind === "incollection" ? "booktitle" : kind === "misc" ? "howpublished" : "", s.container],
    ["editor", s.editors?.map((p) => `${p.family}, ${p.given}`).join(" and ")], ["publisher", s.publisher], ["edition", s.edition], ["year", s.year], ["month", s.month],
    ["volume", s.volume], ["number", s.issue], ["pages", s.pages?.replace(/\s*[-–—]+\s*/g, "--")], ["doi", s.doi], ["url", s.url], ["urldate", s.accessed],
  ];
  return `@${kind}{${key},\n${f.filter(([k, v]) => k && v).map(([k, v]) => `  ${k} = {${v}}`).join(",\n")}\n}`;
}

/** Parse BibTeX entries (braced or quoted values; @string and comments ignored). */
export function parseBibtex(src: string): Source[] {
  const out: Source[] = [];
  const re = /@(\w+)\s*\{\s*([^,\s]*)\s*,/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const kind = m[1].toLowerCase();
    if (kind === "string" || kind === "comment" || kind === "preamble") continue;
    // Find the end of this entry by brace depth.
    let i = re.lastIndex, depth = 1;
    for (; i < src.length && depth; i++) { if (src[i] === "{") depth++; else if (src[i] === "}") depth--; }
    const body = src.slice(re.lastIndex, i - 1);
    re.lastIndex = i;
    const fields: Record<string, string> = {};
    let j = 0;
    while (j < body.length) {
      const fm = /\s*,?\s*([A-Za-z_-]+)\s*=\s*/y;
      fm.lastIndex = j;
      const f = fm.exec(body);
      if (!f) break;
      j = fm.lastIndex;
      let val = "";
      if (body[j] === "{") { let d = 0; const st = j; for (; j < body.length; j++) { if (body[j] === "{") d++; else if (body[j] === "}" && --d === 0) { j++; break; } } val = body.slice(st + 1, j - 1); }
      else if (body[j] === '"') { const st = ++j; while (j < body.length && body[j] !== '"') j++; val = body.slice(st, j++); }
      else { const st = j; while (j < body.length && body[j] !== ",") j++; val = body.slice(st, j).trim(); }
      fields[f[1].toLowerCase()] = val.replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
    }
    const type: SourceType = kind === "article" ? "article" : kind === "book" ? "book" : kind === "incollection" || kind === "inbook" ? "chapter" : fields.url ? "website" : "book";
    const monthIdx = fields.month ? (/^\d+$/.test(fields.month) ? fields.month : String(MONTHS.findIndex((x) => x.toLowerCase().startsWith(fields.month.toLowerCase().slice(0, 3))) + 1 || "")) : undefined;
    out.push({
      type, authors: fields.author ? fields.author.split(/\s+and\s+/).map(parsePerson) : [], editors: fields.editor ? fields.editor.split(/\s+and\s+/).map(parsePerson) : undefined,
      title: fields.title ?? "", container: fields.journal ?? fields.booktitle ?? fields.howpublished, publisher: fields.publisher, year: fields.year, month: monthIdx || undefined,
      volume: fields.volume, issue: fields.number, pages: fields.pages?.replace(/-+/g, "–"), url: fields.url, doi: fields.doi, accessed: fields.urldate, edition: fields.edition,
    });
  }
  return out;
}
