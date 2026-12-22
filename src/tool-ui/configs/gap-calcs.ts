/** Batch N1 (2026-12-21): CSS design generators and money calculators. Merged by ./calculators.ts. */
import { parseColor, type Rgb } from "@/engines/color/color";
import { hex } from "@/engines/color/design";
import { num, type FieldDef } from "../parts/fields";
import type { CalcConfig, CalcStat } from "../templates/calc-types";

type NumberField = Extract<FieldDef, { kind: "number" }>;
export const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, ...extra });
const color = (id: string, label: string, def: string): FieldDef => ({ id, label, kind: "color", default: def });
export const toggle = (id: string, label: string, def = "false"): FieldDef => ({ id, label, kind: "toggle", default: def });
const area = (id: string, label: string, def: string): FieldDef => ({ id, label, kind: "textarea", default: def, rows: 4, width: "full", mono: true });
export const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
export const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const code = (label: string, value: string): CalcStat => ({ label, value, copy: true });
const rgba = (c: Rgb, a: number) => `rgba(${c.r}, ${c.g}, ${c.b}, ${+a.toFixed(2)})`;
const shade = (c: Rgb, f: number): Rgb => ({ r: Math.round(Math.min(255, Math.max(0, c.r * f))), g: Math.round(Math.min(255, Math.max(0, c.g * f))), b: Math.round(Math.min(255, Math.max(0, c.b * f))), a: 1 });
const lighten = (c: Rgb, f: number): Rgb => ({ r: Math.round(c.r + (255 - c.r) * f), g: Math.round(c.g + (255 - c.g) * f), b: Math.round(c.b + (255 - c.b) * f), a: 1 });
const PHI = (1 + Math.sqrt(5)) / 2;

/** Monthly payment of an amortising loan. */
export function payment(principal: number, annualRatePct: number, months: number): number {
  const r = annualRatePct / 1200;
  return r === 0 ? principal / months : (principal * r) / (1 - (1 + r) ** -months);
}

/** Amortise with an optional extra monthly payment; returns months taken and total interest. */
export function amortise(principal: number, annualRatePct: number, months: number, extra = 0): { months: number; interest: number; yearly: { year: number; interest: number; principal: number; balance: number }[] } {
  const r = annualRatePct / 1200;
  const pay = payment(principal, annualRatePct, months);
  let bal = principal, interest = 0, m = 0;
  const yearly: { year: number; interest: number; principal: number; balance: number }[] = [];
  let yi = 0, yp = 0;
  while (bal > 0.005 && m < months) {
    const i = bal * r;
    const p = Math.min(bal, pay + extra - i);
    bal -= p; interest += i; yi += i; yp += p; m++;
    if (m % 12 === 0 || bal <= 0.005) { yearly.push({ year: Math.ceil(m / 12), interest: yi, principal: yp, balance: Math.max(0, bal) }); yi = 0; yp = 0; }
  }
  return { months: m, interest, yearly };
}

/** Tiers like "0-100000: 5" lines; marginal = each slab at its own rate, flat = whole amount at the reached rate. */
export function commission(sales: number, tiersText: string, marginal: boolean): { total: number; rows: [string, number, number, number][] } {
  const tiers = tiersText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.replace(/,/g, "").match(/^([\d.]+)\s*(?:-|to)?\s*([\d.]+)?\s*\+?\s*[:=]\s*([\d.]+)\s*%?$/);
    return m ? { from: Number(m[1]), to: m[2] ? Number(m[2]) : Infinity, rate: Number(m[3]) } : null;
  }).filter((t): t is { from: number; to: number; rate: number } => !!t).sort((a, b) => a.from - b.from);
  if (!tiers.length) return { total: 0, rows: [] };
  if (!marginal) {
    const t = [...tiers].reverse().find((x) => sales >= x.from) ?? tiers[0];
    return { total: (sales * t.rate) / 100, rows: [[`${t.from.toLocaleString("en-IN")}${t.to === Infinity ? "+" : `–${t.to.toLocaleString("en-IN")}`}`, sales, t.rate, (sales * t.rate) / 100]] };
  }
  const rows: [string, number, number, number][] = [];
  let total = 0;
  for (const t of tiers) {
    const part = Math.max(0, Math.min(sales, t.to) - t.from);
    if (part <= 0) continue;
    const c = (part * t.rate) / 100;
    total += c;
    rows.push([`${t.from.toLocaleString("en-IN")}${t.to === Infinity ? "+" : `–${t.to.toLocaleString("en-IN")}`}`, part, t.rate, c]);
  }
  return { total, rows };
}

