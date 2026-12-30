/** A small, safe maths expression compiler (no eval): numbers, x (or another variable), + − × ÷ ^ %, implicit
 * multiplication (2x, 3(x+1), x sin x), functions and constants. Compiles once to a closure for fast plotting. */

type Node =
  | { k: "n"; v: number }
  | { k: "v" }
  | { k: "u"; a: Node }
  | { k: "b"; op: string; a: Node; b: Node }
  | { k: "f"; name: string; args: Node[] };

const FUNCS: Record<string, (...a: number[]) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sec: (x) => 1 / Math.cos(x), csc: (x) => 1 / Math.sin(x), cot: (x) => 1 / Math.tan(x),
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2,
  floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign, min: Math.min, max: Math.max, pow: Math.pow,
  fact: (n) => factorial(n), ncr: (n, r) => factorial(n) / (factorial(r) * factorial(n - r)), npr: (n, r) => factorial(n) / factorial(n - r),
};

/** n! for whole numbers up to 170 (NaN otherwise). */
function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
const CONSTS: Record<string, number> = { pi: Math.PI, π: Math.PI, e: Math.E, tau: 2 * Math.PI };

export class ExprError extends Error {}

/** Split run-together names like "sinx" or "xcosx" into known pieces; unknown names stay whole. */
function splitName(id: string, variable: string): string[] {
  const known = (w: string) => w === variable || w.toLowerCase() in FUNCS || w.toLowerCase() in CONSTS;
  if (known(id)) return [id];
  const out: string[] = [];
  let rest = id;
  while (rest) {
    const digits = /^\d+/.exec(rest)?.[0];
    if (digits) { out.push(digits); rest = rest.slice(digits.length); continue; }
    let k = rest.length;
    while (k > 0 && !known(rest.slice(0, k))) k--;
    if (!k) return [id];
    out.push(rest.slice(0, k));
    rest = rest.slice(k);
  }
  return out;
}

function tokenize(src: string, variable: string): string[] {
  const s = src.replace(/\*\*/g, "^").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-").replace(/√/g, "sqrt");
  const out: string[] = [];
  const re = /\s*(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|[a-zA-Zπ_][a-zA-Z0-9_]*|[-+*/^%(),!])/y;
  let pos = 0;
  while (pos < s.length) {
    if (!s.slice(pos).trim()) break;
    re.lastIndex = pos;
    const m = re.exec(s);
    if (!m) throw new ExprError(`Can't read “${s.slice(pos).trim().slice(0, 12)}”.`);
    if (/^[a-zA-Zπ_]/.test(m[1])) out.push(...splitName(m[1], variable)); else out.push(m[1]);
    pos = re.lastIndex;
  }
  return out;
}

