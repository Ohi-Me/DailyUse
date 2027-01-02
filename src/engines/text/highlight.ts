/** Small language-neutral code highlighter (C-like, Python, SQL, shell): good enough for a picture, not a parser. */
export type TokenKind = "plain" | "keyword" | "string" | "number" | "comment" | "call";
export interface Token { text: string; kind: TokenKind }

const KEYWORDS = new Set(("abstract and as async await boolean break case catch char class const continue def default delete do double elif else enum except export extends false False final finally float fn for from func function global if implements import in int interface is lambda let long match mut namespace new nil None not null or package pass private protected public pub raise return self static string struct super switch this throw throws true True try type typeof undefined union use using var void when while with yield " +
  "SELECT FROM WHERE JOIN LEFT RIGHT INNER OUTER ON GROUP BY ORDER HAVING LIMIT INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER AND OR NOT NULL AS DISTINCT UNION ALL").split(" "));

// Order matters: comments, then strings, then numbers, then words. A # starts a comment only after a space or at a line start (not #fff or #include).
const TOKEN = /(\/\*[\s\S]*?(?:\*\/|$(?![\s\S]))|\/\/[^\n]*|(?<=^|\s)#(?=\s|!)[^\n]*|(?<=^|\s)--(?=\s)[^\n]*)|("""[\s\S]*?(?:"""|$(?![\s\S]))|'''[\s\S]*?(?:'''|$(?![\s\S]))|`(?:\\[\s\S]|[^`\\])*(?:`|$(?![\s\S]))|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b(?:0[xX][\da-fA-F]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\b)|([A-Za-z_$][\w$]*)/gm;

/** Tokens per line; joining every token's text gives back the source. */
export function highlight(code: string): Token[][] {
  const lines: Token[][] = [[]];
  const push = (text: string, kind: TokenKind) => text.split("\n").forEach((part, i) => {
    if (i) lines.push([]);
    if (part) lines[lines.length - 1].push({ text: part, kind });
  });
  let at = 0;
  const src = code.replace(/\r\n?/g, "\n");
  for (const m of src.matchAll(TOKEN)) {
    if (m.index > at) push(src.slice(at, m.index), "plain");
    at = m.index + m[0].length;
    push(m[0], m[1] ? "comment" : m[2] ? "string" : m[3] ? "number" : KEYWORDS.has(m[0]) ? "keyword" : /^\s*\(/.test(src.slice(at, at + 4)) ? "call" : "plain");
  }
  push(src.slice(at), "plain");
  return lines;
}