export const CALC_CONFIGS_GAPS: Record<string, CalcConfig> = {
  "color-design.text-shadow-generator": {
    fields: [select("style", "Style", [["soft", "Soft shadow"], ["neon", "Neon glow"], ["3d", "3D / retro"], ["outline", "Outline"], ["long", "Long shadow"], ["custom", "Custom"]]), numF("x", "Horizontal offset", "2", { suffix: "px" }), numF("y", "Vertical offset", "3", { suffix: "px" }), numF("blur", "Blur", "6", { suffix: "px", min: 0 }), color("color", "Shadow colour", "#0f172a"), numF("op", "Opacity", "35", { suffix: "%", min: 0, max: 100 }), color("text", "Text colour", "#ffffff"), color("bg", "Background", "#6366f1")],
    compute: (v) => {
      const c = parseColor(v.color ?? ""), t = parseColor(v.text ?? ""), bg = parseColor(v.bg ?? "");
      if (!c || !t || !bg) return null;
      const [x, y, b, o] = [num(v.x) || 0, num(v.y) || 0, Math.max(0, num(v.blur) || 0), (num(v.op) || 0) / 100];
      const css = v.style === "neon" ? [4, 10, 20, 40].map((r, i) => `0 0 ${r}px ${rgba(c, i < 2 ? 1 : 0.8)}`).join(", ")
        : v.style === "3d" ? Array.from({ length: 5 }, (_, i) => `${i + 1}px ${i + 1}px 0 ${hex(shade(c, 1 - i * 0.08))}`).join(", ")
        : v.style === "outline" ? ["-1px -1px", "1px -1px", "-1px 1px", "1px 1px"].map((p) => `${p} 0 ${hex(c)}`).join(", ")
        : v.style === "long" ? Array.from({ length: 12 }, (_, i) => `${i + 1}px ${i + 1}px 0 ${rgba(c, Math.max(0.05, o * (1 - i / 12)))}`).join(", ")
        : v.style === "soft" ? `${x}px ${y}px ${b}px ${rgba(c, o)}, 0 1px 2px ${rgba(c, o / 2)}`
        : `${x}px ${y}px ${b}px ${rgba(c, o)}`;
      return { preview: { style: { textShadow: css, color: hex(t), background: hex(bg), fontSize: "3rem", fontWeight: "800", padding: "2rem", borderRadius: "12px" }, text: "DailyUse", backdrop: "plain", wide: true }, stats: [code("CSS", `text-shadow: ${css};`)], note: v.style === "custom" || v.style === "soft" ? undefined : "Presets ignore the offset and blur fields; pick Custom to set them yourself." };
    },
  },
  "color-design.neumorphism-generator": {
    fields: [color("bg", "Surface colour", "#e0e5ec"), numF("size", "Element size", "180", { suffix: "px", min: 40, max: 400 }), numF("radius", "Corner radius", "32", { suffix: "px", min: 0 }), numF("dist", "Distance", "14", { suffix: "px", min: 1, max: 50 }), numF("blur", "Blur", "28", { suffix: "px", min: 0, max: 100 }), numF("int", "Intensity", "18", { suffix: "%", min: 1, max: 60 }), seg("shape", "Shape", [["flat", "Flat"], ["concave", "Concave"], ["convex", "Convex"], ["pressed", "Pressed"]])],
    compute: (v) => {
      const c = parseColor(v.bg ?? "");
      if (!c) return null;
      const [d, b, k] = [num(v.dist) || 14, num(v.blur) || 28, (num(v.int) || 18) / 100];
      const dark = hex(shade(c, 1 - k)), light = hex(lighten(c, k * 2.5));
      const inset = v.shape === "pressed" ? "inset " : "";
      const shadow = `${inset}${d}px ${d}px ${b}px ${dark}, ${inset}-${d}px -${d}px ${b}px ${light}`;
      const bgCss = v.shape === "concave" ? `linear-gradient(145deg, ${hex(shade(c, 0.92))}, ${hex(lighten(c, 0.1))})` : v.shape === "convex" ? `linear-gradient(145deg, ${hex(lighten(c, 0.1))}, ${hex(shade(c, 0.92))})` : hex(c);
      const size = `${num(v.size) || 180}px`;
      const css = `background: ${bgCss};\nborder-radius: ${num(v.radius) || 0}px;\nbox-shadow: ${shadow};`;
      return { preview: { style: { background: bgCss, borderRadius: `${num(v.radius) || 0}px`, boxShadow: shadow, width: size, height: size }, text: "", backdrop: "plain", backdropColor: hex(c) }, stats: [code("CSS", css)], note: "Neumorphism has low contrast by design: add clear labels or icons so buttons stay recognisable (WCAG 1.4.11)." };
    },
  },
  "color-design.css-button-generator": {
    fields: [select("style", "Style", [["solid", "Solid"], ["outline", "Outline"], ["soft", "Soft (tinted)"], ["gradient", "Gradient"], ["brutal", "Neo-brutalist"], ["pill", "Pill"]]), color("bg", "Main colour", "#2563eb"), color("fg", "Text colour", "#ffffff"), numF("px", "Horizontal padding", "20", { suffix: "px", min: 0 }), numF("py", "Vertical padding", "10", { suffix: "px", min: 0 }), numF("radius", "Corner radius", "10", { suffix: "px", min: 0 }), numF("font", "Font size", "16", { suffix: "px", min: 10, max: 40 }), toggle("shadow", "Shadow", "true")],
    compute: (v) => {
      const c = parseColor(v.bg ?? ""), f = parseColor(v.fg ?? "");
      if (!c || !f) return null;
      const main = hex(c), fg = hex(f), darker = hex(shade(c, 0.85));
      const radius = v.style === "pill" ? 999 : num(v.radius) || 0;
      const base: Record<string, string> = { padding: `${num(v.py) || 0}px ${num(v.px) || 0}px`, borderRadius: `${radius}px`, fontSize: `${num(v.font) || 16}px`, fontWeight: "600", cursor: "pointer", border: "2px solid transparent" };
      if (v.style === "outline") Object.assign(base, { background: "transparent", color: main, border: `2px solid ${main}` });
      else if (v.style === "soft") Object.assign(base, { background: rgba(c, 0.14), color: darker });
      else if (v.style === "gradient") Object.assign(base, { background: `linear-gradient(135deg, ${main}, ${hex(lighten(c, 0.35))})`, color: fg });
      else if (v.style === "brutal") Object.assign(base, { background: main, color: fg, border: "3px solid #000000", borderRadius: `${Math.min(radius, 6)}px`, boxShadow: "4px 4px 0 #000000" });
      else Object.assign(base, { background: main, color: fg });
      if (v.shadow === "true" && v.style !== "brutal" && v.style !== "outline") base.boxShadow = `0 4px 14px ${rgba(c, 0.35)}`;
      const kebab = (k: string) => k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      const hover = v.style === "outline" ? `background: ${main};\n  color: ${fg};` : v.style === "brutal" ? "transform: translate(2px, 2px);\n  box-shadow: 2px 2px 0 #000000;" : v.style === "soft" ? `background: ${rgba(c, 0.22)};` : `background: ${darker};`;
      const css = `.btn {\n${Object.entries(base).map(([k, val]) => `  ${kebab(k)}: ${val};`).join("\n")}\n  transition: all 0.15s ease;\n}\n.btn:hover {\n  ${hover}\n}\n.btn:focus-visible {\n  outline: 3px solid ${rgba(c, 0.5)};\n  outline-offset: 2px;\n}`;
      return { preview: { style: base, text: "Get started", backdrop: "plain" }, stats: [code("CSS", css), code("HTML", `<button class="btn">Get started</button>`)], note: "Includes a hover state and a visible keyboard-focus ring." };
    },
  },
  "color-design.css-pattern-generator": {
    fields: [select("type", "Pattern", [["stripes", "Diagonal stripes"], ["hstripes", "Horizontal stripes"], ["dots", "Polka dots"], ["grid", "Grid lines"], ["checker", "Checkerboard"], ["zigzag", "Zigzag"], ["cross", "Plus / cross"], ["graph", "Graph paper"]]), color("a", "Background", "#f8fafc"), color("b", "Pattern colour", "#6366f1"), numF("size", "Size", "24", { suffix: "px", min: 4, max: 200 }), numF("op", "Pattern opacity", "40", { suffix: "%", min: 1, max: 100 })],
    compute: (v) => {
      const a = parseColor(v.a ?? ""), b0 = parseColor(v.b ?? "");
      if (!a || !b0) return null;
      const s = num(v.size) || 24, bg = hex(a), b = rgba(b0, (num(v.op) || 40) / 100), h = s / 2;
      const p: Record<string, [string, string]> = {
        stripes: [`repeating-linear-gradient(45deg, ${b} 0 ${h / 2}px, transparent ${h / 2}px ${h}px)`, "auto"],
        hstripes: [`repeating-linear-gradient(0deg, ${b} 0 ${h}px, transparent ${h}px ${s}px)`, "auto"],
        dots: [`radial-gradient(${b} ${Math.max(1, s / 8)}px, transparent ${Math.max(1, s / 8) + 0.5}px)`, `${s}px ${s}px`],
        grid: [`linear-gradient(${b} 1px, transparent 1px), linear-gradient(90deg, ${b} 1px, transparent 1px)`, `${s}px ${s}px`],
        checker: [`conic-gradient(${b} 25%, transparent 0 50%, ${b} 0 75%, transparent 0)`, `${s}px ${s}px`],
        zigzag: [`linear-gradient(135deg, ${b} 25%, transparent 25%) -${h}px 0, linear-gradient(225deg, ${b} 25%, transparent 25%) -${h}px 0, linear-gradient(315deg, ${b} 25%, transparent 25%), linear-gradient(45deg, ${b} 25%, transparent 25%)`, `${s}px ${s}px`],
        cross: [`linear-gradient(${b} 2px, transparent 2px) 0 ${h - 1}px, linear-gradient(90deg, ${b} 2px, transparent 2px) ${h - 1}px 0`, `${s}px ${s}px`],
        graph: [`linear-gradient(${b} 2px, transparent 2px), linear-gradient(90deg, ${b} 2px, transparent 2px), linear-gradient(${rgba(b0, 0.15)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(b0, 0.15)} 1px, transparent 1px)`, `${s * 5}px ${s * 5}px, ${s * 5}px ${s * 5}px, ${s}px ${s}px, ${s}px ${s}px`],
      };
      const [image, size] = p[v.type ?? "stripes"] ?? p.stripes;
      const style: Record<string, string> = { background: `${image}, ${bg}`, minHeight: "12rem", borderRadius: "12px" };
      if (size !== "auto") style.backgroundSize = size;
      return { preview: { style, text: "", wide: true }, stats: [code("CSS", `background: ${image}, ${bg};${size !== "auto" ? `\nbackground-size: ${size};` : ""}`)], note: "Pure CSS gradients: no image files, sharp at any zoom, and tiny to load." };
    },
  },
  "converters.viewport-units": {
    fields: [numF("val", "Value", "48"), seg("from", "From", [["px", "px"], ["vw", "vw"], ["vh", "vh"], ["rem", "rem"]]), numF("w", "Viewport width", "1440", { suffix: "px", min: 100 }), numF("h", "Viewport height", "900", { suffix: "px", min: 100 }), numF("root", "Root font size", "16", { suffix: "px", min: 1 })],
    compute: (v) => {
      const [val, w, h, root] = [num(v.val), num(v.w) || 1440, num(v.h) || 900, num(v.root) || 16];
      if (!Number.isFinite(val)) return null;
      const px = v.from === "vw" ? (val * w) / 100 : v.from === "vh" ? (val * h) / 100 : v.from === "rem" ? val * root : val;
      const f = (n: number) => +n.toFixed(4);
      const devices: [string, number, number][] = [["Small phone", 360, 640], ["iPhone 15", 393, 852], ["Tablet", 768, 1024], ["Laptop", 1366, 768], ["Desktop", 1920, 1080]];
      return {
        stats: [{ label: "Pixels", value: `${f(px)}px`, big: true }, code("vw", `${f((px / w) * 100)}vw`), code("vh", `${f((px / h) * 100)}vh`), code("rem", `${f(px / root)}rem`), code("vmin", `${f((px / Math.min(w, h)) * 100)}vmin`)],
        table: v.from === "vw" || v.from === "vh" ? { caption: `${val}${v.from} on common screens`, head: ["Screen", "Size", "Pixels"], rows: devices.map(([n, dw, dh]) => [n, `${dw}×${dh}`, `${f((val * (v.from === "vw" ? dw : dh)) / 100)}px`]) } : undefined,
        note: "On phones, 100vh includes the hidden browser bar; use dvh (dynamic) or svh (small) for full-screen sections.",
      };
    },
  },
  "calculators.golden-ratio": {
    fields: [numF("val", "Known length", "1080", { min: 0, step: "any" }), seg("is", "That length is", [["total", "Whole (a + b)"], ["long", "Longer part (a)"], ["short", "Shorter part (b)"]])],
    compute: (v) => {
      const x = num(v.val);
      if (!(x > 0)) return null;
      const t = v.is === "long" ? x * PHI : v.is === "short" ? x * PHI * PHI : x;
      const a = t / PHI, b = t - a;
      const r = (n: number) => +n.toFixed(2);
      return {
        stats: [{ label: "Whole (a + b)", value: r(t), big: true }, { label: "Longer part a", value: r(a), fmt: "number" }, { label: "Shorter part b", value: r(b), fmt: "number" }, { label: "φ (phi)", value: PHI.toFixed(6) }],
        table: { caption: "Golden-ratio scale (each step × 1.618)", head: ["Step", "Size"], rows: [-3, -2, -1, 0, 1, 2, 3].map((k) => [k === 0 ? "Base" : k > 0 ? `+${k}` : `${k}`, r(x * PHI ** k)]) },
        note: "Designers use it for layouts (e.g. a 1080px page → 667px content + 413px sidebar), font-size scales and logo proportions.",
      };
    },
  },
  "color-design.spacing-scale": {
    fields: [numF("base", "Base unit", "8", { suffix: "px", min: 1, max: 32 }), select("kind", "Scale", [["linear", "Linear (×1, ×2, ×3 …)"], ["tshirt", "T-shirt (4, 8, 12, 16, 24, 32, 48, 64)"], ["fib", "Fibonacci-like"], ["double", "Doubling (×2)"]]), numF("steps", "Steps", "10", { min: 3, max: 16 }), numF("root", "Root font size", "16", { suffix: "px", min: 1 }), seg("prefix", "Variable names", [["space", "--space-1"], ["size", "--size-xs"]])],
    compute: (v) => {
      const base = num(v.base) || 8, n = Math.round(num(v.steps) || 10), root = num(v.root) || 16;
      let vals: number[];
      if (v.kind === "tshirt") vals = [0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64].slice(0, n).map((m) => m * base);
      else if (v.kind === "fib") { const f = [1, 2]; while (f.length < n) f.push(f[f.length - 1] + f[f.length - 2]); vals = f.slice(0, n).map((m) => m * base / 2); }
      else if (v.kind === "double") vals = Array.from({ length: n }, (_, i) => base * 2 ** (i - 1));
      else vals = Array.from({ length: n }, (_, i) => (i === 0 ? base / 2 : base * i));
      const names = ["3xs", "2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "8xl", "9xl", "10xl"];
      const name = (i: number) => (v.prefix === "size" ? `--size-${names[i]}` : `--space-${i + 1}`);
      const css = `:root {\n${vals.map((x, i) => `  ${name(i)}: ${+(x / root).toFixed(4)}rem; /* ${+x.toFixed(2)}px */`).join("\n")}\n}`;
      return { stats: [code("CSS variables", css)], table: { caption: "Scale", head: ["Token", "px", "rem"], rows: vals.map((x, i) => [name(i), +x.toFixed(2), +(x / root).toFixed(4)]) }, note: "An 8px (or 4px) grid keeps padding, gaps and component heights consistent across a design." };
    },
  },
  "finance.mortgage": {
    money: true,
    fields: [numF("price", "Home price", "8000000", { min: 0 }), numF("down", "Down payment", "20", { suffix: "%", min: 0, max: 100 }), numF("rate", "Interest rate", "8.5", { suffix: "% a year", min: 0, step: "any" }), numF("years", "Term", "20", { suffix: "years", min: 1, max: 40 }), numF("tax", "Property tax", "0.1", { suffix: "% of price a year", min: 0, step: "any" }), numF("ins", "Home insurance", "6000", { suffix: "a year", min: 0 }), numF("hoa", "Maintenance / HOA", "3000", { suffix: "a month", min: 0 }), numF("extra", "Extra payment", "5000", { suffix: "a month", min: 0 })],
    compute: (v) => {
      const price = num(v.price), down = (price * (num(v.down) || 0)) / 100, loan = price - down;
      const months = Math.round((num(v.years) || 20) * 12), rate = num(v.rate) || 0;
      if (!(loan > 0) || !(months > 0)) return null;
      const emi = payment(loan, rate, months);
      const tax = (price * (num(v.tax) || 0)) / 100 / 12, ins = (num(v.ins) || 0) / 12, hoa = num(v.hoa) || 0, extra = num(v.extra) || 0;
      const plain = amortise(loan, rate, months);
      const fast = amortise(loan, rate, months, extra);
      return {
        stats: [{ label: "Monthly payment (all-in)", value: emi + tax + ins + hoa, fmt: "money", big: true }, { label: "Loan EMI (principal + interest)", value: emi, fmt: "money" }, { label: "Loan amount", value: loan, fmt: "money" }, { label: "Total interest", value: plain.interest, fmt: "money" }, ...(extra > 0 ? [{ label: "Interest saved with extra payments", value: plain.interest - fast.interest, fmt: "money" as const, tone: "good" as const }, { label: "Paid off in", value: `${Math.floor(fast.months / 12)} y ${fast.months % 12} m (instead of ${Math.round(months / 12)} y)` }] : [])],
        split: [{ label: "Principal", value: loan }, { label: "Interest", value: extra > 0 ? fast.interest : plain.interest }],
        table: { caption: extra > 0 ? "Year by year (with extra payments)" : "Year by year", head: ["Year", "Interest", "Principal", "Balance"], rows: (extra > 0 ? fast : plain).yearly.map((y) => [y.year, y.interest, y.principal, y.balance]), fmt: ["int", "money", "money", "money"] },
        note: "All-in payment = EMI + property tax + insurance + maintenance (often called PITI). Banks in India usually lend up to 75–90% of the property value.",
      };
    },
  },
  "business.commission": {
    money: true,
    fields: [numF("sales", "Sales amount", "750000", { min: 0 }), seg("mode", "How tiers work", [["marginal", "Each slab at its rate"], ["flat", "Whole amount at the reached rate"]]), area("tiers", "Tiers (from-to: rate %; last one from+)", "0-200000: 3\n200000-500000: 5\n500000+: 8"), numF("base", "Base salary for the period", "40000", { min: 0 }), numF("target", "Sales target (optional)", "600000", { min: 0 })],
    compute: (v) => {
      const sales = num(v.sales);
      if (!(sales >= 0)) return null;
      const c = commission(sales, v.tiers ?? "", v.mode !== "flat");
      if (!c.rows.length) return { error: "Write tiers like “0-200000: 3” on separate lines." };
      const base = num(v.base) || 0, target = num(v.target) || 0;
      return {
        stats: [{ label: "Commission", value: c.total, fmt: "money", big: true }, { label: "Total pay (base + commission)", value: base + c.total, fmt: "money" }, { label: "Effective rate", value: sales ? (c.total / sales) * 100 : 0, fmt: "percent" }, ...(target > 0 ? [{ label: "Target achieved", value: (sales / target) * 100, fmt: "percent" as const, tone: (sales >= target ? "good" : "warn") as "good" | "warn" }] : [])],
        table: { caption: "Commission by slab", head: ["Slab", "Sales in slab", "Rate %", "Commission"], rows: c.rows, fmt: ["text", "money", "number", "money"] },
        split: base > 0 ? [{ label: "Base", value: base }, { label: "Commission", value: c.total }] : undefined,
      };
    },
  },
  "business.job-offer-comparison": {
    money: true,
    fields: [numF("a_ctc", "Offer A: CTC a year", "1200000", { min: 0 }), numF("b_ctc", "Offer B: CTC a year", "1400000", { min: 0 }), numF("a_var", "A: variable part of CTC", "10", { suffix: "%", min: 0, max: 100 }), numF("b_var", "B: variable part of CTC", "20", { suffix: "%", min: 0, max: 100 }), numF("payout", "Expected variable payout", "80", { suffix: "%", min: 0, max: 100 }), numF("a_bonus", "A: joining bonus", "0", { min: 0 }), numF("b_bonus", "B: joining bonus", "100000", { min: 0 }), numF("a_esop", "A: stock / ESOP value a year", "0", { min: 0 }), numF("b_esop", "B: stock / ESOP value a year", "0", { min: 0 }), numF("a_commute", "A: commute + extra rent a month", "3000", { min: 0 }), numF("b_commute", "B: commute + extra rent a month", "9000", { min: 0 }), numF("a_hike", "A: expected yearly hike", "10", { suffix: "%", min: 0 }), numF("b_hike", "B: expected yearly hike", "8", { suffix: "%", min: 0 })],
    compute: (v) => {
      const pay = (p: "a" | "b") => {
        const ctc = num(v[`${p}_ctc`]) || 0, varPct = (num(v[`${p}_var`]) || 0) / 100, payout = (num(v.payout) || 0) / 100;
        const fixed = ctc * (1 - varPct), variable = ctc * varPct * payout, esop = num(v[`${p}_esop`]) || 0, cost = (num(v[`${p}_commute`]) || 0) * 12, hike = (num(v[`${p}_hike`]) || 0) / 100, bonus = num(v[`${p}_bonus`]) || 0;
        const year1 = fixed + variable + esop + bonus - cost;
        let three = 0; for (let y = 0; y < 3; y++) three += (fixed + variable) * (1 + hike) ** y + esop - cost;
        return { fixed, variable, esop, cost, bonus, year1, three: three + bonus, monthly: fixed / 12 };
      };
      const a = pay("a"), b = pay("b");
      if (!a.fixed && !b.fixed) return null;
      const better = (x: number, y: number) => (x === y ? "Same" : x > y ? "A" : "B");
      return {
        stats: [{ label: "Better in year 1", value: better(a.year1, b.year1), big: true }, { label: "Better over 3 years", value: better(a.three, b.three) }, { label: "Year-1 difference", value: Math.abs(a.year1 - b.year1), fmt: "money" }, { label: "3-year difference", value: Math.abs(a.three - b.three), fmt: "money" }],
        table: { caption: "Side by side (after commute and extra costs)", head: ["", "Offer A", "Offer B"], rows: [["Fixed pay a year", a.fixed, b.fixed], ["Expected variable", a.variable, b.variable], ["Stock / ESOP a year", a.esop, b.esop], ["Joining bonus (once)", a.bonus, b.bonus], ["Commute and extra costs", -a.cost, -b.cost], ["Fixed pay a month (gross)", a.monthly, b.monthly], ["Real value in year 1", a.year1, b.year1], ["Real value over 3 years", a.three, b.three]], fmt: ["text", "money", "money"] },
        note: "CTC often includes PF, gratuity and insurance you don't get in hand; compare fixed pay first. Also weigh role, learning, manager, stability and notice period — money is only part of the decision.",
      };
    },
  },
};

/* ------------------------------------------------------------------------------------------------
 * Batch N3 (2026-12-22): exam calculators, Indian small-savings schemes, investing, health, aptitude.
 * ---------------------------------------------------------------------------------------------- */
export const money = (label: string, value: number, big = false, tone?: CalcStat["tone"]): CalcStat => ({ label, value, fmt: "money", big, tone });
export const nstat = (label: string, value: number, big = false, unit?: string, tone?: CalcStat["tone"]): CalcStat => ({ label, value, fmt: "number", big, unit, tone });
export const pctS = (label: string, value: number, big = false, tone?: CalcStat["tone"]): CalcStat => ({ label, value, fmt: "percent", big, tone });
export const txt = (label: string, value: string, big = false, tone?: CalcStat["tone"]): CalcStat => ({ label, value, fmt: "text", big, tone });
export const dateF = (id: string, label: string, def = ""): FieldDef => ({ id, label, kind: "date", default: def });
export const ymd = (s: string | undefined): Date | null => {
  const m = (s ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
};
export const fmtDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const addDaysU = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
export const addMonthsU = (d: Date, n: number) => { const x = new Date(d); x.setUTCMonth(x.getUTCMonth() + n); return x; };
export const todayU = () => { const t = new Date(); return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())); };
export const flag = (v: string | undefined) => v === "true";

/** Age in years, months and days on a date. */
export function ageOn(dob: Date, on: Date): { y: number; m: number; d: number } {
  let y = on.getUTCFullYear() - dob.getUTCFullYear(), m = on.getUTCMonth() - dob.getUTCMonth(), d = on.getUTCDate() - dob.getUTCDate();
  if (d < 0) { m -= 1; d += new Date(Date.UTC(on.getUTCFullYear(), on.getUTCMonth(), 0)).getUTCDate(); }
  if (m < 0) { y -= 1; m += 12; }
  return { y, m, d };
}

/** Marking schemes: marks per correct, marks lost per wrong, usual number of questions. */
export const EXAM_SCHEMES: Record<string, { label: string; plus: number; minus: number; questions: number }> = {
  jee: { label: "JEE Main (+4 / −1, 75 Q)", plus: 4, minus: 1, questions: 75 },
  neet: { label: "NEET UG (+4 / −1, 180 Q)", plus: 4, minus: 1, questions: 180 },
  cuet: { label: "CUET UG (+5 / −1, 50 Q per subject)", plus: 5, minus: 1, questions: 50 },
  cat: { label: "CAT (+3 / −1 on MCQs, 66 Q)", plus: 3, minus: 1, questions: 66 },
  upsc: { label: "UPSC Prelims GS (+2 / −⅓ of 2, 100 Q)", plus: 2, minus: 2 / 3, questions: 100 },
  ssc: { label: "SSC CGL Tier 1 (+2 / −0.5, 100 Q)", plus: 2, minus: 0.5, questions: 100 },
  bank: { label: "IBPS / SBI PO Prelims (+1 / −0.25, 100 Q)", plus: 1, minus: 0.25, questions: 100 },
  gate1: { label: "GATE 1-mark MCQ (+1 / −⅓)", plus: 1, minus: 1 / 3, questions: 65 },
  custom: { label: "Custom marking", plus: 1, minus: 0, questions: 100 },
};

/** Score with negative marking; breakEven = the certainty above which a guess gains marks on average. */
export function examScore(correct: number, wrong: number, plus: number, minus: number) {
  const attempted = correct + wrong;
  return { score: correct * plus - wrong * minus, lost: wrong * minus, accuracy: attempted ? (correct / attempted) * 100 : 0, breakEven: minus > 0 ? minus / (plus + minus) : 0 };
}

/** UPSC CSE upper age limits and attempts by category. */
export const UPSC_RULES: Record<string, { label: string; upper: number; attempts: number | null }> = {
  gen: { label: "General / EWS", upper: 32, attempts: 6 },
  obc: { label: "OBC (non-creamy layer)", upper: 35, attempts: 9 },
  scst: { label: "SC / ST", upper: 37, attempts: null },
};

/** Exam years someone born on dob can sit UPSC CSE (age 21 up to, not reaching, upper+1 on 1 August). */
export function upscWindow(dob: Date, upper: number): { first: number; last: number } {
  const y = dob.getUTCFullYear(), md = (dob.getUTCMonth() + 1) * 100 + dob.getUTCDate();
  return { first: md <= 801 ? y + 21 : y + 22, last: (md >= 802 ? y : y - 1) + upper };
}