export function parse(src: string, variable = "x"): Node {
  const t = tokenize(src, variable);
  if (!t.length) throw new ExprError("Type an expression.");
  let i = 0;
  const peek = () => t[i];
  const eat = (x?: string) => { const v = t[i]; if (x && v !== x) throw new ExprError(`Expected “${x}”${v ? ` but found “${v}”` : " at the end"}.`); i++; return v; };
  const startsPrimary = (tok: string | undefined) => !!tok && (/^[\d.]/.test(tok) || /^[a-zA-Zπ_]/.test(tok) || tok === "(");

  // expr := term (('+'|'-') term)*
  function expr(): Node { let a = term(); while (peek() === "+" || peek() === "-") { const op = eat(); a = { k: "b", op, a, b: term() }; } return a; }
  // term := unary (('*'|'/'|'%') unary | implicit unary)*
  function term(): Node {
    let a = unary();
    for (;;) {
      const p = peek();
      if (p === "*" || p === "/" || p === "%") { eat(); a = { k: "b", op: p, a, b: unary() }; }
      else if (startsPrimary(p)) a = { k: "b", op: "*", a, b: power() };
      else return a;
    }
  }
  function unary(): Node { if (peek() === "-") { eat(); return { k: "u", a: unary() }; } if (peek() === "+") { eat(); return unary(); } return power(); }
  // power := postfix ('^' unary)?   (right-associative, so 2^-1 and 2^3^2 work)
  function power(): Node { const a = postfix(); if (peek() === "^") { eat(); return { k: "b", op: "^", a, b: unary() }; } return a; }
  function postfix(): Node { let a = primary(); while (peek() === "!") { eat(); a = { k: "f", name: "fact", args: [a] }; } return a; }
  function primary(): Node {
    const tok = peek();
    if (tok === undefined) throw new ExprError("The expression ends too early.");
    if (tok === "(") { eat(); const e = expr(); eat(")"); return e; }
    if (/^[\d.]/.test(tok)) { eat(); const v = Number(tok); if (!Number.isFinite(v)) throw new ExprError(`Bad number “${tok}”.`); return { k: "n", v }; }
    if (/^[a-zA-Zπ_]/.test(tok)) {
      eat();
      const name = tok.toLowerCase();
      if (tok === variable) return { k: "v" };
      if (name in FUNCS) {
        if (peek() === "(") {
          eat(); const args = [expr()]; while (peek() === ",") { eat(); args.push(expr()); } eat(")");
          return { k: "f", name, args };
        }
        // sin x, sin 2x: applies to the next power-level term
        // so "sin 2x" is sin(2x), while "sin x cos x" stops before the next function.
        let arg = power();
        while (startsPrimary(peek()) && !(peek()!.toLowerCase() in FUNCS)) arg = { k: "b", op: "*", a: arg, b: power() };
        return { k: "f", name, args: [arg] };
      }
      if (name in CONSTS) return { k: "n", v: CONSTS[name] };
      throw new ExprError(`Unknown name “${tok}”. Use ${variable} as the variable.`);
    }
    throw new ExprError(`Unexpected “${tok}”.`);
  }
  const node = expr();
  if (i < t.length) throw new ExprError(`Unexpected “${t[i]}”.`);
  return node;
}

function fact(n: number): number { if (n < 0 || !Number.isInteger(n)) return NaN; let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; }

function build(n: Node): (x: number) => number {
  switch (n.k) {
    case "n": { const v = n.v; return () => v; }
    case "v": return (x) => x;
    case "u": { const a = build(n.a); return (x) => -a(x); }
    case "b": {
      const a = build(n.a), b = build(n.b);
      switch (n.op) {
        case "+": return (x) => a(x) + b(x);
        case "-": return (x) => a(x) - b(x);
        case "*": return (x) => a(x) * b(x);
        case "/": return (x) => a(x) / b(x);
        case "%": return (x) => a(x) % b(x);
        default: return (x) => a(x) ** b(x);
      }
    }
    case "f": {
      const args = n.args.map(build);
      const f = n.name === "fact" ? fact : FUNCS[n.name];
      if (args.length === 1) { const a = args[0]; return (x) => f(a(x)); }
      return (x) => f(...args.map((g) => g(x)));
    }
  }
}

/** Compile an expression in one variable. Throws ExprError with a friendly message. */
export function compile(src: string, variable = "x"): (x: number) => number {
  // Graphs run the expression thousands of times, so a pasted wall of text would freeze the page.
  if (src.length > 2000) throw new ExprError("This expression is too long. Keep it under 2,000 characters.");
  return build(parse(src, variable));
}

/** Composite Simpson's rule with n (even) intervals. */
export function integrate(f: (x: number) => number, a: number, b: number, n = 2000): number {
  if (n % 2) n++;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}

/** Central-difference first and second derivatives. */
export function derivative(f: (x: number) => number, x: number) {
  const h = 1e-5 * Math.max(1, Math.abs(x));
  return { d1: (f(x + h) - f(x - h)) / (2 * h), d2: (f(x + h) - 2 * f(x) + f(x - h)) / (h * h) };
}

