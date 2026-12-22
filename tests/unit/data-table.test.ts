import { describe, expect, it } from "vitest";
import {
  buildSitemap, columnList, csvToSql, dedupeRows, detectDelimiter, filterRows, jsonDiff, jsonPath, parseEnv, parseMarkdownTable, profile,
  readCsv, sortRows, toMarkdownTable, transpose, writeCsv,
} from "@/engines/dev/table";

const ROWS = readCsv("name,city,amount\nAsha,Pune,1250.5\nBen,London,980\nasha ,Pune,1250.5\nChen,Singapore,\nDiego,Madrid,2100");

describe("table engine", () => {
  it("detects delimiters and round-trips quoting", () => {
    expect(detectDelimiter("a\tb\tc\n1\t2\t3")).toBe("\t");
    expect(detectDelimiter("a;b\n1,5;2")).toBe(";");
    expect(readCsv(writeCsv([["a,b", 'say "hi"', "x"]]))).toEqual([["a,b", 'say "hi"', "x"]]);
  });
  it("resolves columns by name, number, letter and range", () => {
    expect(columnList("city, 1, C", ROWS[0], 3)).toEqual([1, 0, 2]);
    expect(columnList("A-B", ROWS[0], 3)).toEqual([0, 1]);
    expect(() => columnList("nope", ROWS[0], 3)).toThrow();
  });
  it("dedupes, filters, sorts and transposes", () => {
    expect(dedupeRows(ROWS, { header: true, ignoreCase: true, trim: true }).removed).toBe(1);
    expect(dedupeRows(ROWS, { header: true }).removed).toBe(0);
    const f = filterRows(ROWS, { header: true, col: 2, op: "gt", value: "1000" });
    expect(f.rows.slice(1).map((r) => r[0])).toEqual(["Asha", "asha ", "Diego"]);
    const s = sortRows(ROWS, { header: true, col: 2, mode: "auto", desc: true });
    expect(s.slice(1).map((r) => r[0])).toEqual(["Diego", "Asha", "asha ", "Ben", "Chen"]);
    expect(transpose([["a", "b"], ["1", "2"]])).toEqual([["a", "1"], ["b", "2"]]);
  });
  it("profiles columns", () => {
    const p = profile(ROWS, true);
    expect(p[2]).toMatchObject({ name: "amount", type: "decimal", empty: 1, min: "980", max: "2100" });
    expect(p[1].unique).toBe(4);
  });
  it("writes SQL with types, escaping and NULLs", () => {
    const sql = csvToSql(readCsv("id,name,ok\n1,O'Brien,yes\n2,,no"), { table: "t", dialect: "postgres", header: true, create: true, batch: 100 });
    expect(sql).toContain('"id" BIGINT');
    expect(sql).toContain('"ok" BOOLEAN');
    expect(sql).toContain("(1, 'O''Brien', TRUE)");
    expect(sql).toContain("(2, NULL, FALSE)");
  });
  it("makes and reads Markdown tables", () => {
    const md = toMarkdownTable([["Plan", "Price"], ["Free", "0"], ["Team | Pro", "12.5"]], { header: true, align: "auto", pretty: true });
    expect(md.split("\n")[1]).toBe("| ----------- | ----: |");
    expect(parseMarkdownTable(md)).toEqual([["Plan", "Price"], ["Free", "0"], ["Team | Pro", "12.5"]]);
  });
  it("diffs JSON by path", () => {
    const d = jsonDiff({ a: 1, b: [1, 2], c: { d: "x" } }, { a: 2, b: [1, 2, 3], c: {}, e: null });
    expect(d.map((c) => `${c.kind} ${c.path}`)).toEqual(["changed $.a", "added $.b[2]", "removed $.c.d", "added $.e"]);
    expect(jsonDiff([1, 2], [2, 1], { ignoreOrder: true })).toEqual([]);
  });
  it("evaluates JSONPath", () => {
    const doc = { store: { book: [{ t: "A", p: 5, tags: ["x"] }, { t: "B", p: 15 }, { t: "C", p: 8 }], bike: { p: 100 } } };
    expect(jsonPath(doc, "$.store.book[*].t").map((n) => n.value)).toEqual(["A", "B", "C"]);
    expect(jsonPath(doc, "$..p").map((n) => n.value)).toEqual([5, 15, 8, 100]);
    expect(jsonPath(doc, "$.store.book[?(@.p < 10)].t").map((n) => n.value)).toEqual(["A", "C"]);
    expect(jsonPath(doc, "$.store.book[?(@.tags)].t").map((n) => n.value)).toEqual(["A"]);
    expect(jsonPath(doc, "$.store.book[-1:].t")[0].value).toBe("C");
    expect(jsonPath(doc, "$.store.book[0,2]['t']").map((n) => n.path)).toEqual(["$.store.book[0].t", "$.store.book[2].t"]);
    expect(() => jsonPath(doc, "store")).toThrow();
  });
  it("checks .env files", () => {
    const r = parseEnv('A=1\nB="two words"\nC=bad value\nA=2\n1X=3\nnot a line');
    expect(r.entries.find((e) => e.key === "B")?.value).toBe("two words");
    expect(r.problems).toHaveLength(4);
  });
  it("builds sitemaps", () => {
    const s = buildSitemap(["/", "/a#x", "/a", "mailto:x@y.z", "/q?a=1&b=2"], { base: "https://ex.com", priority: "0.5" });
    expect(s.count).toBe(3);
    expect(s.bad).toEqual(["mailto:x@y.z"]);
    expect(s.xml).toContain("<loc>https://ex.com/q?a=1&amp;b=2</loc>");
  });
});

import { keywordDensity, redirectRules, textWidth } from "@/tool-ui/configs/text-5";
describe("web and SEO helpers", () => {
  it("estimates widths and keyword density", () => {
    expect(textWidth("WWW", 20)).toBeGreaterThan(textWidth("iii", 20));
    const k = keywordDensity("Free tools. Free PDF tools! The free tools.", 2, true);
    expect(k.rows[0]).toEqual(["free tools", 2]);
    expect(keywordDensity("a b a", 1, false).rows[0]).toEqual(["a", 2]);
  });
  it("writes redirect rules", () => {
    expect(redirectRules("/old /new", "apache", "301").out).toBe("RewriteEngine On\nRewriteRule ^old$ /new [R=301,L]");
    expect(redirectRules("https://x.com/a.html -> /a", "nginx", "302").out).toContain("location = /a.html {\n    return 302 /a;");
    expect(JSON.parse(redirectRules("/a /b", "vercel", "301").out).redirects[0]).toEqual({ source: "/a", destination: "/b", permanent: true });
  });
});