/** GATE score: Sq + (St − Sq)(M − Mq)/(Mt − Mq), with Sq = 350, St = 900, capped at 1000. */
export function gateScore(marks: number, qualifying: number, topMean: number): number | null {
  if (marks < qualifying || topMean <= qualifying) return null;
  return Math.min(1000, 350 + (550 * (marks - qualifying)) / (topMean - qualifying));
}

/** XIRR by bisection on the annualised rate (cash flows: negative = paid in). */
export function xirr(flows: { date: Date; amount: number }[]): number | null {
  if (flows.length < 2 || !flows.some((f) => f.amount < 0) || !flows.some((f) => f.amount > 0)) return null;
  const t0 = Math.min(...flows.map((f) => f.date.getTime()));
  const npvAt = (r: number) => flows.reduce((s, f) => s + f.amount / (1 + r) ** ((f.date.getTime() - t0) / (365 * 86400000)), 0);
  let lo = -0.9999, hi = 10;
  let flo = npvAt(lo);
  if (flo * npvAt(hi) > 0) { hi = 100; if (flo * npvAt(hi) > 0) return null; }
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = npvAt(mid);
    if (Math.abs(fm) < 1e-7) return mid;
    if (flo * fm < 0) hi = mid; else { lo = mid; flo = fm; }
  }
  return (lo + hi) / 2;
}

/** Parses "2024-01-15, -10000" lines (also 15/01/2024 or 15-01-2024). */
export function parseFlows(text: string): { date: Date; amount: number }[] {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^(\d{4})-(\d{1,2})-(\d{1,2})|^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
    if (!m) return null;
    const date = m[1] ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : new Date(Date.UTC(+m[6], +m[5] - 1, +m[4]));
    const rest = l.slice(m[0].length).replace(/[,;\t₹$ ]/g, "");
    const amount = Number(rest);
    return rest && Number.isFinite(amount) ? { date, amount } : null;
  }).filter((f): f is { date: Date; amount: number } => !!f);
}

/** India's Universal Immunization Programme schedule: [days after birth, age label, vaccines]. */
export const UIP_SCHEDULE: [number, string, string][] = [
  [0, "At birth", "BCG, OPV-0, Hepatitis B (birth dose)"],
  [42, "6 weeks", "OPV-1, Pentavalent-1 (DPT, Hep B, Hib), Rotavirus-1, fIPV-1, PCV-1"],
  [70, "10 weeks", "OPV-2, Pentavalent-2, Rotavirus-2"],
  [98, "14 weeks", "OPV-3, Pentavalent-3, Rotavirus-3, fIPV-2, PCV-2"],
  [274, "9 months", "MR-1 (measles-rubella), JE-1 (in JE districts), PCV booster, fIPV-3, Vitamin A (1st dose)"],
  [487, "16–24 months", "MR-2, JE-2, DPT booster-1, OPV booster, Vitamin A (2nd dose; then every 6 months to 5 years)"],
  [1826, "5–6 years", "DPT booster-2"],
  [3652, "10 years", "Td (tetanus and adult diphtheria)"],
  [5844, "16 years", "Td"],
];

/** Pregnancy weight gain guideline (IOM 2009) by pre-pregnancy BMI: total kg range and 2nd/3rd-trimester kg/week. */
export function pregnancyGain(bmi: number, twins: boolean): { band: string; total: [number, number] | null; weekly: [number, number] } {
  if (bmi < 18.5) return { band: "Underweight", total: twins ? null : [12.5, 18], weekly: [0.44, 0.58] };
  if (bmi < 25) return { band: "Normal weight", total: twins ? [17, 25] : [11.5, 16], weekly: [0.35, 0.5] };
  if (bmi < 30) return { band: "Overweight", total: twins ? [14, 23] : [7, 11.5], weekly: [0.23, 0.33] };
  return { band: "Obese", total: twins ? [11, 19] : [5, 9], weekly: [0.17, 0.27] };
}

/** Blood pressure category (ACC/AHA 2017). */
export function bpCategory(sys: number, dia: number): { label: string; tone: CalcStat["tone"]; advice: string } {
  if (sys > 180 || dia > 120) return { label: "Hypertensive crisis", tone: "bad", advice: "Very high. Re-check after 5 minutes; if it stays this high, or you have chest pain, breathlessness, weakness or vision changes, get emergency care now." };
  if (sys >= 140 || dia >= 90) return { label: "High blood pressure – stage 2", tone: "bad", advice: "See a doctor soon; this level usually needs treatment as well as lifestyle changes." };
  if (sys >= 130 || dia >= 80) return { label: "High blood pressure – stage 1", tone: "warn", advice: "Talk to a doctor; less salt, regular exercise, weight control and less alcohol help." };
  if (sys >= 120) return { label: "Elevated", tone: "warn", advice: "Above normal. Lifestyle changes now can stop it rising." };
  if (sys < 90 || dia < 60) return { label: "Low (below 90/60)", tone: "warn", advice: "Low readings are often fine if you feel well; see a doctor if you feel dizzy, faint or unusually tired." };
  return { label: "Normal", tone: "good", advice: "Keep it up: re-check once or twice a year, or as your doctor advises." };
}

/** Combined time when workers/pipes act together (negative time = empties). */
export function combinedTime(times: number[]): number | null {
  const rate = times.reduce((s, t) => s + 1 / t, 0);
  return rate > 0 ? 1 / rate : null;
}

/** Month-by-month rent-vs-buy simulation; wealth of each path after `years`. */
export function rentVsBuy(o: { price: number; downPct: number; rate: number; tenure: number; rent: number; rentUp: number; appreciation: number; invest: number; maintPct: number; years: number; buyCostPct: number }) {
  const down = (o.price * o.downPct) / 100, loan = o.price - down;
  const emi = loan > 0 ? payment(loan, o.rate, o.tenure * 12) : 0;
  const ri = (1 + o.invest / 100) ** (1 / 12) - 1, rl = o.rate / 1200;
  let bal = loan, rent = o.rent, homeValue = o.price, renterPot = down + (o.price * o.buyCostPct) / 100, buyerPot = 0, rentPaid = 0;
  for (let m = 1; m <= o.years * 12; m++) {
    const owner = (bal > 0.005 ? emi : 0) + (homeValue * o.maintPct) / 1200;
    if (bal > 0.005) { const i = bal * rl; bal = Math.max(0, bal - (emi - i)); }
    renterPot = renterPot * (1 + ri) + Math.max(0, owner - rent);
    buyerPot = buyerPot * (1 + ri) + Math.max(0, rent - owner);
    rentPaid += rent;
    if (m % 12 === 0) { rent *= 1 + o.rentUp / 100; homeValue *= 1 + o.appreciation / 100; }
  }
  return { emi, buyWealth: homeValue - bal + buyerPot, rentWealth: renterPot, homeValue, balance: bal, rentPaid };
}

