import { defineTool } from "../define";
import type { ToolInput } from "../schema";

type T = "text-transform" | "text-analyze" | "generator";
const tool = (
  id: string, slug: string, name: string, template: T, group: string | undefined, icon: string, popularity: number, summary: string,
  tags: string[], aliases: string[], faq: [string, string], related: string[],
): ToolInput => defineTool({
  id, slug, name, template, category: id.split(".")[0] as ToolInput["category"], ...(group ? { group } : {}), icon, popularity, summary, tags, aliases,
  verbs: [template === "generator" ? "generate" : template === "text-analyze" ? "analyze" : "convert"], presets: [], faq: [faq], related, addedAt: "2026-12-14",
});

const CSV_FAQ: [string, string] = ["Can I paste straight from Excel or Google Sheets?", "Yes. Copied cells arrive tab-separated and the delimiter is detected automatically."];

export const dataDevTools: ToolInput[] = [
  tool("data.csv-deduplicate", "remove-duplicate-rows-csv", "Remove Duplicate Rows (CSV)", "text-transform", "Clean", "ListX", 54,
    "Remove duplicate rows from CSV or pasted spreadsheet data, comparing whole rows or chosen columns.",
    ["csv", "duplicates", "dedupe", "rows"], ["remove duplicates csv", "dedupe csv", "excel remove duplicates online", "unique rows"], CSV_FAQ, ["data.csv-filter", "text.remove-duplicate-lines"]),
  tool("data.csv-column-selector", "csv-column-selector", "CSV Column Selector & Reorder", "text-transform", "Clean", "Rows3", 38,
    "Keep, remove or reorder CSV columns by name, number or spreadsheet letter.",
    ["csv", "columns", "select", "reorder"], ["remove column from csv", "extract columns csv", "reorder csv columns"], CSV_FAQ, ["data.csv-filter"]),
  tool("data.csv-filter", "csv-filter", "CSV Row Filter", "text-transform", "Clean", "Target", 42,
    "Keep only the CSV rows where a column matches a condition: greater than, contains, empty, regex and more.",
    ["csv", "filter", "rows", "query"], ["filter csv rows", "csv query online", "filter spreadsheet"], CSV_FAQ, ["data.csv-sorter", "data.csv-column-selector"]),
  tool("data.csv-sorter", "csv-sorter", "CSV Sorter", "text-transform", "Clean", "ArrowDownAZ", 40,
    "Sort CSV rows by any column, as numbers or in natural text order, ascending or descending.",
    ["csv", "sort", "order", "rows"], ["sort csv by column", "sort csv online", "order spreadsheet rows"], CSV_FAQ, ["data.csv-filter"]),
  tool("data.csv-transpose", "transpose-csv", "Transpose CSV (Rows ↔ Columns)", "text-transform", "Clean", "Rows3", 30,
    "Swap rows and columns of CSV or pasted spreadsheet data.",
    ["csv", "transpose", "pivot", "swap"], ["transpose csv", "swap rows and columns", "flip table"], CSV_FAQ, ["data.csv-column-selector"]),
  tool("data.csv-profiler", "csv-profiler", "CSV Profiler (Column Summary)", "text-analyze", "Analyse", "ChartBar", 36,
    "See each column's type, empty cells, unique values, min, max, mean and most common values.",
    ["csv", "profile", "summary", "statistics"], ["csv summary", "analyze csv online", "csv statistics", "data profiling"], CSV_FAQ, ["data.csv-filter", "data.csv-deduplicate"]),
  tool("data.csv-to-sql", "csv-to-sql", "CSV to SQL (CREATE + INSERT)", "text-transform", "Convert", "Cylinder", 46,
    "Turn CSV into CREATE TABLE and INSERT statements for PostgreSQL, MySQL, SQLite or SQL Server.",
    ["csv", "sql", "insert", "database"], ["csv to sql insert", "csv to mysql", "csv to postgres", "generate insert statements"],
    ["How are column types chosen?", "From the values: whole numbers, decimals, true/false and dates get matching types; everything else is text."], ["developer.sql-formatter", "developer.csv-to-json"]),
  tool("developer.markdown-table", "markdown-table-generator", "Markdown Table Generator & Formatter", "text-transform", "Format", "Table2", 44,
    "Turn CSV or copied spreadsheet cells into a Markdown table, or tidy an existing one with aligned columns.",
    ["markdown", "table", "readme", "github"], ["csv to markdown table", "excel to markdown", "markdown table formatter"],
    ["Does it work for GitHub READMEs?", "Yes. It writes standard pipe tables with alignment markers that GitHub, GitLab and most editors render."], ["data.csv-to-sql"]),
  tool("developer.json-diff", "json-diff", "JSON Diff (Compare JSON)", "text-analyze", "Format", "GitCompare", 46,
    "Compare two JSON documents and list every added, removed and changed value by path.",
    ["json", "diff", "compare", "changes"], ["compare json", "json compare online", "json difference"],
    ["Does key order matter?", "No. Objects are compared by key; array order matters unless you turn on “ignore order”."], ["developer.json-formatter", "text.text-diff"]),
  tool("developer.jsonpath-tester", "jsonpath-tester", "JSONPath Tester", "text-analyze", "Format", "Braces", 36,
    "Run JSONPath queries with wildcards, recursive search, slices and filters, and see each match's path.",
    ["jsonpath", "json", "query", "filter"], ["jsonpath online", "json query", "jsonpath evaluator"],
    ["Which syntax is supported?", "$, dot and bracket keys, indexes, [*], .., slices, unions and filters like [?(@.price < 10)]."], ["developer.json-formatter", "developer.json-diff"]),
  tool("developer.gitignore-generator", "gitignore-generator", ".gitignore Generator", "generator", "Generate", "Code2", 40,
    "Build a .gitignore for Node, Python, Java, Go, Rust, Android, iOS, Unity and editors in one go.",
    ["gitignore", "git", "ignore", "repository"], ["gitignore template", "create gitignore", "gitignore for node"],
    ["Where does the file go?", "Save it as .gitignore in the top folder of your repository."], ["developer.env-checker"]),
  tool("developer.env-checker", "env-file-checker", ".env File Checker", "text-analyze", "Format", "KeySquare", 32,
    "Check a .env file for typos, duplicates, unquoted spaces and keys missing from .env.example, with values hidden.",
    ["env", "dotenv", "config", "secrets"], ["dotenv validator", "compare env files", "env example checker"],
    ["Is it safe to paste secrets?", "The check runs in your browser and nothing is sent anywhere; values are hidden in the report by default."], ["developer.gitignore-generator"]),
  tool("web-seo.sitemap-generator", "sitemap-generator", "XML Sitemap Generator", "generator", undefined, "Link2", 44,
    "Make a valid sitemap.xml from a list of pages, with last-modified date, change frequency and priority.",
    ["sitemap", "seo", "xml", "google"], ["sitemap xml generator", "create sitemap", "sitemap maker"],
    ["How many URLs can a sitemap hold?", "Up to 50,000 URLs and 50 MB; split bigger sites into several sitemaps."], ["web-seo.robots-txt", "web-seo.meta-tags"]),
];