/** Real roots on [a, b]: scan for sign changes, then bisect each bracket. */
export function roots(f: (x: number) => number, a: number, b: number, steps = 4000): number[] {
  const out: number[] = [];
  const h = (b - a) / steps;
  let x0 = a, y0 = f(a);
  for (let i = 1; i <= steps; i++) {
    const x1 = a + i * h, y1 = f(x1);
    if (Number.isFinite(y0) && Number.isFinite(y1)) {
      if (y0 === 0) out.push(x0);
      else if (y0 * y1 < 0) {
        let lo = x0, hi = x1, flo = y0;
        for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2, fm = f(m); if (flo * fm <= 0) hi = m; else { lo = m; flo = fm; } }
        const r = (lo + hi) / 2;
        // A sign change across a pole (like tan or 1/x) is not a root.
        if (Math.abs(f(r)) < 1e-6 * Math.max(1, Math.abs(y0), Math.abs(y1))) out.push(r);
      }
    }
    x0 = x1; y0 = y1;
  }
  if (Number.isFinite(y0) && y0 === 0) out.push(x0);
  return out.filter((r, i) => i === 0 || Math.abs(r - out[i - 1]) > h / 2);
}

export interface Series { pts: (readonly [number, number])[]; color: string; fill?: boolean; dot?: boolean }

/** Sample functions of x and draw them as a standalone SVG with axes and grid. */
export function plotSvg(fs: { f: (x: number) => number; color: string }[], x0: number, x1: number, yRange?: [number, number], w = 640, h = 400): { svg: string; y0: number; y1: number } {
  const N = 600;
  const series = fs.map(({ f, color }) => ({ color, pts: Array.from({ length: N + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / N; return [x, f(x)] as const; }) }));
  return plotSeriesSvg(series, [x0, x1], yRange, w, h);
}