export const CALC_CONFIGS_N3: Record<string, CalcConfig> = {
  "education.exam-score": {
    fields: [
      select("exam", "Exam", Object.entries(EXAM_SCHEMES).map(([k, s]) => [k, s.label])),
      numF("correct", "Correct answers", "52", { min: 0 }), numF("wrong", "Wrong answers", "14", { min: 0 }),
      numF("total", "Total questions (optional)", "", { min: 0, hint: "Leave empty to use the exam's usual number." }),
      numF("plus", "Marks per correct", "1", { step: "any", show: (v) => v.exam === "custom" }),
      numF("minus", "Marks cut per wrong", "0.25", { step: "any", min: 0, show: (v) => v.exam === "custom" }),
    ],
    compute: (v) => {
      const s = EXAM_SCHEMES[v.exam ?? "jee"] ?? EXAM_SCHEMES.jee;
      const plus = v.exam === "custom" ? num(v.plus) : s.plus, minus = v.exam === "custom" ? Math.max(0, num(v.minus) || 0) : s.minus;
      const total = num(v.total) > 0 ? num(v.total) : s.questions;
      const [c, w] = [Math.max(0, num(v.correct) || 0), Math.max(0, num(v.wrong) || 0)];
      if (!Number.isFinite(plus) || plus <= 0) return null;
      if (c + w > total) return { error: `Correct + wrong (${c + w}) is more than the ${total} questions.` };
      const r = examScore(c, w, plus, minus), max = total * plus;
      const opts = minus > 0 ? Math.ceil(1 / r.breakEven - 1e-9) : 0;
      return {
        stats: [nstat("Your score", +r.score.toFixed(2), true, `/ ${max}`), pctS("Score %", (r.score / max) * 100), nstat("Marks lost to negatives", +r.lost.toFixed(2), false, undefined, r.lost > 0 ? "warn" : undefined), pctS("Accuracy", r.accuracy, false, r.accuracy >= 80 ? "good" : r.accuracy < 60 ? "warn" : undefined), nstat("Unattempted", total - c - w), nstat("Score with no wrong answers", c * plus)],
        note: minus > 0 ? `A guess gains marks on average only if you are more than ${(r.breakEven * 100).toFixed(0)}% sure. ${opts > 4 ? "Even a blind guess among 4 options gains slightly on average, but each wrong answer still costs marks." : `With 4 options, guess only once you can rule out at least ${5 - opts} of them.`}` : "No negative marking: attempt every question.",
      };
    },
  },
  "education.upsc-age-eligibility": {
    fields: [dateF("dob", "Date of birth", "2000-05-10"), numF("year", "Exam year", String(new Date().getFullYear() + 1), { min: 1990, max: 2100 }), select("cat", "Category", Object.entries(UPSC_RULES).map(([k, r]) => [k, r.label])), toggle("pwbd", "Person with benchmark disability (PwBD)"), numF("used", "Attempts already used", "0", { min: 0 })],
    compute: (v) => {
      const dob = ymd(v.dob), year = Math.round(num(v.year));
      if (!dob || !year) return null;
      const rule = UPSC_RULES[v.cat ?? "gen"] ?? UPSC_RULES.gen;
      const pw = flag(v.pwbd), upper = rule.upper + (pw ? 10 : 0);
      const attempts = rule.attempts === null ? null : pw ? Math.max(rule.attempts, 9) : rule.attempts;
      const age = ageOn(dob, new Date(Date.UTC(year, 7, 1)));
      const win = upscWindow(dob, upper);
      const used = Math.max(0, Math.round(num(v.used) || 0));
      const left = attempts === null ? null : Math.max(0, attempts - used);
      const ageOk = year >= win.first && year <= win.last;
      const ok = ageOk && (left === null || left > 0);
      const rows: (string | number)[][] = [];
      for (let y = Math.max(win.first, year - 2); y <= win.last && rows.length < 20; y++) {
        const a = ageOn(dob, new Date(Date.UTC(y, 7, 1)));
        rows.push([y, `${a.y} y ${a.m} m`, y < year ? "past" : y === year ? "this exam" : "eligible by age"]);
      }
      return {
        stats: [txt("Eligible for this exam?", ok ? "Yes" : "No", true, ok ? "good" : "bad"), txt("Age on 1 August", `${age.y} y ${age.m} m ${age.d} d`), nstat("Upper age limit", upper, false, "years"), txt("Last exam year by age", String(win.last)), txt("Attempts left", left === null ? "No limit (until the age limit)" : `${left} of ${attempts}`, false, left === 0 ? "bad" : undefined), nstat("Exam years left by age", Math.max(0, win.last - Math.max(year, win.first) + 1))],
        table: rows.length ? { caption: "Your age on 1 August of each exam year", head: ["Exam year", "Age", "Status"], rows } : undefined,
        note: `${!ageOk ? (year < win.first ? `You must be 21 on 1 August; your first eligible year is ${win.first}. ` : `You have crossed the upper age limit; the last eligible year was ${win.last}. `) : ""}Limits used: minimum 21; maximum 32 (General/EWS), 35 (OBC), 37 (SC/ST), +10 years for PwBD; attempts 6 (General/EWS), 9 (OBC and PwBD), unlimited for SC/ST. Ex-servicemen relaxations are not included. Always confirm with the latest UPSC notification.`,
      };
    },
  },
  "education.ca-exam-result": {
    fields: [
      seg("level", "Level", [["foundation", "Foundation (4 papers)"], ["inter", "Intermediate (6 papers)"]]),
      ...[1, 2, 3, 4, 5, 6].map((i) => numF(`p${i}`, `Paper ${i}`, ["62", "48", "41", "55", "38", "66"][i - 1], { min: 0, max: 100, suffix: "/100", show: i > 4 ? (v) => v.level === "inter" : undefined })),
    ],
    compute: (v) => {
      const inter = v.level === "inter", n = inter ? 6 : 4;
      const marks = Array.from({ length: n }, (_, i) => num(v[`p${i + 1}`]));
      if (marks.some((m) => !Number.isFinite(m) || m < 0 || m > 100)) return null;
      const groups = inter ? [[0, 1, 2], [3, 4, 5]] : [[0, 1, 2, 3]];
      const rows: (string | number)[][] = [];
      const results = groups.map((g, gi) => {
        const tot = g.reduce((s, i) => s + marks[i], 0), need = g.length * 50;
        const pass = g.every((i) => marks[i] >= 40) && tot >= need;
        g.forEach((i) => rows.push([inter ? `Group ${gi + 1}` : "All", `Paper ${i + 1}`, marks[i], marks[i] >= 40 ? (pass ? "pass" : "40+, group not cleared") : `below 40 (needs ${40 - marks[i]} more)`, !pass && inter && marks[i] >= 60 ? "exemption (60+)" : ""]));
        return { pass, tot, need, gi };
      });
      const allPass = results.every((r) => r.pass), total = marks.reduce((a, b) => a + b, 0);
      const passedOne = results.find((r) => r.pass);
      return {
        stats: [txt("Result", allPass ? (total >= n * 70 ? "Pass with distinction" : "Pass") : inter && passedOne ? `Passed group ${passedOne.gi + 1} only` : "Not passed", true, allPass ? "good" : "bad"), nstat("Aggregate", total, false, `/ ${n * 100}`), pctS("Aggregate %", total / n), ...results.map((r) => txt(inter ? `Group ${r.gi + 1} aggregate` : "Aggregate needed", `${r.tot} of ${r.need} needed${r.pass ? " ✓" : r.tot < r.need ? ` (short by ${r.need - r.tot})` : " (a paper is below 40)"}`, false, r.pass ? "good" : "warn"))],
        table: { caption: "Paper by paper", head: ["Group", "Paper", "Marks", "Status", "Exemption"], rows },
        note: "Rules used (ICAI): at least 40 in each paper and 50% aggregate in the group (Foundation: all four papers together). In Intermediate, a paper with 60+ in a group not cleared earns an exemption. Distinction: 70% aggregate when passing in one sitting. Check the current ICAI scheme.",
      };
    },
  },
  "education.gate-score": {
    fields: [numF("marks", "Your marks (out of 100)", "48", { min: 0, max: 100, step: "any" }), numF("q", "Qualifying marks (General)", "28", { min: 0, max: 100, step: "any", hint: "From the GATE result notice for your paper." }), numF("mt", "Mean of top 0.1% (Mt)", "82", { min: 0, max: 100, step: "any", hint: "Average marks of the top 0.1% of candidates (or the top 10)." }), select("cat", "Category", [["gen", "General"], ["obc", "OBC-NCL / EWS (90% of General)"], ["sc", "SC / ST / PwD (⅔ of General)"]])],
    compute: (v) => {
      const [m, q, mt] = [num(v.marks), num(v.q), num(v.mt)];
      if (![m, q, mt].every(Number.isFinite)) return null;
      if (mt <= q) return { error: "Mt must be higher than the qualifying marks." };
      const qc = v.cat === "obc" ? q * 0.9 : v.cat === "sc" ? (q * 2) / 3 : q;
      const s = gateScore(Math.max(m, 0), q, mt);
      const qualified = m >= qc;
      return {
        stats: [txt("GATE score", s === null ? (qualified ? "Below 350 (under the General cut-off)" : "Not qualified") : String(Math.round(s)), true, s !== null ? "good" : qualified ? undefined : "bad"), txt("Qualified?", qualified ? "Yes" : "No", false, qualified ? "good" : "bad"), nstat("Qualifying marks for your category", +qc.toFixed(2)), nstat("Marks above qualifying", +(m - qc).toFixed(2))],
        note: "Formula: score = 350 + 550 × (M − Mq) / (Mt − Mq), where Mq is the General qualifying mark, Mt the mean of the top 0.1% and M your (normalised, for multi-session papers) marks; capped at 1000.",
      };
    },
  },
  "education.cbse-best-five": {
    fields: [numF("eng", "English (or your language)", "84", { min: 0 }), ...[2, 3, 4, 5, 6].map((i) => numF(`s${i}`, `Subject ${i}${i === 6 ? " (optional 6th)" : ""}`, ["91", "78", "88", "95", "72"][i - 2], { min: 0 })), numF("outOf", "Each subject is out of", "100", { min: 1 })],
    compute: (v) => {
      const out = num(v.outOf) || 100, eng = num(v.eng);
      const subj = [2, 3, 4, 5, 6].map((i) => ((v[`s${i}`] ?? "").trim() === "" ? NaN : num(v[`s${i}`]))).filter(Number.isFinite);
      if (!Number.isFinite(eng)) return null;
      if (subj.length < 4) return { error: "Enter marks for at least five subjects (English + four)." };
      if ([eng, ...subj].some((x) => x < 0 || x > out)) return { error: `Marks must be between 0 and ${out}.` };
      const sorted = [...subj].sort((a, b) => b - a), sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
      const best5 = ((eng + sum(sorted.slice(0, 4))) / (5 * out)) * 100;
      const anyBest5 = (sum([eng, ...subj].sort((a, b) => b - a).slice(0, 5)) / (5 * out)) * 100;
      const all = (sum([eng, ...subj]) / ((subj.length + 1) * out)) * 100;
      const best4 = ((eng + sum(sorted.slice(0, 3))) / (4 * out)) * 100;
      return {
        stats: [pctS("Best five (English + best 4)", best5, true), pctS("Best five of any subjects", anyBest5), pctS("All subjects", all), pctS("Best four (language + best 3)", best4), txt("Left out of the best five", subj.length > 4 ? String(sorted[4]) : "none")],
        note: "CBSE does not declare an aggregate; each college or scholarship sets its rule. Many use English + best four; Delhi University uses one language + best three (best of four). Check the admission notice.",
      };
    },
  },
  "finance.lumpsum": {
    money: true,
    fields: [numF("p", "One-time investment", "100000", { min: 0 }), numF("r", "Expected return (per year)", "12", { suffix: "%", step: "any" }), numF("y", "Years", "10", { min: 1, max: 60 }), numF("inf", "Inflation (optional)", "6", { suffix: "%", step: "any", min: 0 })],
    compute: (v) => {
      const [p, r, y, inf] = [num(v.p), num(v.r), Math.round(num(v.y)), num(v.inf) || 0];
      if (!(p > 0) || !(y > 0) || !Number.isFinite(r)) return null;
      const fv = p * (1 + r / 100) ** y, real = fv / (1 + inf / 100) ** y;
      const rows = Array.from({ length: y }, (_, i) => { const val = p * (1 + r / 100) ** (i + 1); return [i + 1, val - p, val]; });
      return {
        stats: [money(`Value after ${y} years`, fv, true), money("Gain", fv - p, false, "good"), money("Worth in today's money", real), nstat("Money multiplied by", +(fv / p).toFixed(2), false, "×")],
        split: [{ label: "Invested", value: p }, { label: "Returns", value: fv - p }],
        table: { caption: "Year by year", head: ["Year", "Gain so far", "Value"], rows, fmt: ["int", "money", "money"] },
      };
    },
  },
  "finance.xirr": {
    money: true,
    fields: [area("flows", "Cash flows: date, amount (money you put in is negative)", "2022-01-10, -50000\n2022-07-10, -25000\n2023-01-10, -25000\n2023-09-05, -10000"), dateF("vdate", "Valuation date (optional)", "today"), numF("value", "Current value (optional)", "140000", { min: 0, hint: "Added as a final positive flow on the valuation date." })],
    compute: (v) => {
      const flows = parseFlows(v.flows ?? "");
      const vd = ymd(v.vdate) ?? todayU(), val = num(v.value);
      if (vd && val > 0) flows.push({ date: vd, amount: val });
      if (flows.length < 2) return null;
      const r = xirr(flows);
      if (r === null) return { error: "Need at least one negative (investment) and one positive (value or withdrawal) amount." };
      const invested = -flows.filter((f) => f.amount < 0).reduce((s, f) => s + f.amount, 0), got = flows.filter((f) => f.amount > 0).reduce((s, f) => s + f.amount, 0);
      return {
        stats: [pctS("XIRR (annualised)", r * 100, true, r >= 0 ? "good" : "bad"), money("Total invested", invested), money("Total value / withdrawn", got), money("Gain", got - invested, false, got >= invested ? "good" : "bad"), pctS("Absolute return", invested ? ((got - invested) / invested) * 100 : 0)],
        table: { caption: "Cash flows used", head: ["Date", "Amount"], rows: [...flows].sort((a, b) => a.date.getTime() - b.date.getTime()).map((f) => [fmtDate(f.date), f.amount]), fmt: ["text", "money"] },
        note: "XIRR is the yearly rate that makes all dated cash flows balance — the right return figure for SIPs and irregular investments (Excel's XIRR gives the same). One flow per line; dates as YYYY-MM-DD or DD/MM/YYYY.",
      };
    },
  },
  "finance.capital-gains-tax": {
    money: true,
    fields: [
      select("asset", "Asset", [["equity", "Listed shares / equity mutual funds"], ["debt", "Debt mutual funds (bought from 1 Apr 2023)"], ["gold", "Gold, gold ETF/fund, unlisted shares"], ["property", "Land or building"]]),
      dateF("buy", "Bought on", "2023-03-15"), dateF("sell", "Sold on", "today"),
      numF("cost", "Purchase cost", "300000", { min: 0 }), numF("sale", "Sale value", "520000", { min: 0 }),
      numF("used", "LTCG exemption already used this year", "0", { min: 0, show: (v) => (v.asset ?? "equity") === "equity" }),
      numF("slab", "Your income-tax slab rate", "30", { suffix: "%", min: 0, max: 42 }),
    ],
    compute: (v) => {
      const b = ymd(v.buy), s = ymd(v.sell), cost = num(v.cost), sale = num(v.sale), slab = num(v.slab) || 0;
      if (!b || !s || !(cost >= 0) || !(sale >= 0)) return null;
      if (s < b) return { error: "The sale date is before the purchase date." };
      const h = ageOn(b, s), heldMonths = h.y * 12 + h.m + (h.d > 0 ? 0.5 : 0);
      const gain = sale - cost, a = v.asset ?? "equity", ltLimit = a === "equity" ? 12 : 24;
      const long = a !== "debt" && heldMonths > ltLimit;
      let taxable = Math.max(0, gain), rate: number, label: string;
      if (a === "debt") { rate = slab; label = "Taxed at your slab rate (no long-term benefit)"; }
      else if (long) { rate = 12.5; label = "Long-term capital gain (LTCG) at 12.5%"; if (a === "equity") taxable = Math.max(0, gain - Math.max(0, 125000 - (num(v.used) || 0))); }
      else { rate = a === "equity" ? 20 : slab; label = a === "equity" ? "Short-term capital gain (STCG) at 20%" : "Short-term gain at your slab rate"; }
      const tax = (taxable * rate) / 100, cess = tax * 0.04;
      return {
        stats: [money("Tax payable (with 4% cess)", tax + cess, true, gain > 0 ? "warn" : "good"), money("Capital gain", gain, false, gain >= 0 ? "good" : "bad"), txt("Type", gain <= 0 ? "Capital loss (can be set off or carried forward 8 years)" : label), txt("Holding period", `${h.y} y ${h.m} m ${h.d} d${a === "debt" ? "" : ` (long-term after ${ltLimit} months)`}`), money("Taxable gain", gain > 0 ? taxable : 0), money("Net in hand after tax", sale - tax - cess)],
        note: "Rates for sales on or after 23 July 2024: equity LTCG 12.5% above ₹1.25 lakh a year, STCG 20%; other assets LTCG 12.5% without indexation (individuals selling land or buildings bought before 23 Jul 2024 may pick 20% with indexation instead). Surcharge, STT and pre-2018 grandfathering are not included. Not tax advice.",
      };
    },
  },
  "finance.scss": {
    money: true,
    fields: [numF("p", "Deposit", "1500000", { min: 1000, max: 3000000, hint: "₹1,000 to ₹30 lakh, in multiples of ₹1,000." }), numF("r", "Interest rate", "8.2", { suffix: "%", step: "any" }), dateF("start", "Deposit date", "today")],
    compute: (v) => {
      const [p, r] = [num(v.p), num(v.r)];
      if (!(p > 0) || !(r > 0)) return null;
      if (p > 3000000) return { error: "SCSS allows at most ₹30 lakh per person." };
      const q = (p * r) / 400, st = ymd(v.start);
      const rows = st ? Array.from({ length: 20 }, (_, i) => [i + 1, fmtDate(addMonthsU(st, (i + 1) * 3)), q]) : [];
      return {
        stats: [money("Interest every quarter", q, true), money("Per month (average)", q / 3), money("Per year", q * 4), money("Total interest in 5 years", q * 20, false, "good"), money("Deposit returned at maturity", p), txt("Maturity", st ? fmtDate(addMonthsU(st, 60)) : "after 5 years")],
        table: rows.length ? { caption: "Interest payouts (approximate dates)", head: ["#", "Date", "Interest"], rows, fmt: ["int", "text", "money"] } : undefined,
        note: "Senior Citizens' Savings Scheme: age 60+ (55+ for some retirees), 5-year term extendable by 3 years, interest paid quarterly and taxable; the deposit qualifies for 80C. The rate on your deposit date stays fixed for the term.",
      };
    },
  },
  "finance.post-office-mis": {
    money: true,
    fields: [seg("acc", "Account", [["single", "Single (max ₹9 lakh)"], ["joint", "Joint (max ₹15 lakh)"]]), numF("p", "Deposit", "900000", { min: 1000 }), numF("r", "Interest rate", "7.4", { suffix: "%", step: "any" })],
    compute: (v) => {
      const [p, r] = [num(v.p), num(v.r)], max = v.acc === "joint" ? 1500000 : 900000;
      if (!(p > 0) || !(r > 0)) return null;
      if (p > max) return { error: `The limit is ₹${max.toLocaleString("en-IN")} for a ${v.acc === "joint" ? "joint" : "single"} account.` };
      const m = (p * r) / 1200;
      return {
        stats: [money("Monthly income", m, true), money("Per year", m * 12), money("Total interest in 5 years", m * 60, false, "good"), money("Deposit returned at maturity", p)],
        note: "Post Office Monthly Income Scheme: 5-year term, interest paid every month (taxable, no 80C). Closing after 1 year costs 2% of the deposit, after 3 years 1%. The government sets the rate every quarter.",
      };
    },
  },
  "finance.kvp": {
    money: true,
    fields: [numF("p", "Investment", "100000", { min: 1000 }), numF("r", "Interest rate (compounded yearly)", "7.5", { suffix: "%", step: "any" }), dateF("start", "Investment date", "today")],
    compute: (v) => {
      const [p, r] = [num(v.p), num(v.r)];
      if (!(p > 0) || !(r > 0)) return null;
      const months = Math.ceil((12 * Math.log(2)) / Math.log(1 + r / 100) - 1e-6);
      const st = ymd(v.start);
      return {
        stats: [money("Maturity amount", p * 2, true), txt("Doubles in", `${Math.floor(months / 12)} years ${months % 12} months (${months} months)`), txt("Maturity date", st ? fmtDate(addMonthsU(st, months)) : "—"), money("Interest earned", p, false, "good")],
        note: "Kisan Vikas Patra doubles your money; the term depends on the rate when you invest (7.5% → 115 months). Interest is taxable and there is no 80C benefit. Encashment is allowed after 2½ years.",
      };
    },
  },
  "finance.gold-jewellery-price": {
    money: true,
    fields: [numF("w", "Weight", "10", { suffix: "g", step: "any", min: 0 }), select("k", "Purity", [["22", "22 karat (91.6%)"], ["24", "24 karat (99.9%)"], ["18", "18 karat (75%)"], ["14", "14 karat (58.5%)"]]), numF("rate", "Today's 24K rate per gram", "7800", { min: 0 }), numF("direct", "Or: jeweller's rate per gram for this purity", "", { min: 0, hint: "Fill this if the shop quotes a 22K rate; it overrides the 24K rate." }), seg("mtype", "Making charges", [["pct", "% of gold value"], ["gram", "₹ per gram"]]), numF("making", "Making charge", "12", { step: "any", min: 0 }), numF("stones", "Stones / other charges", "0", { min: 0 }), numF("gst", "GST", "3", { suffix: "%", step: "any", min: 0 })],
    compute: (v) => {
      const w = num(v.w), k = num(v.k), purity = k === 24 ? 0.999 : k === 22 ? 0.916 : k === 18 ? 0.75 : 0.585;
      const direct = num(v.direct), perGram = direct > 0 ? direct : (num(v.rate) * purity) / 0.999;
      if (!(w > 0) || !(perGram > 0)) return null;
      const gold = w * perGram;
      const making = v.mtype === "gram" ? w * (num(v.making) || 0) : (gold * (num(v.making) || 0)) / 100;
      const stones = num(v.stones) || 0, sub = gold + making + stones, gst = (sub * (num(v.gst) || 0)) / 100;
      return {
        stats: [money("Final price", sub + gst, true), money("Gold value", gold), money("Making charges", making), money("GST", gst), money("Rate used per gram", perGram), money("Effective price per gram", (sub + gst) / w)],
        split: [{ label: "Gold", value: gold }, { label: "Making", value: making }, { label: "Stones/other", value: stones }, { label: "GST", value: gst }],
        note: "When you sell or exchange, you usually get only the gold value (often minus a small deduction), not the making charges or GST. Insist on a BIS hallmark (HUID) and a bill showing weight, purity, rate and making charges separately.",
      };
    },
  },
  "business.partnership-profit-share": {
    money: true,
    fields: [numF("profit", "Profit (or loss) to share", "240000", { step: "any" }), area("partners", "Partners: name, capital, months invested", "Asha, 200000, 12\nRavi, 150000, 12\nMeena, 100000, 8"), toggle("equalTime", "Ignore months (share by capital only)")],
    compute: (v) => {
      const profit = num(v.profit);
      const ps = (v.partners ?? "").split(/\r?\n/).map((l) => l.split(/[,;\t]/).map((x) => x.trim())).filter((a) => a[0]).map((a) => ({ name: a[0], cap: num((a[1] ?? "").replace(/[₹\s]/g, "")), months: a[2] ? num(a[2]) : 12 }));
      if (!Number.isFinite(profit) || !ps.length) return null;
      if (ps.some((p) => !(p.cap > 0) || !(p.months > 0))) return { error: "Each line needs a name, a capital amount and (optionally) months." };
      const eq = flag(v.equalTime), w = ps.map((p) => p.cap * (eq ? 1 : p.months)), tot = w.reduce((a, b) => a + b, 0);
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      const ints = w.map((x) => Math.round(x)), d = ints.reduce((a, b) => gcd(a, b));
      return {
        stats: [txt("Ratio", ints.map((x) => x / d).join(" : "), true), ...ps.map((p, i) => money(p.name, (profit * w[i]) / tot))],
        table: { caption: "Shares", head: ["Partner", "Capital", "Months", "Weight", "Share %", "Share"], rows: ps.map((p, i) => [p.name, p.cap, eq ? "—" : p.months, w[i], +((w[i] / tot) * 100).toFixed(2), (profit * w[i]) / tot]), fmt: ["text", "money", "text", "money", "percent", "money"] },
        note: "Profit is shared in the ratio of capital × time (months), as in aptitude exams and when no partnership deed says otherwise. In a real firm the deed's ratio, partner salaries and interest on capital come first.",
      };
    },
  },
  "health.pregnancy-weight-gain": {
    fields: [numF("pre", "Weight before pregnancy", "58", { suffix: "kg", step: "any", min: 25 }), numF("h", "Height", "160", { suffix: "cm", step: "any", min: 100 }), numF("week", "Week of pregnancy", "24", { min: 1, max: 42 }), numF("now", "Weight now (optional)", "64", { suffix: "kg", step: "any", min: 0 }), toggle("twins", "Expecting twins")],
    compute: (v) => {
      const [pre, h, wk, now] = [num(v.pre), num(v.h), Math.round(num(v.week)), num(v.now)];
      if (!(pre > 0) || !(h > 0) || !(wk >= 1)) return null;
      const bmi = pre / (h / 100) ** 2, g = pregnancyGain(bmi, flag(v.twins));
      let lo = wk <= 13 ? (0.5 * wk) / 13 : 0.5 + (wk - 13) * g.weekly[0], hi = wk <= 13 ? (2 * wk) / 13 : 2 + (wk - 13) * g.weekly[1];
      if (g.total) { lo = Math.min(lo, g.total[0]); hi = Math.min(hi, g.total[1]); }
      const gained = now > 0 ? now - pre : NaN;
      const within = Number.isFinite(gained) && gained >= lo && gained <= hi;
      const status = !Number.isFinite(gained) ? "" : gained < lo ? "Below the suggested range" : gained > hi ? "Above the suggested range" : "Within the suggested range";
      return {
        stats: [txt("Suggested total gain", g.total ? `${g.total[0]}–${g.total[1]} kg` : "No guideline (ask your doctor)", true), txt("Pre-pregnancy BMI", `${bmi.toFixed(1)} (${g.band})`), txt(`Suggested gain by week ${wk}`, `${lo.toFixed(1)}–${hi.toFixed(1)} kg`), ...(Number.isFinite(gained) ? [nstat("You have gained", +gained.toFixed(1), false, "kg", within ? "good" : "warn"), txt("Status", status, false, within ? "good" : "warn")] : []), txt("Pace after week 13", `${g.weekly[0]}–${g.weekly[1]} kg per week`)],
        note: "Guidelines from the US Institute of Medicine (2009), also used in India: about 0.5–2 kg in the first trimester, then a steady weekly gain. Every pregnancy is different; follow your doctor's advice.",
      };
    },
  },
  "health.child-height-predictor": {
    fields: [seg("sex", "Child", [["boy", "Boy"], ["girl", "Girl"]]), numF("f", "Father's height", "172", { suffix: "cm", step: "any", min: 100, max: 230 }), numF("m", "Mother's height", "158", { suffix: "cm", step: "any", min: 100, max: 230 })],
    compute: (v) => {
      const [f, m] = [num(v.f), num(v.m)];
      if (!(f > 0) || !(m > 0)) return null;
      const t = (f + m + (v.sex === "girl" ? -13 : 13)) / 2;
      const ft = (cm: number) => { const inch = Math.round(cm / 2.54); return `${Math.floor(inch / 12)}′ ${inch % 12}″`; };
      return {
        stats: [nstat("Predicted adult height", +t.toFixed(1), true, "cm"), txt("In feet", ft(t)), txt("Likely range (±8.5 cm)", `${Math.round(t - 8.5)}–${Math.round(t + 8.5)} cm (${ft(t - 8.5)} – ${ft(t + 8.5)})`)],
        note: "Mid-parental height method: the parents' average height plus 6.5 cm for boys or minus 6.5 cm for girls. Most children end up within about 8.5 cm of it. Nutrition, sleep, activity and health also matter; a paediatrician can track growth on a chart.",
      };
    },
  },
  "health.steps-to-calories": {
    fields: [numF("steps", "Steps", "10000", { min: 0 }), numF("h", "Height", "165", { suffix: "cm", min: 100 }), numF("w", "Weight", "65", { suffix: "kg", step: "any", min: 20 }), seg("sex", "Sex", [["f", "Female"], ["m", "Male"]]), select("pace", "Pace", [["slow", "Slow (3.2 km/h)"], ["moderate", "Normal (4.8 km/h)"], ["brisk", "Brisk (5.6 km/h)"], ["fast", "Very brisk (6.4 km/h)"], ["run", "Jogging (8 km/h)"]], "moderate")],
    compute: (v) => {
      const [steps, h, w] = [num(v.steps), num(v.h), num(v.w)];
      if (!(steps > 0) || !(h > 0) || !(w > 0)) return null;
      const P: Record<string, [number, number]> = { slow: [3.2, 2.8], moderate: [4.8, 3.5], brisk: [5.6, 4.3], fast: [6.4, 5], run: [8, 8.3] };
      const [kmh, met] = P[v.pace ?? "moderate"] ?? P.moderate;
      const stride = (h * (v.pace === "run" ? 0.65 : v.sex === "m" ? 0.415 : 0.413)) / 100;
      const km = (steps * stride) / 1000, hours = km / kmh, kcal = met * w * hours;
      const mins = Math.round(hours * 60);
      return {
        stats: [nstat("Distance", +km.toFixed(2), true, "km"), nstat("Calories burned (approx.)", Math.round(kcal), false, "kcal"), txt("Time", `${Math.floor(mins / 60)} h ${mins % 60} min`), nstat("Steps per km", Math.round(1000 / stride)), nstat("Stride length", Math.round(stride * 100), false, "cm")],
        note: "Stride estimated from height (about 41% of height when walking, 65% when jogging); calories = MET × weight × time (ACSM compendium values). Fitness trackers measure your real stride and heart rate, so their numbers differ.",
      };
    },
  },
  "health.blood-pressure": {
    fields: [numF("sys", "Systolic (top number)", "128", { suffix: "mmHg", min: 50, max: 300 }), numF("dia", "Diastolic (bottom number)", "84", { suffix: "mmHg", min: 30, max: 200 }), numF("pulse", "Pulse (optional)", "", { suffix: "bpm", min: 0 })],
    compute: (v) => {
      const [s, d, p] = [num(v.sys), num(v.dia), num(v.pulse)];
      if (!(s > 0) || !(d > 0)) return null;
      if (d >= s) return { error: "The diastolic (bottom) number should be lower than the systolic (top) number." };
      const c = bpCategory(s, d);
      return {
        stats: [txt("Category", c.label, true, c.tone), txt("Reading", `${s}/${d} mmHg`), nstat("Pulse pressure", s - d, false, "mmHg", s - d > 60 ? "warn" : undefined), nstat("Mean arterial pressure", Math.round(d + (s - d) / 3), false, "mmHg"), ...(p > 0 ? [nstat("Pulse", p, false, "bpm", p < 50 || p > 100 ? "warn" : undefined)] : [])],
        table: { caption: "Categories (ACC/AHA 2017)", head: ["Category", "Systolic", "", "Diastolic"], rows: [["Normal", "below 120", "and", "below 80"], ["Elevated", "120–129", "and", "below 80"], ["Stage 1 high", "130–139", "or", "80–89"], ["Stage 2 high", "140 or more", "or", "90 or more"], ["Crisis", "over 180", "and/or", "over 120"]] },
        note: `${c.advice} One reading is not a diagnosis: measure seated after 5 minutes' rest, arm at heart level, on several days. Indian and European guidelines use 140/90 as the threshold for hypertension.`,
      };
    },
  },
  "health.baby-vaccination-schedule": {
    fields: [dateF("dob", "Baby's date of birth", "today")],
    compute: (v) => {
      const dob = ymd(v.dob);
      if (!dob) return null;
      const t = todayU().getTime();
      const items = UIP_SCHEDULE.map(([days, age, vac]) => ({ due: addDaysU(dob, days), age, vac }));
      const rows = items.map(({ due, age, vac }) => { const diff = Math.round((due.getTime() - t) / 86400000); return [age, fmtDate(due), vac, diff < -28 ? "past (check the card)" : diff < 0 ? "due now / overdue" : diff === 0 ? "today" : `in ${diff} days`]; });
      const next = items.find((x) => x.due.getTime() >= t - 28 * 86400000);
      return {
        stats: next ? [txt("Next due", `${next.age}: ${fmtDate(next.due)}`, true), txt("Vaccines", next.vac)] : [txt("Next due", "Schedule complete", true, "good")],
        table: { caption: "Vaccination dates (India's Universal Immunization Programme)", head: ["Age", "Due date", "Vaccines", "Status"], rows },
        note: "Based on the national schedule (UIP); dates are the earliest due dates. Private paediatricians often add IAP-recommended vaccines (influenza, typhoid, hepatitis A, varicella, MMR). Keep the vaccination card and confirm dates with your doctor or ASHA/ANM worker.",
      };
    },
  },
  "health.quit-smoking-savings": {
    money: true,
    fields: [numF("perDay", "Cigarettes per day", "10", { min: 0, step: "any" }), numF("price", "Price per cigarette", "18", { min: 0, step: "any" }), dateF("quit", "Quit date (optional)", ""), numF("r", "If you invest the savings at", "10", { suffix: "% a year", step: "any", min: 0 })],
    compute: (v) => {
      const [n, price, r] = [num(v.perDay), num(v.price), num(v.r) || 0];
      if (!(n > 0) || !(price > 0)) return null;
      const day = n * price, month = (day * 365) / 12, i = (1 + r / 100) ** (1 / 12) - 1;
      const fv = (m: number) => (i === 0 ? month * m : month * (((1 + i) ** m - 1) / i));
      const q = ymd(v.quit), days = q ? Math.max(0, Math.floor((todayU().getTime() - q.getTime()) / 86400000)) : 0;
      return {
        stats: [money("Saved per year", day * 365, true, "good"), money("Per month", month), money("In 10 years, invested", fv(120), false, "good"), money("In 20 years, invested", fv(240)), ...(q ? [nstat("Days smoke-free", days, false, "days", "good"), money("Saved so far", day * days, false, "good"), nstat("Cigarettes not smoked", Math.round(n * days))] : [])],
        note: "Health gains start fast: within a day carbon monoxide in the blood falls; after a year the extra risk of heart disease is about half. Free help in India: the national quitline 1800-11-2356.",
      };
    },
  },
  "calculators.time-and-work": {
    fields: [area("times", "Time each takes alone (one per line; minus for a pipe that empties)", "12\n15\n-20"), seg("unit", "Unit", [["days", "days"], ["hours", "hours"]]), numF("after", "Work done after (optional)", "4", { min: 0, step: "any" })],
    compute: (v) => {
      const ts = (v.times ?? "").split(/[\n,]/).map((x) => x.trim()).filter(Boolean).map(num).filter((x) => Number.isFinite(x) && x !== 0);
      if (!ts.length) return null;
      const u = v.unit === "hours" ? "hours" : "days", one = u.slice(0, -1);
      const t = combinedTime(ts), rate = ts.reduce((s, x) => s + 1 / x, 0), after = num(v.after);
      const fr = (x: number) => { for (let d = 1; d <= 5000; d++) { const n = x * d; if (Math.abs(n - Math.round(n)) < 1e-9) return `${Math.round(n)}/${d}`; } return x.toFixed(4); };
      return {
        stats: [t === null ? txt("Together", "Never finishes (emptying is faster)", true, "bad") : nstat("Together, it takes", +t.toFixed(3), true, u), txt(`Work per ${one} together`, fr(rate)), ...(after > 0 ? [pctS(`Done after ${after} ${u}`, Math.min(100, Math.max(0, rate * after * 100)))] : [])],
        table: { caption: "Each one's part", head: ["Worker / pipe", `Alone (${u})`, `Work per ${one}`, "Share of the work"], rows: ts.map((x, i) => [x < 0 ? `#${i + 1} (empties)` : `#${i + 1}`, Math.abs(x), fr(1 / Math.abs(x)), t === null || x < 0 ? "—" : `${((1 / x / ts.filter((y) => y > 0).reduce((s, y) => s + 1 / y, 0)) * 100).toFixed(1)}%`]) },
        note: "Add the rates (1 ÷ time): together time = 1 ÷ (1/a + 1/b + …), and an emptying pipe subtracts its rate. Works for time-and-work and pipes-and-cisterns questions in SSC, bank and CAT exams.",
      };
    },
  },
  "finance.rent-vs-buy": {
    money: true,
    fields: [numF("price", "Home price", "8000000", { min: 0 }), numF("down", "Down payment", "20", { suffix: "%", min: 0, max: 100 }), numF("rate", "Home loan rate", "8.5", { suffix: "%", step: "any" }), numF("tenure", "Loan tenure", "20", { suffix: "years", min: 1, max: 40 }), numF("buyCost", "Stamp duty, registration etc.", "7", { suffix: "% of price", step: "any", min: 0 }), numF("maint", "Maintenance & property tax", "0.5", { suffix: "% of value/yr", step: "any", min: 0 }), numF("rent", "Rent for a similar home", "25000", { suffix: "/month", min: 0 }), numF("rentUp", "Rent increase", "5", { suffix: "%/yr", step: "any" }), numF("app", "Home price growth", "5", { suffix: "%/yr", step: "any" }), numF("inv", "Return on invested savings", "10", { suffix: "%/yr", step: "any" }), numF("years", "Compare over", "15", { suffix: "years", min: 1, max: 40 })],
    compute: (v) => {
      const o = { price: num(v.price), downPct: num(v.down), rate: num(v.rate), tenure: num(v.tenure), rent: num(v.rent), rentUp: num(v.rentUp) || 0, appreciation: num(v.app) || 0, invest: num(v.inv) || 0, maintPct: num(v.maint) || 0, years: Math.round(num(v.years)), buyCostPct: num(v.buyCost) || 0 };
      if (!(o.price > 0) || !(o.rent >= 0) || !(o.years > 0) || !(o.tenure > 0) || !Number.isFinite(o.rate) || !(o.downPct >= 0)) return null;
      const r = rentVsBuy(o), buyBetter = r.buyWealth > r.rentWealth;
      return {
        stats: [txt(`Better after ${o.years} years`, buyBetter ? "Buying" : "Renting and investing", true, "good"), money("Wealth if you buy", r.buyWealth), money("Wealth if you rent", r.rentWealth), money("Difference", Math.abs(r.buyWealth - r.rentWealth)), money("Home loan EMI", r.emi), money("Home value then", r.homeValue), money("Loan still due", r.balance), money("Rent paid over the period", r.rentPaid)],
        note: "Buying = home value minus the loan left, plus savings invested in months when rent would cost more than owning. Renting = the down payment and buying costs invested, plus the monthly difference whenever owning costs more than rent. Tax benefits (24b, 80C, HRA) and moving costs are not included.",
      };
    },
  },
  "finance.ev-vs-petrol": {
    money: true,
    fields: [numF("km", "Distance per month", "1200", { suffix: "km", min: 0 }), numF("petrol", "Petrol price", "104", { suffix: "/litre", step: "any" }), numF("mileage", "Petrol vehicle mileage", "15", { suffix: "km/l", step: "any", min: 1 }), numF("kwh", "Electricity cost", "8", { suffix: "/kWh", step: "any", hint: "Home ~₹6–10; public fast charging ~₹18–25." }), numF("eff", "EV efficiency", "7", { suffix: "km/kWh", step: "any", min: 1, hint: "Cars ~6–8, scooters ~25–35." }), numF("premium", "Extra price of the EV", "300000", { min: 0 }), numF("mp", "Petrol servicing per year", "12000", { min: 0 }), numF("me", "EV servicing per year", "5000", { min: 0 })],
    compute: (v) => {
      const [km, pp, mil, kwh, eff, prem, mp, me] = [num(v.km), num(v.petrol), num(v.mileage), num(v.kwh), num(v.eff), num(v.premium) || 0, num(v.mp) || 0, num(v.me) || 0];
      if (!(km > 0) || !(pp > 0) || !(mil > 0) || !(kwh >= 0) || !(eff > 0)) return null;
      const pY = (km * 12 * pp) / mil + mp, eY = (km * 12 * kwh) / eff + me, save = pY - eY;
      const be = save > 0 ? prem / save : Infinity;
      return {
        stats: [money("Saved per year with the EV", save, true, save > 0 ? "good" : "bad"), txt("Extra price recovered in", Number.isFinite(be) ? `${Math.floor(be)} y ${Math.round((be % 1) * 12)} m` : "Never at these numbers"), money("Petrol: running cost per year", pY), money("EV: running cost per year", eY), money("Petrol cost per km", pp / mil), money("EV cost per km", kwh / eff), money("Net saving over 8 years", save * 8 - prem)],
        split: [{ label: "EV running cost/yr", value: eY }, { label: "Saved vs petrol", value: Math.max(0, save) }],
        note: "Battery replacement, insurance, resale value and road-tax differences are not included; many states waive road tax and registration fees on EVs.",
      };
    },
  },
};

