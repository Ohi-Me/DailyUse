/** Visual calculus tools on the expression compiler: parametric and polar plots, Riemann sums, area between
 * curves, arc length, Newton's method and average rate of change. Merged by ./calculators.ts. */
import { compile, derivative, ExprError, integrate, plotSeriesSvg, plotSvg, roots, type Series } from "@/engines/calc/expr";
import { num, type FieldDef } from "../parts/fields";
import type { CalcConfig, CalcStat } from "../templates/calc-types";
import { COLORS, graph, HINT, nice, textF, tryCompile } from "./graphing";

type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, ...extra });
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const T_HINT = "Use t as the variable (θ or theta also work for polar). Ranges accept pi, e.g. 2pi.";
/** A constant like "2pi" or "-3/2". */
function constant(src: string | undefined): number { try { return compile(src ?? "")(0); } catch { return NaN; } }
function tFn(src: string | undefined): { f?: (t: number) => number; error?: string } {
  if (!src?.trim()) return {};
  try { return { f: compile(src.replace(/theta|θ/gi, "t"), "t") }; } catch (e) { return { error: e instanceof ExprError ? e.message : "Can't read that expression." }; }
}
const curveLength = (pts: (readonly [number, number])[]) => pts.reduce((s, p, i) => (i && Number.isFinite(p[1]) && Number.isFinite(pts[i - 1][1]) ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : s), 0);