/** Draw point series (curves, filled polygons, dots) as an SVG. Ranges default to the data, robust to spikes. */
export function plotSeriesSvg(series: Series[], xRange?: [number, number], yRange?: [number, number], w = 640, h = 400, equal = false): { svg: string; y0: number; y1: number } {
  const finite = (sel: (p: readonly [number, number]) => number) => series.flatMap((s) => s.pts.map(sel)).filter(Number.isFinite).sort((a, b) => a - b);
  const robust = (v: number[]): [number, number] => {
    if (!v.length) return [-1, 1];
    let lo = v[Math.floor(v.length * 0.02)], hi = v[Math.ceil(v.length * 0.98) - 1];
    if (v.length < 50) { lo = v[0]; hi = v[v.length - 1]; }
    if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.08;
    return [lo - pad, hi + pad];
  };
  let [x0, x1] = xRange ?? robust(finite((p) => p[0]));
  let [y0, y1] = yRange ?? robust(finite((p) => p[1]));
  if (equal) {
    // Same scale on both axes (circles look round): grow the narrower range.
    const sx = (x1 - x0) / w, sy = (y1 - y0) / h;
    if (sx > sy) { const c = (y0 + y1) / 2, half = (sx * h) / 2; y0 = c - half; y1 = c + half; }
    else { const c = (x0 + x1) / 2, half = (sy * w) / 2; x0 = c - half; x1 = c + half; }
  }
  const X = (x: number) => ((x - x0) / (x1 - x0)) * w, Y = (y: number) => h - ((y - y0) / (y1 - y0)) * h;
  const step = (span: number) => { const raw = span / 8, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
  const grid: string[] = [];
  const fmtTick = (v: number, st: number) => String(Number((Math.round(v / st) * st).toPrecision(6)));
  const sx = step(x1 - x0), sy = step(y1 - y0);
  for (let gx = Math.ceil(x0 / sx) * sx; gx <= x1; gx += sx) grid.push(`<line x1="${X(gx).toFixed(1)}" y1="0" x2="${X(gx).toFixed(1)}" y2="${h}" stroke="#94a3b8" stroke-opacity=".25"/><text x="${(X(gx) + 3).toFixed(1)}" y="${Math.min(h - 4, Math.max(12, Y(0) + 13)).toFixed(1)}" font-size="11" fill="#64748b">${fmtTick(gx, sx)}</text>`);
  for (let gy = Math.ceil(y0 / sy) * sy; gy <= y1; gy += sy) grid.push(`<line x1="0" y1="${Y(gy).toFixed(1)}" x2="${w}" y2="${Y(gy).toFixed(1)}" stroke="#94a3b8" stroke-opacity=".25"/><text x="${(Math.min(w - 40, Math.max(3, X(0) + 4))).toFixed(1)}" y="${(Y(gy) - 3).toFixed(1)}" font-size="11" fill="#64748b">${fmtTick(gy, sy)}</text>`);
  const axes = `${x0 <= 0 && x1 >= 0 ? `<line x1="${X(0).toFixed(1)}" y1="0" x2="${X(0).toFixed(1)}" y2="${h}" stroke="#64748b"/>` : ""}${y0 <= 0 && y1 >= 0 ? `<line x1="0" y1="${Y(0).toFixed(1)}" x2="${w}" y2="${Y(0).toFixed(1)}" stroke="#64748b"/>` : ""}`;
  const shapes = series.map((sr) => {
    if (sr.dot) return sr.pts.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y)).map(([x, y]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="4" fill="${sr.color}"/>`).join("");
    if (sr.fill) return `<polygon points="${sr.pts.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y)).map(([x, y]) => `${X(x).toFixed(1)},${Y(Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), y))).toFixed(1)}`).join(" ")}" fill="${sr.color}" fill-opacity=".28" stroke="${sr.color}" stroke-opacity=".7" stroke-width="1"/>`;
    let d = "", pen = false;
    for (let i = 0; i < sr.pts.length; i++) {
      const [x, y] = sr.pts[i];
      const ok = Number.isFinite(x) && Number.isFinite(y) && y > y0 - (y1 - y0) * 4 && y < y1 + (y1 - y0) * 4;
      // Lift the pen across asymptotes: a jump bigger than the whole view between neighbours.
      const jump = i > 0 && Number.isFinite(sr.pts[i - 1][1]) && Math.abs(y - sr.pts[i - 1][1]) > (y1 - y0) * 1.5;
      if (!ok || jump) { pen = false; if (!ok) continue; }
      d += `${pen ? "L" : "M"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`;
      pen = true;
    }
    return `<path d="${d}" fill="none" stroke="${sr.color}" stroke-width="2.25" stroke-linejoin="round"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#ffffff"/>${grid.join("")}${axes}${shapes.join("")}</svg>`;
  return { svg, y0, y1 };
}

/**
 * Calculator-style evaluation: × ÷ − symbols, "50%" as 50/100, "5!" as fact(5), √ and ², and degree mode
 * (trig arguments converted from degrees, inverse trig results returned in degrees). Throws ExprError.
 */
export function calcEvaluate(src: string, degrees = false, ans = 0): number {
  let s = src.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/√/g, "sqrt").replace(/²/g, "^2").replace(/³/g, "^3")
    .replace(/\bans\b/gi, `(${ans})`).replace(/\bnCr\b/g, "ncr").replace(/\bnPr\b/g, "npr");
  s = s.replace(/(\d+(?:\.\d+)?|\))\s*%(?!\s*[\d(a-zA-Zπ])/g, "$1/100");
  for (let k = 0; k < 5 && /!/.test(s); k++) s = s.replace(/(\d+(?:\.\d+)?)!/g, "fact($1)").replace(/(\([^()]*\))!/g, "fact$1");
  if (/!/.test(s)) throw new ExprError("Put ! right after a number or a bracket, like 5! or (2+3)!.");
  if (degrees) {
    s = s.replace(/\b(sin|cos|tan|sec|csc|cot)\s*\(/g, "$1((pi/180)*").replace(/\b(asin|acos|atan)\s*\(/g, "(180/pi)*$1(");
  }
  const v = compile(s)(0);
  if (Number.isNaN(v)) throw new ExprError("That isn't defined (for example a square root of a negative number).");
  return Math.abs(v) < 1e-15 ? 0 : v;
}