/* Batch N6 (2026-12-22): career money, insurance, health planning. */
/** Leave encashment amount and the tax-exempt part (sec 10(10AA)) for a given salary and leave balance. */
export function leaveEncashment(o: { salary: number; days: number; divisor: number; retirement: boolean; govt: boolean; years: number; avg10: number; limit: number }) {
  const amount = (o.salary / o.divisor) * o.days;
  if (!o.retirement) return { amount, exempt: 0, rule: "Encashment while in service is fully taxable as salary." };
  if (o.govt) return { amount, exempt: amount, rule: "Central and state government employees: fully exempt at retirement." };
  const eligibleDays = Math.min(o.days, 30 * Math.floor(o.years));
  const exempt = Math.max(0, Math.min(amount, 10 * o.avg10, (eligibleDays * o.avg10) / 30, o.limit));
  return { amount, exempt, rule: "Exempt: the least of the amount received, 10 months' average salary, leave earned (30 days a year of service) × average salary, and the ₹25 lakh limit." };
}

/** Human-life-value cover: present value of the income the family would lose, plus debts, minus assets and existing cover. */
export function lifeCover(o: { income: number; ownShare: number; years: number; growth: number; ret: number; liabilities: number; assets: number; existing: number }) {
  const g = o.growth / 100, r = o.ret / 100, yearly = o.income * (1 - o.ownShare / 100);
  let pv = 0;
  for (let t = 0; t < o.years; t++) pv += (yearly * (1 + g) ** t) / (1 + r) ** (t + 1);
  return { pv, need: Math.max(0, pv + o.liabilities - o.assets - o.existing) };
}

