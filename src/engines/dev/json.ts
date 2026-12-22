/**
 * JSON formatter with its own small parser, so that:
 * - numbers and strings are kept exactly as written (no precision loss on big integers),
 * - error messages and line/column positions are the same in every browser.
 */

type JsonNode =
  | { t: "obj"; entries: { keyRaw: string; key: string; value: JsonNode }[] }
  | { t: "arr"; items: JsonNode[] }
  | { t: "lit"; raw: string };

export class JsonSyntaxError extends Error {
  constructor(
    message: string,
    readonly position: number,
    readonly line: number,
    readonly column: number,
  ) {
    super(message);
    this.name = "JsonSyntaxError";
  }
}

const NUMBER_RE = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const HEX4_RE = /^[0-9a-fA-F]{4}$/;

function lineCol(text: string, pos: number): { line: number; column: number } {
  let line = 1;
  let lastNl = -1;
  for (let i = 0; i < pos && i < text.length; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      lastNl = i;
    }
  }
  return { line, column: pos - lastNl };
}

function parse(text: string): JsonNode {
  let i = 0;
  const fail = (message: string, at = i): never => {
    const { line, column } = lineCol(text, at);
    throw new JsonSyntaxError(message, at, line, column);
  };
  const ws = () => {
    while (i < text.length) {
      const c = text[i];
      if (c === " " || c === "\t" || c === "\n" || c === "\r") i++;
      else break;
    }
  };
  const unexpected = (): never => {
    const c = text[i];
    if (c === undefined) return fail("Unexpected end of input");
    if (c === "'") return fail("Strings must use double quotes (\"), not single quotes");
    if (c === "/") return fail("Comments are not allowed in JSON");
    return fail(`Unexpected character ${JSON.stringify(c)}`);
  };

  const string = (): string => {
    const start = i;
    i++; // opening quote
    for (;;) {
      const c = text[i];
      if (c === undefined) return fail("Unterminated string", start);
      if (c === '"') {
        i++;
        return text.slice(start, i);
      }
      if (c === "\\") {
        const e = text[i + 1];
        if (e !== undefined && '"\\/bfnrt'.includes(e)) i += 2;
        else if (e === "u" && HEX4_RE.test(text.slice(i + 2, i + 6))) i += 6;
        else return fail("Invalid escape sequence in string");
      } else if (c.charCodeAt(0) < 0x20) {
        return fail("Line breaks and tabs inside strings must be escaped (\\n, \\t)");
      } else i++;
    }
  };

  const value = (depth: number): JsonNode => {
    if (depth > 2000) return fail("JSON is nested too deeply");
    ws();
    const c = text[i];
    if (c === "{") {
      i++;
      const entries: { keyRaw: string; key: string; value: JsonNode }[] = [];
      ws();
      if (text[i] === "}") {
        i++;
        return { t: "obj", entries };
      }
      for (;;) {
        ws();
        if (text[i] !== '"') {
          if (text[i] === "}" && entries.length) return fail("Trailing comma is not allowed");
          if (text[i] === "'") return unexpected();
          return fail("Expected a property name in double quotes");
        }
        const keyRaw = string();
        ws();
        if (text[i] !== ":") return fail("Expected ':' after property name");
        i++;
        const v = value(depth + 1);
        entries.push({ keyRaw, key: JSON.parse(keyRaw) as string, value: v });
        ws();
        if (text[i] === ",") {
          i++;
          continue;
        }
        if (text[i] === "}") {
          i++;
          return { t: "obj", entries };
        }
        return text[i] === undefined
          ? fail("Unexpected end of input: missing '}'")
          : fail("Expected ',' or '}' after property value");
      }
    }
    if (c === "[") {
      i++;
      const items: JsonNode[] = [];
      ws();
      if (text[i] === "]") {
        i++;
        return { t: "arr", items };
      }
      for (;;) {
        ws();
        if (text[i] === "]" && items.length) return fail("Trailing comma is not allowed");
        items.push(value(depth + 1));
        ws();
        if (text[i] === ",") {
          i++;
          continue;
        }
        if (text[i] === "]") {
          i++;
          return { t: "arr", items };
        }
        return text[i] === undefined
          ? fail("Unexpected end of input: missing ']'")
          : fail("Expected ',' or ']' after array item");
      }
    }
    if (c === '"') return { t: "lit", raw: string() };
    if (c === "-" || (c !== undefined && c >= "0" && c <= "9")) {
      NUMBER_RE.lastIndex = i;
      const m = NUMBER_RE.exec(text);
      if (!m) return fail("Invalid number");
      i += m[0].length;
      return { t: "lit", raw: m[0] };
    }
    for (const kw of ["true", "false", "null"]) {
      if (text.startsWith(kw, i)) {
        i += kw.length;
        return { t: "lit", raw: kw };
      }
    }
    return unexpected();
  };

  const root = value(0);
  ws();
  if (i < text.length) fail("Unexpected content after the end of the JSON value");
  return root;
}

export type JsonIndent = 2 | 4 | "tab" | "minify";

function serialize(node: JsonNode, unit: string, sortKeys: boolean, level: number): string {
  if (node.t === "lit") return node.raw;
  const pretty = unit !== "";
  const pad = pretty ? unit.repeat(level + 1) : "";
  const end = pretty ? unit.repeat(level) : "";
  const nl = pretty ? "\n" : "";
  if (node.t === "arr") {
    if (!node.items.length) return "[]";
    return `[${nl}${node.items.map((v) => pad + serialize(v, unit, sortKeys, level + 1)).join(`,${nl}`)}${nl}${end}]`;
  }
  if (!node.entries.length) return "{}";
  const entries = sortKeys
    ? [...node.entries].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    : node.entries;
  const sep = pretty ? ": " : ":";
  return `{${nl}${entries.map((e) => pad + e.keyRaw + sep + serialize(e.value, unit, sortKeys, level + 1)).join(`,${nl}`)}${nl}${end}}`;
}

export type FormatResult =
  | { ok: true; output: string }
  | { ok: false; error: { message: string; line: number; column: number; position: number } };

export function formatJson(input: string, options: { indent: JsonIndent; sortKeys?: boolean }): FormatResult {
  if (!input.trim())
    return { ok: false, error: { message: "Enter some JSON to format", line: 1, column: 1, position: 0 } };
  try {
    const tree = parse(input.replace(/^﻿/, ""));
    const unit = options.indent === "minify" ? "" : options.indent === "tab" ? "\t" : " ".repeat(options.indent);
    return { ok: true, output: serialize(tree, unit, options.sortKeys ?? false, 0) };
  } catch (e) {
    if (e instanceof JsonSyntaxError)
      return { ok: false, error: { message: e.message, line: e.line, column: e.column, position: e.position } };
    if (e instanceof RangeError)
      return { ok: false, error: { message: "JSON is nested too deeply to format", line: 1, column: 1, position: 0 } };
    throw e;
  }
}
