import { calcEvaluate } from "@/engines/calc/expr";

const n = (s: string) => Number(s.replace(/,/g, ""));
const NUM = String.raw`(\d[\d,]*(?:\.\d+)?)`;
const show = (x: number) => (Number.isInteger(x) ? x : Number(x.toPrecision(10))).toLocaleString("en-IN", { maximumFractionDigits: 6 });

/** Answers plain sums typed into search ("18% of 2499", "1200 + 5%", "12*8"). Returns null for anything else. */
export function instantAnswer(query: string): { text: string; copy: string } | null {
  const q = query.trim().toLowerCase().replace(/=$/, "").trim();
  if (!/\d/.test(q) || q.length > 60) return null;
  const done = (value: number) => (Number.isFinite(value) ? { text: `${query.trim().replace(/\s*=$/, "")} = ${show(value)}`, copy: String(Number(value.toPrecision(12))) } : null);

  let m = q.match(new RegExp(String.raw`^${NUM}\s*(?:%|percent)\s*(of|off)\s*${NUM}$`));
  if (m) return done(m[2] === "of" ? (n(m[1]) / 100) * n(m[3]) : n(m[3]) * (1 - n(m[1]) / 100));
  m = q.match(new RegExp(String.raw`^${NUM}\s*([+-])\s*${NUM}\s*%$`));
  if (m) return done(n(m[1]) * (1 + ((m[2] === "+" ? 1 : -1) * n(m[3])) / 100));

  const sum = q.replace(/(\d),(?=\d)/g, "$1").replace(/[x×]/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  // Phone numbers, dates and fractions such as 2026-12-22 or 22/12/2026 are not sums.
  if (!/^[\d\s.+\-*/^()]+$/.test(sum) || !/\d[\s)]*[+\-*/^]/.test(sum) || /^\d+([-/]\d+){2,}$|^\d{4,}-\d+$/.test(sum)) return null;
  try {
    return done(calcEvaluate(sum));
  } catch {
    return null;
  }
}