export const sipFv = (m: number, ratePa: number, months: number) => { const i = (1 + ratePa / 100) ** (1 / 12) - 1; return i === 0 ? m * months : m * (((1 + i) ** months - 1) / i) * (1 + i); };

export const CALC_CONFIGS_N6: Record<string, CalcConfig> = {
  "finance.leave-encashment": {
    money: true,
    fields: [numF("salary", "Monthly basic + DA", "60000", { min: 0 }), numF("days", "Earned leave days to encash", "120", { min: 0 }), select("div", "Days in a month for the rate", [["30", "30 days (most companies)"], ["26", "26 working days"]]), toggle("ret", "At retirement or resignation", "true"), seg("emp", "Employer", [["private", "Private / PSU"], ["govt", "Central / state government"]]), numF("years", "Years of service", "20", { min: 0, show: (v) => v.ret !== "false" && v.emp !== "govt" }), numF("avg", "Average monthly salary, last 10 months", "60000", { min: 0, show: (v) => v.ret !== "false" && v.emp !== "govt" }), numF("limit", "Lifetime exemption limit", "2500000", { min: 0, show: (v) => v.ret !== "false" && v.emp !== "govt" })],
    compute: (v) => {
      const o = { salary: num(v.salary), days: num(v.days), divisor: num(v.div) || 30, retirement: v.ret !== "false", govt: v.emp === "govt", years: num(v.years) || 0, avg10: num(v.avg) || num(v.salary), limit: num(v.limit) || 2500000 };
      if (!(o.salary > 0) || !(o.days >= 0)) return null;
      const r = leaveEncashment(o);
      return {
        stats: [money("Leave encashment", r.amount, true), money("Tax-free part", r.exempt, false, "good"), money("Taxable part", r.amount - r.exempt, false, r.amount - r.exempt > 0 ? "warn" : "good"), money("Pay per leave day", o.salary / o.divisor)],
        note: `${r.rule} Formula: (basic + DA) ÷ ${o.divisor} × leave days. Check your company's leave policy for the divisor and the leave cap.`,
      };
    },
  },
  "finance.advance-tax": {
    money: true,
    fields: [numF("tax", "Estimated tax for the year (with cess)", "180000", { min: 0 }), numF("tds", "TDS / TCS already deducted", "40000", { min: 0 }), numF("fy", "Financial year starting in", String(new Date().getMonth() >= 3 ? new Date().getFullYear() : new Date().getFullYear() - 1), { min: 2000, max: 2100 }), toggle("presumptive", "Presumptive income (44AD / 44ADA)")],
    compute: (v) => {
      const due = num(v.tax) - (num(v.tds) || 0), fy = Math.round(num(v.fy));
      if (!Number.isFinite(due) || !fy) return null;
      if (due < 10000) return { stats: [txt("Advance tax needed?", "No — under ₹10,000 after TDS", true, "good"), money("Tax still payable", Math.max(0, due))], note: "Advance tax applies only when the tax left after TDS is ₹10,000 or more in the year. Senior citizens (60+) without business income are exempt." };
      const steps: [string, number][] = flag(v.presumptive) ? [[`15 Mar ${fy + 1}`, 100]] : [[`15 Jun ${fy}`, 15], [`15 Sep ${fy}`, 45], [`15 Dec ${fy}`, 75], [`15 Mar ${fy + 1}`, 100]];
      const rows = steps.map(([d, p], i) => [d, `${p}%`, (due * p) / 100, (due * (p - (i ? steps[i - 1][1] : 0))) / 100]);
      return {
        stats: [money("Advance tax to pay", due, true), txt("Next instalments", steps.map(([d, p]) => `${d}: ${p}%`).join(" · "))],
        table: { caption: `Advance tax schedule, FY ${fy}-${String((fy + 1) % 100).padStart(2, "0")}`, head: ["Due by", "Cumulative %", "Paid by then", "This instalment"], rows, fmt: ["text", "text", "money", "money"] },
        note: "Paying less than these shares costs 1% simple interest a month on the shortfall (sec 234C), and under 90% by 31 March adds interest under 234B. Pay online with challan ITNS 280.",
      };
    },
  },
  "finance.sip-delay-cost": {
    money: true,
    fields: [numF("sip", "Monthly SIP", "10000", { min: 0 }), numF("r", "Expected return", "12", { suffix: "% a year", step: "any" }), numF("years", "Years until the goal", "25", { min: 1, max: 60 }), numF("delay", "Delay before starting", "5", { suffix: "years", min: 0, max: 59 })],
    compute: (v) => {
      const [m, r, y, d] = [num(v.sip), num(v.r), Math.round(num(v.years)), Math.round(num(v.delay) || 0)];
      if (!(m > 0) || !(y > 0) || !Number.isFinite(r)) return null;
      if (d >= y) return { error: "The delay must be shorter than the time to the goal." };
      const now = sipFv(m, r, y * 12), later = sipFv(m, r, (y - d) * 12), need = (m * now) / later;
      return {
        stats: [money("Cost of waiting", now - later, true, "bad"), money("Corpus if you start now", now, false, "good"), money(`Corpus if you start in ${d} years`, later), money("SIP needed later for the same corpus", need, false, "warn"), pctS("Corpus lost to the delay", ((now - later) / now) * 100)],
        split: [{ label: "If delayed", value: later }, { label: "Lost by waiting", value: now - later }],
        note: `Starting ${d} years late cuts only ${d * 12} instalments (₹${Math.round(m * d * 12).toLocaleString("en-IN")} of your own money) but loses the compounding those early years would have earned.`,
      };
    },
  },
  "finance.term-insurance-cover": {
    money: true,
    fields: [numF("income", "Your yearly income", "1200000", { min: 0 }), numF("age", "Your age", "32", { min: 18, max: 70 }), numF("retire", "Retirement age", "60", { min: 30, max: 80 }), numF("own", "Share of income you spend on yourself", "25", { suffix: "%", min: 0, max: 90 }), numF("growth", "Yearly income growth", "6", { suffix: "%", step: "any" }), numF("ret", "Return on the payout", "7", { suffix: "%", step: "any" }), numF("debt", "Loans outstanding", "2500000", { min: 0 }), numF("goals", "Future goals to fund (education, marriage)", "2000000", { min: 0 }), numF("assets", "Savings and investments", "800000", { min: 0 }), numF("existing", "Existing life cover", "0", { min: 0 })],
    compute: (v) => {
      const years = Math.max(0, Math.round(num(v.retire) - num(v.age)));
      const o = { income: num(v.income), ownShare: num(v.own) || 0, years, growth: num(v.growth) || 0, ret: num(v.ret) || 0, liabilities: (num(v.debt) || 0) + (num(v.goals) || 0), assets: num(v.assets) || 0, existing: num(v.existing) || 0 };
      if (!(o.income > 0) || !(years > 0)) return null;
      const r = lifeCover(o);
      const round = (x: number) => Math.ceil(x / 500000) * 500000;
      return {
        stats: [money("Suggested term cover", round(r.need), true), money("Income replacement (present value)", r.pv), money("Plus loans and goals", o.liabilities), money("Minus savings and existing cover", o.assets + o.existing), txt("Rule of thumb (10–15× income)", `₹${(o.income * 10).toLocaleString("en-IN")} – ₹${(o.income * 15).toLocaleString("en-IN")}`), nstat("Years of income to replace", years, false, "years")],
        note: "Human-life-value method: what your family would lose (your income minus your own expenses, growing each year until retirement), valued today, plus debts and goals, minus what you already have. Choose a term that lasts until retirement. Not financial advice.",
      };
    },
  },
  "health.weight-loss-date": {
    fields: [numF("now", "Current weight", "82", { suffix: "kg", step: "any", min: 20 }), numF("goal", "Goal weight", "72", { suffix: "kg", step: "any", min: 20 }), select("pace", "Pace", [["0.25", "Gentle: 0.25 kg a week"], ["0.5", "Steady: 0.5 kg a week"], ["0.75", "Fast: 0.75 kg a week"], ["1", "Very fast: 1 kg a week"]], "0.5"), dateF("start", "Start date", "today")],
    compute: (v) => {
      const [w, g, pace] = [num(v.now), num(v.goal), num(v.pace) || 0.5];
      if (!(w > 0) || !(g > 0)) return null;
      const diff = w - g, gain = diff < 0, weeks = Math.abs(diff) / pace, start = ymd(v.start) ?? todayU();
      const end = addDaysU(start, Math.round(weeks * 7)), daily = (pace * 7700) / 7;
      const rows = Array.from({ length: Math.min(52, Math.ceil(weeks / 4)) }, (_, i) => { const wk = (i + 1) * 4; return [`Week ${wk}`, fmtDate(addDaysU(start, wk * 7)), +(w + (gain ? 1 : -1) * Math.min(Math.abs(diff), wk * pace)).toFixed(1)]; });
      return {
        stats: [txt("Goal date", Math.abs(diff) < 0.05 ? "You're there" : fmtDate(end), true, "good"), txt("Time needed", `${Math.ceil(weeks)} weeks (about ${(weeks / 4.345).toFixed(1)} months)`), nstat(gain ? "Daily surplus" : "Daily calorie deficit", Math.round(daily), false, "kcal", pace >= 1 ? "warn" : undefined), nstat(gain ? "To gain" : "To lose", +Math.abs(diff).toFixed(1), false, "kg")],
        table: rows.length ? { caption: "Checkpoints", head: ["When", "Date", "Expected weight (kg)"], rows } : undefined,
        note: "Uses about 7,700 kcal per kg of body fat. 0.5–1% of your weight a week is a safe pace for most adults; real progress is uneven (water weight moves first). Pregnant, under-18 or with a medical condition: ask a doctor first.",
      };
    },
  },
  "health.intermittent-fasting": {
    fields: [select("plan", "Plan", [["16", "16:8 (16 h fast, 8 h eating)"], ["14", "14:10 (beginner)"], ["18", "18:6"], ["20", "20:4"], ["23", "OMAD 23:1 (one meal a day)"], ["12", "12:12 (gentle)"]]), { id: "last", label: "Last meal finished at", kind: "time", default: "20:00" } as FieldDef],
    compute: (v) => {
      const fast = num(v.plan) || 16, m = (v.last ?? "").match(/^(\d{1,2}):(\d{2})/);
      if (!m) return null;
      const t0 = +m[1] * 60 + +m[2], end = (t0 + fast * 60) % 1440, eatEnd = (end + (24 - fast) * 60) % 1440;
      const hm = (x: number) => { const h = Math.floor(x / 60) % 24, mm = x % 60; return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
      const nextDay = t0 + fast * 60 >= 1440;
      const rows = [0, 4, 8, 12, 16, 18, 20, 23].filter((h) => h <= fast).map((h) => [`${h} h`, hm((t0 + h * 60) % 1440), h === 0 ? "Fast starts" : h === 4 ? "Blood sugar settles" : h === 8 ? "Liver glycogen running low" : h === 12 ? "Fat burning rises (ketosis may begin)" : h === 16 ? "Typical 16:8 finish" : h === 18 ? "Deeper ketosis for many people" : h === 20 ? "Long fast" : "OMAD meal time"]);
      return {
        stats: [txt("Break your fast at", `${hm(end)}${nextDay ? " (next day)" : ""}`, true, "good"), txt("Eating window", `${hm(end)} – ${hm(eatEnd)}`), nstat("Fasting hours", fast, false, "h"), nstat("Eating hours", 24 - fast, false, "h")],
        table: { caption: "Your fast, hour by hour (typical, varies by person)", head: ["Hours fasted", "Clock time", "What's happening"], rows },
        note: "Water, black coffee and plain tea are fine while fasting. Not for pregnant or breastfeeding women, people with diabetes on medication, eating disorders or under 18 without a doctor's advice.",
      };
    },
  },
  "health.protein-intake": {
    fields: [numF("w", "Body weight", "65", { suffix: "kg", step: "any", min: 20 }), select("goal", "Goal / activity", [["0.8", "Mostly sitting (0.8 g/kg)"], ["1.0", "Active / older adult (1.0 g/kg)"], ["1.4", "Losing fat, keeping muscle (1.4 g/kg)"], ["1.8", "Building muscle (1.8 g/kg)"], ["2.2", "Serious strength training (2.2 g/kg)"]], "1.0"), toggle("preg", "Pregnant or breastfeeding (+25 g)"), seg("diet", "Diet", [["veg", "Vegetarian"], ["egg", "Eggetarian"], ["nonveg", "Non-vegetarian"]]), numF("meals", "Meals a day", "3", { min: 1, max: 8 })],
    compute: (v) => {
      const w = num(v.w), perKg = num(v.goal) || 1, meals = Math.max(1, Math.round(num(v.meals) || 3));
      if (!(w > 0)) return null;
      const total = w * perKg + (flag(v.preg) ? 25 : 0);
      const foods: [string, string, number, string][] = [
        ["Paneer", "100 g", 18, "veg"], ["Soya chunks (dry)", "50 g", 26, "veg"], ["Dal / rajma / chana (cooked)", "1 katori (150 g)", 9, "veg"], ["Greek yoghurt / hung curd", "200 g", 18, "veg"], ["Curd", "200 g", 7, "veg"], ["Milk", "250 ml", 8, "veg"], ["Tofu (firm)", "100 g", 12, "veg"], ["Peanuts", "30 g", 7, "veg"], ["Sprouts (moong)", "1 cup", 7, "veg"],
        ["Egg", "1 large", 6, "egg"], ["Egg whites", "4", 14, "egg"], ["Chicken breast (cooked)", "100 g", 31, "nonveg"], ["Fish (cooked)", "100 g", 22, "nonveg"],
      ];
      const ok = (t: string) => t === "veg" || (t === "egg" && v.diet !== "veg") || (t === "nonveg" && v.diet === "nonveg");
      return {
        stats: [nstat("Protein per day", Math.round(total), true, "g"), nstat("Per meal", Math.round(total / meals), false, "g"), nstat("Calories from protein", Math.round(total * 4), false, "kcal")],
        table: { caption: "Protein in common foods (approximate)", head: ["Food", "Serving", "Protein (g)", "Servings to reach 25 g"], rows: foods.filter((f) => ok(f[3])).map((f) => [f[0], f[1], f[2], +(25 / f[2]).toFixed(1)]) },
        note: "ICMR suggests about 0.8–1 g per kg for Indian adults; active people and those losing weight benefit from more. Spread it across meals. People with kidney disease should follow their doctor's advice.",
      };
    },
  },
};

/* Batch N9 (2026-12-22): home, money, creator, sleep and study calculators. */
export const clock = (min: number) => { const x = ((Math.round(min) % 1440) + 1440) % 1440, h = Math.floor(x / 60); return `${((h + 11) % 12) + 1}:${String(x % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
const minutesOf = (s: string | undefined) => { const m = (s ?? "").match(/^(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : NaN; };
const timeF = (id: string, label: string, def: string): FieldDef => ({ id, label, kind: "time", default: def });
export const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);
export const r1 = (x: number) => Math.round(x * 10) / 10;
export const r2 = (x: number) => Math.round(x * 100) / 100;

/** Yearly rate (percent) at which `months` payments of `pay` repay `amount`. */
export function impliedRate(amount: number, pay: number, months: number): number {
  if (pay * months <= amount) return 0;
  let lo = 0, hi = 1000;
  for (let i = 0; i < 100; i++) { const mid = (lo + hi) / 2; if (payment(amount, mid, months) < pay) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** "No-cost" EMI: the EMIs add up to the price, but GST on the hidden interest, the fee and a lost discount still cost money. */
export function noCostEmi(o: { price: number; discount: number; months: number; rate: number; fee: number }) {
  const emi = o.price / o.months, i = o.rate / 1200;
  const principal = i === 0 ? o.price : (emi * (1 - (1 + i) ** -o.months)) / i;
  const interest = o.price - principal, gst = interest * 0.18, fee = o.fee * 1.18, cash = o.price - o.discount;
  const extra = gst + fee + o.discount;
  return { emi, interest, gst, fee, cash, total: o.price + gst + fee, extra, rate: impliedRate(cash - fee, emi + gst / o.months, o.months) };
}

/** Whole years, months and days between two dates (order doesn't matter). */
export function dateGap(a: Date, b: Date): { y: number; m: number; d: number; days: number } {
  const [s, e] = a <= b ? [a, b] : [b, a];
  let months = (e.getUTCFullYear() - s.getUTCFullYear()) * 12 + e.getUTCMonth() - s.getUTCMonth();
  // Clamp to the month's last day, so 31 Jan + 1 month is 28/29 Feb.
  const plus = (n: number) => { const last = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + n + 1, 0)).getUTCDate(); return new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + n, Math.min(s.getUTCDate(), last))); };
  if (plus(months) > e) months--;
  return { y: Math.floor(months / 12), m: months % 12, d: Math.round((+e - +plus(months)) / 86400000), days: Math.round((+e - +s) / 86400000) };
}

/** Bricks and mortar for a wall, sizes in cm with a 1 cm joint. */
export function brickCount(o: { areaM2: number; thickCm: number; l: number; w: number; h: number; waste: number; sand: number }) {
  const wall = (o.areaM2 * o.thickCm) / 100, each = ((o.l + 1) * (o.w + 1) * (o.h + 1)) / 1e6, net = wall / each;
  const mortar = Math.max(0, wall - (net * o.l * o.w * o.h) / 1e6), dry = mortar * 1.33;
  return { bricks: Math.ceil(net * (1 + o.waste / 100) - 1e-9), wall, mortar, cementBags: ((dry / (1 + o.sand)) * 1440) / 50, sandM3: (dry * o.sand) / (1 + o.sand) };
}

export const CALC_CONFIGS_N9: Record<string, CalcConfig> = {
  "calculators.gas-cylinder": {
    money: true,
    fields: [select("size", "Cylinder", [["14.2", "14.2 kg (home)"], ["5", "5 kg (small)"], ["19", "19 kg (commercial)"]]), numF("hours", "Burner time a day (all burners added)", "2.5", { suffix: "hours", min: 0, step: "any" }), select("rate", "Flame", [["0.12", "Mostly low"], ["0.17", "Medium"], ["0.24", "Mostly high"]], "0.17"), numF("price", "Refill price", "900", { min: 0 }), dateF("start", "Started on", "today")],
    compute: (v) => {
      const [kg, h, rate, price] = [num(v.size), num(v.hours), num(v.rate), num(v.price) || 0];
      if (!pos(kg, h, rate)) return null;
      const days = kg / (h * rate);
      return { stats: [nstat("Lasts about", Math.round(days), true, "days"), txt("Likely empty by", fmtDate(addDaysU(ymd(v.start) ?? todayU(), Math.round(days)))), money("Cost per day", price / days), nstat("Refills a year", r1(365 / days))], note: "An estimate: burners use roughly 0.12–0.24 kg of LPG an hour. A pressure cooker, lids and a clean blue flame make a cylinder last longer. Book the refill about a week before the date." };
    },
  },
  "calculators.water-tank": {
    fields: [seg("shape", "Shape", [["box", "Rectangular"], ["cyl", "Round (upright)"], ["lying", "Round (lying)"]]), select("unit", "Unit", [["0.3048", "Feet"], ["1", "Metres"], ["0.0254", "Inches"], ["0.01", "Centimetres"]]), numF("l", "Length", "5", { min: 0, step: "any", show: (v) => v.shape !== "cyl" }), numF("w", "Width", "4", { min: 0, step: "any", show: (v) => v.shape !== "cyl" && v.shape !== "lying" }), numF("d", "Diameter", "4", { min: 0, step: "any", show: (v) => v.shape === "cyl" || v.shape === "lying" }), numF("h", "Height", "4", { min: 0, step: "any", show: (v) => v.shape !== "lying" }), numF("people", "People at home", "4", { min: 1 }), numF("use", "Litres per person a day", "135", { min: 1 })],
    compute: (v) => {
      const u = num(v.unit) || 1, [l, w, d, h] = [num(v.l) * u, num(v.w) * u, num(v.d) * u, num(v.h) * u];
      const m3 = v.shape === "cyl" ? (Math.PI * d * d * h) / 4 : v.shape === "lying" ? (Math.PI * d * d * l) / 4 : l * w * h;
      if (!pos(m3)) return null;
      const litres = m3 * 1000, need = num(v.people) * num(v.use);
      return { stats: [nstat("Capacity", Math.round(litres), true, "litres"), nstat("US gallons", Math.round(litres / 3.785412)), nstat("Weight when full", Math.round(litres), false, "kg (water only)"), ...(pos(need) ? [nstat("Enough for", r1(litres / need), false, "days")] : [])], note: "Uses inside measurements filled to the brim; the usable amount is about 5–10% less. 135 litres a person a day is the common Indian planning figure." };
    },
  },
  "calculators.bricks": {
    fields: [numF("len", "Wall length", "4", { suffix: "m", min: 0, step: "any" }), numF("ht", "Wall height", "3", { suffix: "m", min: 0, step: "any" }), numF("open", "Doors and windows", "2", { suffix: "m²", min: 0, step: "any" }), select("thick", "Wall thickness", [["10", "Half brick, about 10 cm (4 inch)"], ["20", "One brick, about 20 cm (9 inch)"], ["30", "One and a half, about 30 cm"]], "20"), select("size", "Brick size", [["19x9x9", "19 × 9 × 9 cm (modular)"], ["23x11x7", "23 × 11 × 7 cm (traditional)"], ["39x19x19", "39 × 19 × 19 cm (concrete block)"]]), select("mix", "Mortar", [["6", "1 : 6"], ["4", "1 : 4"], ["5", "1 : 5"]]), numF("waste", "Wastage", "5", { suffix: "%", min: 0, max: 50 })],
    compute: (v) => {
      const area = num(v.len) * num(v.ht) - (num(v.open) || 0), [l, w, h] = (v.size || "19x9x9").split("x").map(Number);
      if (!pos(num(v.len), num(v.ht))) return null;
      if (area <= 0) return { error: "The doors and windows are larger than the wall." };
      const r = brickCount({ areaM2: area, thickCm: num(v.thick) || 20, l, w, h, waste: num(v.waste) || 0, sand: num(v.mix) || 6 });
      return { stats: [nstat("Bricks to buy", r.bricks, true), nstat("Cement", r1(r.cementBags), false, "bags of 50 kg"), nstat("Sand", r2(r.sandM3), false, "m³"), nstat("Wall area", r2(area), false, "m²"), nstat("Brickwork", r2(r.wall), false, "m³")], note: "Allows a 1 cm mortar joint and 33% extra dry mortar. Real use varies with the bricks and the mason, so confirm before a large order. Plaster is not included." };
    },
  },
  "calculators.staircase": {
    fields: [numF("rise", "Floor-to-floor height", "300", { suffix: "cm", min: 20, step: "any" }), numF("riser", "Preferred step height", "17", { suffix: "cm", min: 10, max: 25, step: "any" }), numF("tread", "Step depth", "27", { suffix: "cm", min: 15, max: 45, step: "any" })],
    compute: (v) => {
      const [H, r0, g] = [num(v.rise), num(v.riser), num(v.tread)];
      if (!pos(H, r0, g)) return null;
      const n = Math.max(1, Math.round(H / r0)), r = H / n, run = (n - 1) * g, comfort = 2 * r + g, ok = comfort >= 55 && comfort <= 70 && r <= 19;
      return { stats: [nstat("Steps up (risers)", n, true), nstat("Height of each step", r1(r), false, "cm"), nstat("Treads", n - 1), nstat("Floor length needed", Math.round(run), false, "cm"), nstat("Slope", r1((Math.atan2(r, g) * 180) / Math.PI), false, "°"), txt("Comfort", ok ? "Comfortable" : r > 19 ? "Steep: lower the step height" : comfort < 55 ? "Shallow steps" : "Steps too deep", false, ok ? "good" : "warn")], note: "Comfort rule: twice the step height plus the depth should be about 55–70 cm. Straight flight, with the top floor acting as the last tread. Check your local building rules, and add a landing on long flights." };
    },
  },
  "calculators.tv-distance": {
    fields: [numF("size", "TV size", "55", { suffix: "inch", min: 10, max: 200, step: "any" }), select("res", "Resolution", [["2160", "4K"], ["1080", "Full HD"], ["720", "HD"], ["4320", "8K"]]), numF("dist", "Your sofa distance (optional)", "2.5", { suffix: "m", min: 0, step: "any" })],
    compute: (v) => {
      const s = num(v.size), rows = num(v.res) || 2160;
      if (!pos(s)) return null;
      const k = Math.sqrt(337), w = (s * 0.0254 * 16) / k, h = (s * 0.0254 * 9) / k, at = (deg: number) => w / 2 / Math.tan((deg * Math.PI) / 360);
      const sharp = h / rows / Math.tan(Math.PI / 10800), d = num(v.dist), ideal = pos(d) ? (2 * d * Math.tan((30 * Math.PI) / 360) * k) / 16 / 0.0254 : 0;
      return { stats: [txt("Sit about", `${at(40).toFixed(1)}–${at(30).toFixed(1)} m away`, true, "good"), nstat("Pixels blend beyond", r1(sharp), false, "m"), txt("Screen size", `${Math.round(w * 100)} × ${Math.round(h * 100)} cm`), ...(ideal ? [nstat("Suggested TV for your sofa", Math.round(ideal), false, "inch or larger")] : [])], note: "Based on a 30° view for everyday TV and 40° for films. Sit closer than the blending distance and you may notice pixels; much farther and extra resolution makes no visible difference." };
    },
  },
  "calculators.curtain-fabric": {
    fields: [numF("w", "Rod width", "180", { suffix: "cm", min: 1 }), numF("h", "Finished length", "210", { suffix: "cm", min: 1 }), select("full", "Fullness", [["2", "Standard (2×)"], ["1.5", "Light (1.5×)"], ["2.5", "Rich (2.5×)"]]), select("fab", "Fabric width", [["137", "54 inch (137 cm)"], ["112", "44 inch (112 cm)"], ["150", "59 inch (150 cm)"], ["280", "110 inch (280 cm)"]]), numF("hem", "Hem and heading per piece", "30", { suffix: "cm", min: 0 }), numF("rep", "Pattern repeat (0 = plain)", "0", { suffix: "cm", min: 0 }), numF("n", "Windows", "1", { min: 1 })],
    compute: (v) => {
      const [w, h, f, fab] = [num(v.w), num(v.h), num(v.full), num(v.fab)], n = Math.max(1, Math.round(num(v.n) || 1)), rep = num(v.rep) || 0;
      if (!pos(w, h, f, fab)) return null;
      const drops = Math.ceil((w * f) / fab), cut0 = h + (num(v.hem) || 0), cut = rep > 0 ? Math.ceil(cut0 / rep) * rep : cut0, m = (drops * cut * n) / 100;
      return { stats: [nstat("Fabric to buy", Math.ceil(m * 10) / 10, true, "m"), nstat("Pieces per window", drops), nstat("Cut each piece", Math.round(cut), false, "cm"), nstat("In yards", r1(m / 0.9144))], note: "Pieces are joined side by side and split between the left and right curtain. Buy the same again for lining, and a little extra if the fabric may shrink." };
    },
  },
  "calculators.party-food": {
    fields: [numF("adults", "Adults", "30", { min: 0 }), numF("kids", "Children", "10", { min: 0 }), seg("type", "Food", [["veg", "Vegetarian"], ["mix", "Veg and non-veg"]]), select("app", "Appetite", [["1", "Normal"], ["0.85", "Light / many starters"], ["1.2", "Hearty"]])],
    compute: (v) => {
      const a = Math.max(0, num(v.adults) || 0), k = Math.max(0, num(v.kids) || 0), e = (a + k * 0.5) * (num(v.app) || 1);
      if (!pos(e)) return null;
      const kg = (g: number) => `${(Math.ceil((e * g) / 100) / 10).toFixed(1)} kg`, mix = v.type === "mix";
      const rows = [["Rice (uncooked)", "80 g", kg(80)], ["Rotis / puris", "3 pieces", `${Math.ceil(e * 3)}`], ["Flour for rotis", "90 g", kg(90)], ["Dal (uncooked)", "35 g", kg(35)], ["Paneer", mix ? "50 g" : "80 g", kg(mix ? 50 : 80)], ...(mix ? [["Chicken or mutton (raw, with bone)", "175 g", kg(175)]] : []), ["Vegetables", "150 g", kg(150)], ["Curd / raita", "80 g", kg(80)], ["Salad", "50 g", kg(50)], ["Sweets", "2 pieces", `${Math.ceil(e * 2)}`], ["Drinking water", "1 litre", `${Math.ceil(a + k)} litres`]];
      return { stats: [nstat("Full portions to cook", Math.ceil(e), true), nstat("Guests", a + k)], table: { caption: "Shopping list", head: ["Item", "Per portion", "Total"], rows }, note: "Typical amounts for one Indian lunch or dinner with several dishes; a child counts as half. Keep 5–10% extra, and cut each dish back if you serve more items." };
    },
  },
  "calculators.mobile-data": {
    fields: [numF("video", "Video a day", "1.5", { suffix: "hours", min: 0, step: "any" }), select("q", "Video quality", [["0.7", "SD 480p (0.7 GB an hour)"], ["1.5", "HD 720p (1.5 GB)"], ["3", "Full HD (3 GB)"], ["7", "4K (7 GB)"], ["0.3", "Data saver (0.3 GB)"]]), numF("reels", "Reels and social apps", "1", { suffix: "hours", min: 0, step: "any" }), numF("music", "Music", "0.5", { suffix: "hours", min: 0, step: "any" }), numF("calls", "Video calls", "0.25", { suffix: "hours", min: 0, step: "any" }), numF("web", "Browsing and maps", "1", { suffix: "hours", min: 0, step: "any" }), numF("plan", "Plan limit a day", "2", { suffix: "GB", min: 0, step: "any" })],
    compute: (v) => {
      const parts: [string, number][] = [["Video", (num(v.video) || 0) * (num(v.q) || 0.7)], ["Reels and social", (num(v.reels) || 0) * 0.8], ["Music", (num(v.music) || 0) * 0.07], ["Video calls", (num(v.calls) || 0) * 0.9], ["Browsing and maps", (num(v.web) || 0) * 0.1]];
      const day = parts.reduce((s, p) => s + p[1], 0), plan = num(v.plan);
      if (!pos(day)) return null;
      return { stats: [nstat("Data a day", r2(day), true, "GB"), nstat("In 28 days", r1(day * 28), false, "GB"), ...(pos(plan) ? [txt("Your plan", day <= plan ? `Enough, ${(plan - day).toFixed(1)} GB spare a day` : `Short by ${(day - plan).toFixed(1)} GB a day`, false, day <= plan ? "good" as const : "warn" as const)] : [])], table: { caption: "Where it goes", head: ["Use", "GB a day"], rows: parts.map(([n, g]) => [n, r2(g)]) }, note: "Typical rates; apps vary and many change quality by themselves. Setting video to 480p on mobile data usually saves the most." };
    },
  },
  "calculators.video-file-size": {
    fields: [numF("min", "Length", "10", { suffix: "min", min: 0, step: "any" }), select("preset", "Quality", [["8", "1080p, 8 Mbps"], ["12", "1080p 60 fps, 12 Mbps"], ["5", "720p, 5 Mbps"], ["2.5", "480p, 2.5 Mbps"], ["35", "4K, 35 Mbps"], ["custom", "My own bitrate"]]), numF("br", "Video bitrate", "10", { suffix: "Mbps", min: 0, step: "any", show: (v) => v.preset === "custom" }), numF("audio", "Audio bitrate", "192", { suffix: "kbps", min: 0 }), numF("up", "Upload speed", "20", { suffix: "Mbps", min: 0, step: "any" }), numF("limit", "Size limit (0 = none)", "0", { suffix: "MB", min: 0, step: "any" })],
    compute: (v) => {
      const sec = num(v.min) * 60, br = v.preset === "custom" ? num(v.br) : num(v.preset), audio = (num(v.audio) || 0) / 1000;
      if (!pos(sec, br)) return null;
      const mb = ((br + audio) * sec) / 8, up = num(v.up), limit = num(v.limit), fit = pos(limit) ? (limit * 8) / sec - audio : 0;
      return { stats: [txt("File size", mb >= 1000 ? `${(mb / 1000).toFixed(2)} GB` : `${mb.toFixed(1)} MB`, true), nstat("Per minute", r1((mb / sec) * 60), false, "MB"), ...(pos(up) ? [txt("Upload time", (() => { const s = (mb * 8) / up; return s < 90 ? `${Math.ceil(s)} seconds` : `${Math.ceil(s / 60)} minutes`; })())] : []), ...(pos(limit) ? [txt("To fit the limit", fit > 0 ? `use ${fit.toFixed(2)} Mbps video or less` : "not possible at this length", false, fit >= br ? "good" as const : "warn" as const)] : [])], note: "Size = (video + audio bitrate) × length ÷ 8, with 1 MB = 1,000,000 bytes. Variable-bitrate files can come out smaller or larger." };
    },
  },
  "calculators.cctv-storage": {
    fields: [numF("cams", "Cameras", "4", { min: 1 }), select("res", "Resolution", [["2", "2 MP (1080p)"], ["4", "4 MP"], ["5", "5 MP"], ["8", "8 MP (4K)"]]), seg("codec", "Compression", [["h265", "H.265"], ["h264", "H.264"]]), numF("fps", "Frames a second", "15", { min: 1, max: 60 }), numF("hours", "Recording a day", "24", { suffix: "hours", min: 0, max: 24, step: "any" }), numF("days", "Days to keep", "30", { min: 1 })],
    compute: (v) => {
      const [n, mp, fps, h, d] = [num(v.cams), num(v.res), num(v.fps), num(v.hours), num(v.days)];
      if (!pos(n, mp, fps, h, d)) return null;
      const each = mp * (fps / 15) ** 0.7 * (v.codec === "h264" ? 1.5 : 0.75), tb = (each * n * h * 3600 * d) / 8 / 1e6;
      const disk = [0.5, 1, 2, 4, 6, 8, 10, 12, 16, 20].find((x) => x * 0.93 >= tb);
      return { stats: [txt("Storage needed", tb >= 1 ? `${tb.toFixed(1)} TB` : `${Math.round(tb * 1000)} GB`, true), txt("Hard disk to buy", disk ? (disk < 1 ? "500 GB" : `${disk} TB`) : "More than one disk"), nstat("Bitrate per camera (estimate)", r1(each), false, "Mbps"), nstat("Total network load", r1(each * n), false, "Mbps")], note: "An estimate from typical bitrates; busy scenes and night noise need more, motion-only recording much less. Your recorder's settings show the real bitrate. Choose a surveillance-grade disk." };
    },
  },
  "finance.no-cost-emi": {
    money: true,
    fields: [numF("price", "Price on EMI", "60000", { min: 0 }), numF("disc", "Discount you lose by not paying in full", "3000", { min: 0 }), numF("n", "Months", "6", { min: 2, max: 60 }), numF("rate", "Bank's EMI rate", "16", { suffix: "% a year", min: 0, max: 60, step: "any" }), numF("fee", "Processing fee (before GST)", "199", { min: 0 })],
    compute: (v) => {
      const o = { price: num(v.price), discount: num(v.disc) || 0, months: Math.round(num(v.n)), rate: num(v.rate) || 0, fee: num(v.fee) || 0 };
      if (!pos(o.price, o.months)) return null;
      if (o.discount + o.fee * 1.18 >= o.price) return { error: "The discount and fee must be smaller than the price." };
      const r = noCostEmi(o);
      return { stats: [money("Real extra cost", r.extra, true, r.extra > 0 ? "warn" : "good"), pctS("Real yearly interest", r1(r.rate)), money("EMI (before GST)", r.emi), money("You pay in total", r.total), money("If you pay in full today", r.cash, false, "good")], table: { caption: "Where the extra comes from", head: ["Part", "Amount"], rows: [["18% GST on the bank's interest", r.gst], ["Processing fee with GST", r.fee], ["Discount you miss", o.discount]], fmt: ["text", "money"] }, note: "In a no-cost EMI the shop covers the interest as a discount, but the bank still charges 18% GST on it. Your card's statement shows the exact figures. If there's no cash discount and no fee, the extra cost is small." };
    },
  },
  "finance.loan-balance-transfer": {
    money: true,
    fields: [numF("bal", "Loan left", "3000000", { min: 0 }), numF("m", "Months left", "180", { min: 1, max: 480 }), numF("old", "Current rate", "9.2", { suffix: "%", min: 0, step: "any" }), numF("neu", "New rate", "8.4", { suffix: "%", min: 0, step: "any" }), numF("fee", "Transfer costs (fees, legal, stamp)", "20000", { min: 0 })],
    compute: (v) => {
      const [b, m, o, n, fee] = [num(v.bal), Math.round(num(v.m)), num(v.old), num(v.neu), num(v.fee) || 0];
      if (!pos(b, m) || !(o >= 0) || !(n >= 0)) return null;
      const a = payment(b, o, m), c = payment(b, n, m), save = (a - c) * m - fee, even = a > c ? Math.ceil(fee / (a - c)) : 0;
      const same = amortise(b, n, m, Math.max(0, a - c));
      return { stats: [money(save >= 0 ? "You save" : "You lose", Math.abs(save), true, save > 0 ? "good" : "bad"), money("Current EMI", a), money("New EMI", c), txt("Costs recovered in", a > c ? `${even} months` : "never"), ...(a > c ? [txt("Keep paying the old EMI", `finish ${m - same.months} months sooner`)] : [])], note: "Same months left, floating rates assumed steady. Ask your current bank for a lower rate first: a conversion fee is often cheaper than moving the loan. Don't restart a long tenure, or the interest saved disappears." };
    },
  },
  "finance.hours-of-work": {
    money: true,
    fields: [numF("price", "Price of the item", "25000", { min: 0 }), numF("pay", "Monthly take-home pay", "50000", { min: 0 }), numF("days", "Working days a month", "22", { min: 1, max: 31 }), numF("hrs", "Hours a day, with travel", "9.5", { min: 0.5, max: 24, step: "any" }), numF("r", "Return if invested instead", "10", { suffix: "% a year", min: 0, step: "any" })],
    compute: (v) => {
      const [p, pay, d, h] = [num(v.price), num(v.pay), num(v.days), num(v.hrs)];
      if (!pos(p, pay, d, h)) return null;
      const hour = pay / (d * h), hours = p / hour;
      return { stats: [nstat("Hours of your work", r1(hours), true, "hours"), nstat("Working days", r1(hours / h)), money("You really earn per hour", hour), pctS("Share of a month's pay", (p / pay) * 100), money("Invested for 10 years", p * (1 + (num(v.r) || 0) / 100) ** 10)], note: "Including travel time shows what an hour of your day is really worth. The investment figure is before tax and not guaranteed." };
    },
  },
  "business.overtime-pay": {
    money: true,
    fields: [numF("sal", "Monthly basic + DA", "26000", { min: 0 }), select("days", "Days used for the daily rate", [["26", "26 days"], ["30", "30 days"]]), numF("hrs", "Normal hours a day", "8", { min: 1, max: 24, step: "any" }), numF("ot", "Overtime hours this month", "20", { min: 0, step: "any" }), select("x", "Overtime rate", [["2", "Double (2×)"], ["1.5", "Time and a half (1.5×)"], ["1", "Normal (1×)"]])],
    compute: (v) => {
      const [s, d, h, ot, x] = [num(v.sal), num(v.days), num(v.hrs), num(v.ot), num(v.x)];
      if (!pos(s, d, h, x) || !(ot >= 0)) return null;
      const hour = s / d / h;
      return { stats: [money("Overtime pay", hour * x * ot, true, "good"), money("Normal hourly rate", hour), money("Overtime hourly rate", hour * x), money("Month's total", s + hour * x * ot)], note: "In India, factory and many shop workers are entitled to twice the ordinary rate for overtime; managers and some office staff aren't covered. Check your state's rules and your contract." };
    },
  },
  "business.youtube-earnings": {
    money: true,
    fields: [numF("views", "Long-video views a month", "100000", { min: 0 }), numF("rpm", "RPM for long videos (per 1,000 views)", "60", { min: 0, step: "any" }), numF("shorts", "Shorts views a month", "200000", { min: 0 }), numF("srpm", "RPM for Shorts", "3", { min: 0, step: "any" }), numF("other", "Sponsors and affiliates a month", "0", { min: 0 })],
    compute: (v) => {
      const long = ((num(v.views) || 0) * (num(v.rpm) || 0)) / 1000, sh = ((num(v.shorts) || 0) * (num(v.srpm) || 0)) / 1000, other = num(v.other) || 0, m = long + sh + other;
      if (!pos(m)) return null;
      return { stats: [money("Estimated per month", m, true), money("Per year", m * 12), txt("Likely range", `${Math.round(m * 0.6).toLocaleString("en-IN")} – ${Math.round(m * 1.4).toLocaleString("en-IN")} a month`)], split: [{ label: "Long videos", value: long }, { label: "Shorts", value: sh }, { label: "Sponsors", value: other }].filter((x) => x.value > 0), note: "RPM is what you keep per 1,000 views after YouTube's share; find yours in YouTube Studio → Analytics → Revenue. It varies a lot by topic, country and season, so treat this as a planning figure." };
    },
  },
  "health.caffeine-cutoff": {
    fields: [timeF("bed", "Bedtime", "23:00"), timeF("cup", "Last cup at", "17:00"), select("mg", "Drink", [["95", "Filter coffee, 240 ml (95 mg)"], ["60", "Instant coffee (60 mg)"], ["40", "Tea / chai (40 mg)"], ["75", "Espresso or cappuccino (75 mg)"], ["80", "Energy drink, 250 ml (80 mg)"], ["35", "Cola, 330 ml (35 mg)"]]), numF("cups", "Cups", "1", { min: 0.5, max: 10, step: "any" }), select("hl", "How long caffeine affects you", [["5", "Average"], ["3.5", "Wears off quickly"], ["7", "Lasts long / sensitive"]])],
    compute: (v) => {
      const bed = minutesOf(v.bed), cup = minutesOf(v.cup), mg = num(v.mg) * num(v.cups), hl = num(v.hl) || 5;
      if (!pos(mg) || Number.isNaN(bed) || Number.isNaN(cup)) return null;
      const gap = (bed - cup + 1440) % 1440, left = mg * 0.5 ** (gap / 60 / hl), need = Math.max(0, hl * Math.log2(mg / 25)) * 60;
      return { stats: [nstat("Still in your body at bedtime", Math.round(left), true, "mg", left > 25 ? "warn" : "good"), txt("Better to finish by", need >= 1440 ? "the day before" : clock(bed - need)), pctS("Share left", (left / mg) * 100)], table: { caption: "Caffeine left after the last cup", head: ["Time", "mg"], rows: [0, 2, 4, 6, 8, 10, 12].map((h) => [clock(cup + h * 60), Math.round(mg * 0.5 ** (h / hl))]) }, note: "Uses a typical 5-hour half-life and aims for 25 mg or less at bedtime. Most healthy adults can have up to about 400 mg a day; in pregnancy the usual advice is under 200 mg." };
    },
  },
  "health.sleep-debt": {
    fields: [area("log", "Hours slept each night (one per line or with commas)", "6.5, 7, 5.5, 6, 7, 8.5, 8"), select("need", "Sleep you need", [["8", "8 hours (adult)"], ["7", "7 hours"], ["9", "9 hours (teenager)"], ["10", "10 hours (child)"]])],
    compute: (v) => {
      const xs = (v.log ?? "").split(/[\s,;]+/).filter(Boolean).map(Number), need = num(v.need) || 8;
      if (!xs.length) return null;
      if (xs.some((x) => !(x >= 0 && x <= 24))) return { error: "Enter hours between 0 and 24, for example 6.5, 7, 8." };
      const total = xs.reduce((a, b) => a + b, 0), debt = need * xs.length - total, avg = total / xs.length;
      return { stats: [txt("Sleep debt", debt > 0 ? `${r1(debt)} ${r1(debt) === 1 ? "hour" : "hours"}` : "None", true, debt > 5 ? "warn" : "good"), nstat("Average a night", r1(avg), false, "hours"), nstat("Nights below your need", xs.filter((x) => x < need).length), ...(debt > 0 ? [nstat("Nights to catch up at +1 hour", Math.ceil(debt))] : [])], note: "Extra sleep at the weekend helps only partly; an earlier, steady bedtime works better. If you sleep enough but still feel tired most days, talk to a doctor." };
    },
  },
  "education.reading-planner": {
    fields: [numF("pages", "Pages left to read", "320", { min: 1 }), numF("speed", "Pages an hour", "30", { min: 1, step: "any" }), numF("mins", "Minutes a day", "30", { min: 1, max: 1440 }), dateF("start", "Start on", "today"), dateF("by", "Finish by (optional)")],
    compute: (v) => {
      const [p, s, m] = [num(v.pages), num(v.speed), num(v.mins)];
      if (!pos(p, s, m)) return null;
      const start = ymd(v.start) ?? todayU(), perDay = (s * m) / 60, days = Math.ceil(p / perDay - 1e-9), by = ymd(v.by), have = by ? Math.round((+by - +start) / 86400000) + 1 : 0;
      if (by && have < 1) return { error: "The finish date is before the start date." };
      return { stats: [txt("You finish on", fmtDate(addDaysU(start, days - 1)), true, "good"), nstat("Days", days), nstat("Pages a day", r1(perDay)), nstat("Total reading time", r1(p / s), false, "hours"), ...(by ? [txt("To finish by your date", `${Math.ceil(p / have)} pages, ${Math.ceil((p / have / s) * 60)} minutes a day`)] : [])], note: "Time yourself on 5 pages to find your real speed. Textbooks usually take two or three times as long as a novel." };
    },
  },
  "date-time.age-difference": {
    fields: [dateF("a", "First person's birth date", "1998-03-15"), dateF("b", "Second person's birth date", "2001-11-02")],
    compute: (v) => {
      const a = ymd(v.a), b = ymd(v.b);
      if (!a || !b) return null;
      const g = dateGap(a, b), same = g.days === 0, part = (n: number, w: string) => (n ? `${n} ${w}${n === 1 ? "" : "s"}` : "");
      return { stats: [txt("Age difference", same ? "Born on the same day" : [part(g.y, "year"), part(g.m, "month"), part(g.d, "day")].filter(Boolean).join(", "), true), nstat("In days", g.days, false, "days"), nstat("In weeks", r1(g.days / 7), false, "weeks"), ...(same ? [] : [txt("Older", a < b ? "First person" : "Second person"), txt("One was twice the other's age on", fmtDate(addDaysU(a < b ? b : a, g.days)))])], note: "Counted in calendar years, months and days." };
    },
  },
};
