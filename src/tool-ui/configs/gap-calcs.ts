/** Batch N1 (2026-12-21): CSS design generators and money calculators. Merged by ./calculators.ts. */
import { parseColor, type Rgb } from "@/engines/color/color";
import { hex } from "@/engines/color/design";
import { num, type FieldDef } from "../parts/fields";
import type { CalcConfig, CalcStat } from "../templates/calc-types";

type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, ...extra });
const color = (id: string, label: string, def: string): FieldDef => ({ id, label, kind: "color", default: def });
const toggle = (id: string, label: string, def = "false"): FieldDef => ({ id, label, kind: "toggle", default: def });
const area = (id: string, label: string, def: string): FieldDef => ({ id, label, kind: "textarea", default: def, rows: 4, width: "full", mono: true });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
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
