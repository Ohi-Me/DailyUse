/** Batch K colour and CSS design tools. Merged by ./calculators.ts. */
import { contrastRatio, parseColor, toHsl, type Rgb } from "@/engines/color/color";
import {
  boxShadowCss, deltaE, fluidClamp, gradientCss, harmony, hex, kelvinToRgb, mix, simulateCvd, tintShadeScale, typeScale, type Cvd, type Harmony,
} from "@/engines/color/design";
import { num, type FieldDef } from "../parts/fields";
import type { CalcConfig, CalcStat } from "../templates/calc-types";

type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, ...extra });
const color = (id: string, label: string, def: string): FieldDef => ({ id, label, kind: "color", default: def });
const toggle = (id: string, label: string, def = "false"): FieldDef => ({ id, label, kind: "toggle", default: def });
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const code = (label: string, value: string): CalcStat => ({ label, value, copy: true });
const col = (v: string | undefined) => parseColor(v ?? "");
const textOn = (c: Rgb) => (contrastRatio(c, { r: 255, g: 255, b: 255, a: 1 }) >= contrastRatio(c, { r: 0, g: 0, b: 0, a: 1 }) ? "#ffffff" : "#000000");
const slug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand";

export const CALC_CONFIGS_DESIGN: Record<string, CalcConfig> = {
  "color-design.palette-generator": {
    fields: [color("base", "Base colour", "#2563eb"), select("kind", "Harmony", [["complementary", "Complementary"], ["analogous", "Analogous"], ["triadic", "Triadic"], ["split", "Split complementary"], ["tetradic", "Tetradic (rectangle)"], ["square", "Square"], ["monochromatic", "Monochromatic"]])],
    compute: (v) => {
      const base = col(v.base);
      if (!base) return null;
      const list = harmony(base, v.kind as Harmony).map(hex);
      return {
        swatches: list.map((h, i) => ({ label: `${i + 1}. ${h}`, color: h })),
        stats: [code("Colours", list.join(", ")), code("CSS variables", list.map((h, i) => `--color-${i + 1}: ${h};`).join("\n"))],
        note: "Harmonies rotate the hue on the colour wheel while keeping saturation and lightness.",
      };
    },
  },
  "color-design.tints-shades": {
    fields: [color("base", "Base colour (step 500)", "#0ea5e9"), { id: "name", label: "Name for the variables", kind: "text", default: "brand" }],
    compute: (v) => {
      const base = col(v.base);
      if (!base) return null;
      const scale = tintShadeScale(base);
      const n = slug(v.name ?? "brand");
      return {
        swatches: scale.map((s) => ({ label: `${s.step} ${hex(s.color)}`, color: hex(s.color) })),
        stats: [code("CSS variables", scale.map((s) => `--${n}-${s.step}: ${hex(s.color)};`).join("\n")), code("Tailwind theme (v4 @theme)", `@theme {\n${scale.map((s) => `  --color-${n}-${s.step}: ${hex(s.color)};`).join("\n")}\n}`)],
        table: { caption: "Contrast with white and black text", head: ["Step", "Hex", "On white", "On black"], rows: scale.map((s) => [s.step, hex(s.color), `${contrastRatio(s.color, { r: 255, g: 255, b: 255, a: 1 }).toFixed(2)}:1`, `${contrastRatio(s.color, { r: 0, g: 0, b: 0, a: 1 }).toFixed(2)}:1`]) },
      };
    },
  },
  "color-design.gradient-generator": {
    fields: [
      seg("type", "Type", [["linear", "Linear"], ["radial", "Radial"], ["conic", "Conic"]]), numF("angle", "Angle", "135", { suffix: "°", min: 0, max: 360 }),
      color("c1", "Start colour", "#6366f1"), color("c2", "Middle colour", "#ec4899"), toggle("middle", "Use the middle colour", "true"), color("c3", "End colour", "#f59e0b"),
    ],
    compute: (v) => {
      const [a, b, c] = [col(v.c1), col(v.c2), col(v.c3)];
      if (!a || !c) return null;
      const stops = [{ color: hex(a) }, ...(v.middle === "true" && b ? [{ color: hex(b) }] : []), { color: hex(c) }];
      const css = gradientCss({ type: v.type as "linear", angle: num(v.angle) || 0, stops });
      return { preview: { style: { background: css, borderRadius: "16px", minHeight: "10rem", color: textOn(a) }, text: "" }, stats: [code("CSS", `background: ${css};`), code("With a solid fallback", `background: ${hex(a)};\nbackground: ${css};`)] };
    },
  },
  "color-design.color-mixer": {
    fields: [color("a", "First colour", "#ef4444"), color("b", "Second colour", "#3b82f6"), numF("t", "Amount of the second colour", "50", { suffix: "%", min: 0, max: 100 }), seg("space", "Mix like", [["srgb", "CSS color-mix (sRGB)"], ["linear", "Light (linear RGB)"]])],
    compute: (v) => {
      const [a, b, t] = [col(v.a), col(v.b), num(v.t)];
      if (!a || !b || !Number.isFinite(t)) return null;
      const space = v.space as "srgb" | "linear";
      const m = hex(mix(a, b, t / 100, space));
      const steps = [0, 20, 40, 60, 80, 100].map((p) => hex(mix(a, b, p / 100, space)));
      return {
        stats: [code("Mixed colour", m), code("CSS", `color-mix(in ${space === "linear" ? "srgb-linear" : "srgb"}, ${hex(a)} ${100 - t}%, ${hex(b)} ${t}%)`)],
        swatches: [{ label: `Mix ${m}`, color: m }, ...steps.map((h, i) => ({ label: `${i * 20}% ${h}`, color: h }))],
      };
    },
  },
  "color-design.color-blindness-simulator": {
    fields: [{ id: "colors", label: "Colours to test (one per line, any CSS format)", kind: "textarea", default: "#e11d48\n#16a34a\n#2563eb\n#f59e0b\n#7c3aed", rows: 6, width: "full" }],
    compute: (v) => {
      const cs = (v.colors ?? "").split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean).map((s) => ({ s, c: parseColor(s) })).filter((x) => x.c) as { s: string; c: Rgb }[];
      if (!cs.length) return null;
      const kinds: [Cvd, string][] = [["protanopia", "Protanopia (no red)"], ["deuteranopia", "Deuteranopia (no green)"], ["tritanopia", "Tritanopia (no blue)"], ["achromatopsia", "Achromatopsia (no colour)"]];
      const clashes: string[] = [];
      for (const [k, name] of kinds) {
        const sim = cs.map((x) => simulateCvd(x.c, k));
        for (let i = 0; i < sim.length; i++) for (let j = i + 1; j < sim.length; j++) {
          if (deltaE(sim[i], sim[j]) < 10 && deltaE(cs[i].c, cs[j].c) >= 10) clashes.push(`${hex(cs[i].c)} and ${hex(cs[j].c)} look alike with ${name.split(" ")[0].toLowerCase()}`);
        }
      }
      return {
        swatches: cs.flatMap((x, i) => [{ label: `${i + 1} normal`, color: hex(x.c) }, ...kinds.map(([k]) => ({ label: `${i + 1} ${k.slice(0, 5)}.`, color: hex(simulateCvd(x.c, k)) }))]),
        table: { caption: "How each colour appears", head: ["Colour", ...kinds.map(([, n]) => n)], rows: cs.map((x) => [hex(x.c), ...kinds.map(([k]) => hex(simulateCvd(x.c, k)))]) },
        stats: [{ label: "Pairs that become hard to tell apart", value: clashes.length, big: true, tone: clashes.length ? "warn" : "good" }],
        note: clashes.length ? `${clashes.slice(0, 8).join("; ")}. Add labels, patterns or a lightness difference so colour isn't the only signal.` : "All colours stay distinguishable for these types. About 1 in 12 men and 1 in 200 women have some colour vision deficiency.",
      };
    },
  },
  "color-design.kelvin-to-rgb": {
    fields: [numF("k", "Colour temperature", "5500", { suffix: "K", min: 1000, max: 40000, step: 100 })],
    compute: (v) => {
      const k = num(v.k);
      if (!(k >= 1000 && k <= 40000)) return null;
      const c = kelvinToRgb(k);
      const [h, s, l] = toHsl(c);
      const scene = k < 2000 ? "Candlelight" : k < 3000 ? "Warm white bulb" : k < 4000 ? "Soft white / halogen" : k < 5000 ? "Cool white" : k < 6500 ? "Daylight" : k < 8000 ? "Overcast sky" : "Blue sky / shade";
      return { swatches: [{ label: `${k} K`, color: hex(c) }], stats: [code("Hex", hex(c)), code("RGB", `rgb(${c.r}, ${c.g}, ${c.b})`), code("HSL", `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`), { label: "Looks like", value: scene }], note: "An approximation of a black-body light source, good for scenes, lighting mock-ups and white balance." };
    },
  },
  "color-design.box-shadow-generator": {
    fields: [numF("x", "Horizontal offset", "0", { suffix: "px" }), numF("y", "Vertical offset", "12", { suffix: "px" }), numF("blur", "Blur", "32", { suffix: "px", min: 0 }), numF("spread", "Spread", "-8", { suffix: "px" }), color("color", "Shadow colour", "#0f172a"), numF("op", "Opacity", "25", { suffix: "%", min: 0, max: 100 }), numF("layers", "Layers (smoother)", "1", { min: 1, max: 6 }), toggle("inset", "Inner shadow (inset)")],
    compute: (v) => {
      const c = col(v.color);
      if (!c) return null;
      const css = boxShadowCss({ x: num(v.x) || 0, y: num(v.y) || 0, blur: num(v.blur) || 0, spread: num(v.spread) || 0, color: c, opacity: (num(v.op) || 0) / 100, inset: v.inset === "true", layers: num(v.layers) || 1 });
      return { preview: { style: { boxShadow: css.replace(/\n\s*/g, " "), background: "#ffffff", color: "#0f172a", borderRadius: "16px" }, text: "Card" }, stats: [code("CSS", `box-shadow: ${css};`)] };
    },
  },
  "color-design.border-radius-generator": {
    fields: [numF("tl", "Top left", "24", { min: 0 }), numF("tr", "Top right", "24", { min: 0 }), numF("br", "Bottom right", "24", { min: 0 }), numF("bl", "Bottom left", "24", { min: 0 }), seg("unit", "Unit", [["px", "px"], ["%", "%"], ["rem", "rem"]]), toggle("blob", "Organic blob shape (8 values)")],
    compute: (v) => {
      const u = v.unit || "px";
      const [a, b, c, d] = [num(v.tl) || 0, num(v.tr) || 0, num(v.br) || 0, num(v.bl) || 0];
      const css = v.blob === "true" ? `${a}% ${100 - a}% ${c}% ${100 - c}% / ${b}% ${d}% ${100 - d}% ${100 - b}%` : a === b && b === c && c === d ? `${a}${u}` : `${a}${u} ${b}${u} ${c}${u} ${d}${u}`;
      return { preview: { style: { borderRadius: css, background: "linear-gradient(135deg, #6366f1, #ec4899)", color: "#fff", minHeight: "10rem" }, text: "" }, stats: [code("CSS", `border-radius: ${css};`)], note: v.blob === "true" ? "Blob mode uses the four numbers as percentages (0–100) for an organic shape." : undefined };
    },
  },
  "color-design.fluid-typography": {
    fields: [numF("min", "Smallest font size", "16", { suffix: "px", min: 1 }), numF("max", "Largest font size", "24", { suffix: "px", min: 1 }), numF("minw", "At screen width", "360", { suffix: "px", min: 100 }), numF("maxw", "Up to screen width", "1280", { suffix: "px", min: 200 }), numF("root", "Root font size", "16", { suffix: "px", min: 1 })],
    compute: (v) => {
      const [a, b, w1, w2, r] = [num(v.min), num(v.max), num(v.minw), num(v.maxw), num(v.root) || 16];
      if (![a, b, w1, w2].every((x) => x > 0) || w2 <= w1) return null;
      const f = fluidClamp(a, b, w1, w2, r);
      const at = (w: number) => Math.min(Math.max(a, b), Math.max(Math.min(a, b), a + ((b - a) * (w - w1)) / (w2 - w1)));
      return { stats: [code("CSS", `font-size: ${f.css};`)], table: { caption: "Size at common screen widths", head: ["Screen width", "Font size"], rows: [320, 375, 768, 1024, 1280, 1536, 1920].map((w) => [`${w}px`, `${at(w).toFixed(1)}px`]) }, note: "clamp() keeps text readable on phones and stops it growing on very wide screens. Uses rem so it respects the user's font-size setting." };
    },
  },
  "color-design.type-scale": {
    fields: [numF("base", "Body text size", "16", { suffix: "px", min: 8 }), select("ratio", "Scale", [["1.125", "Major second (1.125)"], ["1.2", "Minor third (1.2)"], ["1.25", "Major third (1.25)"], ["1.333", "Perfect fourth (1.333)"], ["1.414", "Augmented fourth (1.414)"], ["1.5", "Perfect fifth (1.5)"], ["1.618", "Golden ratio (1.618)"]], "1.25"), numF("up", "Steps up", "5", { min: 1, max: 10 }), numF("down", "Steps down", "2", { min: 0, max: 5 })],
    compute: (v) => {
      const [b, r, u, d] = [num(v.base), Number(v.ratio), num(v.up), num(v.down) || 0];
      if (!(b > 0) || !(r > 1) || !(u >= 1)) return null;
      const s = typeScale(b, r, Math.round(u), Math.round(d));
      const name = (i: number) => (i === 0 ? "base" : i > 0 ? (["lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "8xl", "9xl"][i - 1] ?? `up-${i}`) : (["sm", "xs", "2xs", "3xs", "4xs"][-i - 1] ?? `down-${-i}`));
      return {
        table: { caption: "Type scale", head: ["Step", "Name", "px", "rem"], rows: s.map((x) => [x.step, name(x.step), x.px.toFixed(2), (x.px / 16).toFixed(3)]) },
        stats: [code("CSS variables", s.map((x) => `--text-${name(x.step)}: ${Number((x.px / 16).toFixed(3))}rem;`).join("\n"))],
      };
    },
  },
  "color-design.glassmorphism-generator": {
    fields: [numF("blur", "Blur", "14", { suffix: "px", min: 0, max: 60 }), numF("alpha", "Transparency", "18", { suffix: "%", min: 0, max: 100 }), color("tint", "Glass colour", "#ffffff"), numF("border", "Border opacity", "30", { suffix: "%", min: 0, max: 100 }), numF("radius", "Corner radius", "20", { suffix: "px", min: 0 })],
    compute: (v) => {
      const t = col(v.tint);
      if (!t) return null;
      const [bl, al, bo, ra] = [num(v.blur) || 0, (num(v.alpha) || 0) / 100, (num(v.border) || 0) / 100, num(v.radius) || 0];
      const bg = `rgb(${t.r} ${t.g} ${t.b} / ${al})`, border = `1px solid rgb(${t.r} ${t.g} ${t.b} / ${bo})`;
      const css = `background: ${bg};\nbackdrop-filter: blur(${bl}px);\n-webkit-backdrop-filter: blur(${bl}px);\nborder: ${border};\nborder-radius: ${ra}px;`;
      return { preview: { style: { background: bg, backdropFilter: `blur(${bl}px)`, WebkitBackdropFilter: `blur(${bl}px)`, border, borderRadius: `${ra}px`, color: "#fff" }, text: "Frosted glass", backdrop: "colourful" }, stats: [code("CSS", css)], note: "Glass needs something colourful behind it. Check text contrast on the busiest part of the background." };
    },
  },
};