export const CALC_CONFIGS_CALCULUS: Record<string, CalcConfig> = {
  "calculators.parametric-plot": {
    fields: [textF("x", "x(t) =", "cos(3t)", T_HINT), textF("y", "y(t) =", "sin(2t)"), textF("t0", "t from", "0"), textF("t1", "t to", "2pi")],
    compute: (v) => {
      const X = tFn(v.x), Y = tFn(v.y);
      if (X.error || Y.error) return { error: (X.error ?? Y.error)! };
      const t0 = constant(v.t0), t1 = constant(v.t1);
      if (!X.f || !Y.f || !(t1 > t0)) return Number.isNaN(t0) || Number.isNaN(t1) ? { error: "Write the t range as numbers or like 2pi." } : null;
      const N = 1500;
      const pts = Array.from({ length: N + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / N; return [X.f!(t), Y.f!(t)] as const; });
      const ends: Series = { pts: [pts[0], pts[N]], color: COLORS[1], dot: true };
      return {
        stats: [{ label: "Starts at", value: `(${nice(+pts[0][0].toFixed(6))}, ${nice(+pts[0][1].toFixed(6))})` }, { label: "Ends at", value: `(${nice(+pts[N][0].toFixed(6))}, ${nice(+pts[N][1].toFixed(6))})` }, { label: "Curve length", value: nice(+curveLength(pts).toPrecision(6)) }],
        preview: graph(plotSeriesSvg([{ pts, color: COLORS[0] }, ends], undefined, undefined, 640, 400, true).svg, `Parametric curve x = ${v.x}, y = ${v.y}`),
        note: "Red dots mark the start and end. Try x = 16sin(t)^3, y = 13cos t − 5cos 2t − 2cos 3t − cos 4t for a heart.",
      };
    },
  },
  "calculators.polar-plot": {
    fields: [textF("r", "r(θ) =", "1 + 2cos(θ)", T_HINT), textF("t0", "θ from", "0"), textF("t1", "θ to", "2pi"), textF("r2", "Second curve (optional)", "")],
    compute: (v) => {
      const fns = [tFn(v.r), tFn(v.r2)];
      const bad = fns.find((x) => x.error);
      if (bad) return { error: bad.error! };
      const t0 = constant(v.t0), t1 = constant(v.t1);
      if (!fns[0].f || !(t1 > t0)) return Number.isNaN(t0) || Number.isNaN(t1) ? { error: "Write the θ range as numbers or like 2pi." } : null;
      const N = 1500;
      const series = fns.filter((x) => x.f).map((x, k): Series => ({ color: COLORS[k], pts: Array.from({ length: N + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / N, r = x.f!(t); return [r * Math.cos(t), r * Math.sin(t)] as const; }) }));
      const f = fns[0].f;
      const area = 0.5 * integrate((t) => f(t) ** 2, t0, t1);
      return {
        stats: [{ label: "Area swept (½∫r² dθ)", value: nice(+area.toPrecision(8)) }, { label: "Curve length", value: nice(+curveLength(series[0].pts).toPrecision(6)) }, { label: "Largest r", value: nice(+Math.max(...series[0].pts.map(([x, y]) => Math.hypot(x, y))).toPrecision(6)) }],
        preview: graph(plotSeriesSvg(series, undefined, undefined, 640, 400, true).svg, `Polar curve r = ${v.r}`),
        note: "Angles are in radians. Try r = sin(4θ) for a rose or r = θ/(2π) from 0 to 6π for a spiral. Loops traced twice count twice in the area.",
      };
    },
  },
  "calculators.riemann-sum": {
    fields: [textF("f", "f(x) =", "x^2", HINT), numF("a", "From x =", "0"), numF("b", "To x =", "2"), numF("n", "Rectangles (n)", "8", { min: 1, max: 500 }), seg("m", "Method", [["left", "Left"], ["right", "Right"], ["mid", "Midpoint"], ["trap", "Trapezoid"]], "mid")],
    compute: (v) => {
      const { f, error } = tryCompile(v.f);
      if (error) return { error };
      const a = num(v.a), b = num(v.b), n = Math.round(num(v.n));
      if (!f || !(b > a) || !(n >= 1 && n <= 500)) return null;
      const h = (b - a) / n, shapes: Series[] = [];
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const xl = a + i * h, xr = xl + h;
        if (v.m === "trap") { const yl = f(xl), yr = f(xr); sum += ((yl + yr) / 2) * h; shapes.push({ color: "#f59e0b", fill: true, pts: [[xl, 0], [xl, yl], [xr, yr], [xr, 0]] }); continue; }
        const y = f(v.m === "left" ? xl : v.m === "right" ? xr : xl + h / 2);
        sum += y * h;
        shapes.push({ color: "#f59e0b", fill: true, pts: [[xl, 0], [xl, y], [xr, y], [xr, 0]] });
      }
      const exact = integrate(f, a, b);
      const pad = (b - a) * 0.1, N = 400;
      const curve: Series = { color: COLORS[0], pts: Array.from({ length: N + 1 }, (_, i) => { const x = a - pad + ((b - a + 2 * pad) * i) / N; return [x, f(x)] as const; }) };
      return {
        stats: [{ label: `${{ left: "Left", right: "Right", mid: "Midpoint", trap: "Trapezoid" }[v.m as "left"] ?? "Midpoint"} sum`, value: nice(+sum.toPrecision(10)), big: true, copy: true }, { label: "Exact integral", value: nice(+exact.toPrecision(10)) }, { label: "Error", value: nice(+(sum - exact).toPrecision(4)), tone: Math.abs(sum - exact) < 1e-3 * Math.max(1, Math.abs(exact)) ? "good" : "warn" }, { label: "Width of each (Δx)", value: nice(h) }],
        preview: graph(plotSeriesSvg([...shapes, curve], [a - pad, b + pad]).svg, `Riemann sum of ${v.f} with ${n} rectangles`),
        note: "More rectangles shrink the error. Midpoint and trapezoid are usually far closer than left or right sums.",
      };
    },
  },
  "calculators.area-between-curves": {
    fields: [textF("f", "Top curve f(x) =", "x + 2", HINT), textF("g", "Bottom curve g(x) =", "x^2"), textF("a", "From x = (blank = first crossing)", ""), textF("b", "To x = (blank = last crossing)", ""), numF("w0", "Look for crossings from", "-10"), numF("w1", "to", "10")],
    compute: (v) => {
      const F = tryCompile(v.f), G = tryCompile(v.g);
      if (F.error || G.error) return { error: (F.error ?? G.error)! };
      if (!F.f || !G.f) return null;
      const d = (x: number) => F.f!(x) - G.f!(x);
      const cross = roots(d, num(v.w0), num(v.w1));
      const a = v.a?.trim() ? constant(v.a) : cross[0], b = v.b?.trim() ? constant(v.b) : cross[cross.length - 1];
      if (!Number.isFinite(a) || !Number.isFinite(b) || !(b > a)) return { error: cross.length < 2 ? "The curves don't cross twice in the search range; type the limits yourself." : "The limits need a < b." };
      const area = integrate((x) => Math.abs(d(x)), a, b, 4000);
      const N = 300, top: [number, number][] = [], bottom: [number, number][] = [];
      for (let i = 0; i <= N; i++) { const x = a + ((b - a) * i) / N; top.push([x, F.f(x)]); bottom.push([x, G.f(x)]); }
      const pad = (b - a) * 0.2;
      const wide = (fn: (x: number) => number, c: string): Series => ({ color: c, pts: Array.from({ length: 401 }, (_, i) => { const x = a - pad + ((b - a + 2 * pad) * i) / 400; return [x, fn(x)] as const; }) });
      return {
        stats: [{ label: "Area between the curves", value: nice(+area.toPrecision(10)), big: true, copy: true }, { label: "From x =", value: nice(+a.toPrecision(10)) }, { label: "To x =", value: nice(+b.toPrecision(10)) }, { label: "Crossings found", value: cross.length ? cross.map((c) => nice(+c.toPrecision(8))).join(", ") : "none" }],
        preview: graph(plotSeriesSvg([{ color: "#f59e0b", fill: true, pts: [...top, ...bottom.reverse()] }, wide(F.f, COLORS[0]), wide(G.f, COLORS[1])], [a - pad, b + pad]).svg, "Area between the two curves"),
        note: "Counts area as positive wherever the curves swap places (∫|f − g| dx).",
      };
    },
  },
  "calculators.arc-length": {
    fields: [textF("f", "f(x) =", "x^(3/2)", HINT), numF("a", "From x =", "0"), numF("b", "To x =", "4")],
    compute: (v) => {
      const { f, error } = tryCompile(v.f);
      if (error) return { error };
      const a = num(v.a), b = num(v.b);
      if (!f || !(b > a)) return null;
      // One-sided differences where the central one steps outside the domain (like √x at 0).
      const slope = (x: number) => { const d = derivative(f, x).d1; if (Number.isFinite(d)) return d; const h = 1e-6 * Math.max(1, Math.abs(x)); const fw = (f(x + h) - f(x)) / h; return Number.isFinite(fw) ? fw : (f(x) - f(x - h)) / h; };
      const L = integrate((x) => Math.sqrt(1 + slope(x) ** 2), a, b, 4000);
      if (!Number.isFinite(L)) return { error: "The curve isn't smooth on this range." };
      return {
        stats: [{ label: "Arc length", value: nice(+L.toPrecision(9)), big: true, copy: true }, { label: "Straight-line distance", value: nice(+Math.hypot(b - a, f(b) - f(a)).toPrecision(9)) }],
        preview: graph(plotSvg([{ f, color: COLORS[0] }], a - (b - a) * 0.1, b + (b - a) * 0.1).svg, `Graph of ${v.f}`),
        note: "L = ∫ √(1 + f′(x)²) dx, worked out numerically.",
      };
    },
  },
  "calculators.newton-method": {
    fields: [textF("f", "Solve f(x) = 0 for f(x) =", "x^3 - 2x - 5", HINT), numF("x0", "Starting guess x₀", "2"), numF("n", "Maximum steps", "10", { min: 1, max: 50 })],
    compute: (v) => {
      const { f, error } = tryCompile(v.f);
      if (error) return { error };
      let x = num(v.x0);
      const n = Math.round(num(v.n));
      if (!f || !Number.isFinite(x) || !(n >= 1)) return null;
      const rows: (string | number)[][] = [];
      let converged = false;
      for (let i = 0; i < n; i++) {
        const y = f(x), d = derivative(f, x).d1;
        if (!Number.isFinite(y) || !Number.isFinite(d) || d === 0) { rows.push([i, nice(x), nice(y), nice(d), "stopped: slope is 0 or undefined"]); break; }
        const next = x - y / d;
        rows.push([i, nice(+x.toPrecision(12)), nice(+y.toPrecision(6)), nice(+d.toPrecision(6)), nice(+next.toPrecision(12))]);
        if (Math.abs(next - x) < 1e-12 * Math.max(1, Math.abs(x))) { x = next; converged = true; break; }
        x = next;
      }
      return {
        stats: [{ label: converged ? "Root" : "Estimate after the last step", value: nice(+x.toPrecision(12)), big: true, copy: true, tone: converged ? "good" : "warn" }, { label: "f at that point", value: nice(+f(x).toPrecision(4)) }, { label: "Steps", value: rows.length }],
        table: { caption: "Steps: xₙ₊₁ = xₙ − f(xₙ) / f′(xₙ)", head: ["n", "xₙ", "f(xₙ)", "f′(xₙ)", "xₙ₊₁"], rows },
        preview: graph(plotSvg([{ f, color: COLORS[0] }], Math.min(num(v.x0), x) - 3, Math.max(num(v.x0), x) + 3).svg, `Graph of ${v.f}`),
        note: converged ? "Newton's method roughly doubles the correct digits each step near a simple root." : "Not settled yet: try a starting guess closer to where the graph crosses zero, or more steps.",
      };
    },
  },
  "calculators.average-rate-of-change": {
    fields: [textF("f", "f(x) =", "x^2 + 1", HINT), numF("a", "From x =", "1"), numF("b", "To x =", "3")],
    compute: (v) => {
      const { f, error } = tryCompile(v.f);
      if (error) return { error };
      const a = num(v.a), b = num(v.b);
      if (!f || !(b !== a) || !Number.isFinite(a) || !Number.isFinite(b)) return null;
      const fa = f(a), fb = f(b), m = (fb - fa) / (b - a), c = fa - m * a;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      const mvt = roots((x) => derivative(f, x).d1 - m, lo, hi, 2000).filter((x) => x > lo && x < hi);
      const pad = (hi - lo) * 0.5;
      const stats: CalcStat[] = [{ label: "Average rate of change", value: nice(+m.toPrecision(10)), big: true, copy: true }, { label: `f(${nice(a)})`, value: nice(fa) }, { label: `f(${nice(b)})`, value: nice(fb) }, { label: "Secant line", value: `y = ${nice(+m.toPrecision(8))}x ${c < 0 ? "−" : "+"} ${nice(Math.abs(+c.toPrecision(8)))}` }, { label: "Where the slope equals it (mean value theorem)", value: mvt.length ? mvt.slice(0, 4).map((x) => `x = ${nice(+x.toPrecision(8))}`).join(", ") : "none found" }];
      return {
        stats,
        preview: graph(plotSeriesSvg([{ color: COLORS[0], pts: Array.from({ length: 401 }, (_, i) => { const x = lo - pad + ((hi - lo + 2 * pad) * i) / 400; return [x, f(x)] as const; }) }, { color: COLORS[1], pts: [[lo - pad, m * (lo - pad) + c], [hi + pad, m * (hi + pad) + c]] }, { color: COLORS[1], dot: true, pts: [[a, fa], [b, fb]] }], [lo - pad, hi + pad]).svg, "Curve and secant line"),
        note: "The slope of the secant line through the two points (red).",
      };
    },
  },
};
