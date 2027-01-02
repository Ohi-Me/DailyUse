/**
 * Colour and CSS design helpers: harmonies, tint/shade scales, mixing, colour-vision-deficiency simulation, colour
 * temperature, gradients, box shadows, fluid type (clamp) and modular type scales.
 */
import { parseColor, toHex, toHsl, type Rgb } from "./color";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const fromHsl = (h: number, s: number, l: number): Rgb => parseColor(`hsl(${((h % 360) + 360) % 360} ${clamp(s, 0, 100)}% ${clamp(l, 0, 100)}%)`)!;
export const hex = (c: Rgb) => toHex({ ...c, a: 1 });

// ---------- Harmonies ----------
export type Harmony = "complementary" | "analogous" | "triadic" | "split" | "tetradic" | "square" | "monochromatic";
export function harmony(base: Rgb, kind: Harmony): Rgb[] {
  const [h, s, l] = toHsl(base);
  const rot = (deg: number[]) => deg.map((d) => (d === 0 ? { ...base, a: 1 } : fromHsl(h + d, s, l)));
  switch (kind) {
    case "complementary": return rot([0, 180]);
    case "analogous": return rot([-30, 0, 30]);
    case "triadic": return rot([0, 120, 240]);
    case "split": return rot([0, 150, 210]);
    case "tetradic": return rot([0, 60, 180, 240]);
    case "square": return rot([0, 90, 180, 270]);
    default: return [-30, -15, 0, 15, 30].map((d) => (d === 0 ? { ...base, a: 1 } : fromHsl(h, s, clamp(l + d, 4, 96))));
  }
}

// ---------- Mixing and scales ----------
const lin = (c: number) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const unlin = (x: number) => clamp(Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255), 0, 255);

/** Mixes b into a by t (0–1); "linear" mixes light (no muddy middles), "srgb" matches CSS color-mix(in srgb). */
export function mix(a: Rgb, b: Rgb, t: number, space: "srgb" | "linear" = "srgb"): Rgb {
  const f = (x: number, y: number) => (space === "linear" ? unlin(lin(x) * (1 - t) + lin(y) * t) : Math.round(x * (1 - t) + y * t));
  return { r: f(a.r, b.r), g: f(a.g, b.g), b: f(a.b, b.b), a: 1 };
}

/** A 50–950 scale (Tailwind-style) with the base colour at 500. */
export function tintShadeScale(base: Rgb): { step: number; color: Rgb }[] {
  const white = { r: 255, g: 255, b: 255, a: 1 }, black = { r: 0, g: 0, b: 0, a: 1 };
  const tints: [number, number][] = [[50, 0.95], [100, 0.9], [200, 0.75], [300, 0.6], [400, 0.3]];
  const shades: [number, number][] = [[600, 0.15], [700, 0.3], [800, 0.45], [900, 0.6], [950, 0.75]];
  return [
    ...tints.map(([step, t]) => ({ step, color: mix(base, white, t) })),
    { step: 500, color: { ...base, a: 1 } },
    ...shades.map(([step, t]) => ({ step, color: mix(base, black, t) })),
  ];
}

// ---------- Colour vision deficiency (Machado, Oliveira & Fernandes 2009, severity 1.0) ----------
export type Cvd = "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";
const CVD: Record<Exclude<Cvd, "achromatopsia">, number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};
export function simulateCvd(c: Rgb, kind: Cvd): Rgb {
  const [r, g, b] = [lin(c.r), lin(c.g), lin(c.b)];
  if (kind === "achromatopsia") { const y = 0.2126 * r + 0.7152 * g + 0.0722 * b; return { r: unlin(y), g: unlin(y), b: unlin(y), a: 1 }; }
  const m = CVD[kind];
  return { r: unlin(m[0] * r + m[1] * g + m[2] * b), g: unlin(m[3] * r + m[4] * g + m[5] * b), b: unlin(m[6] * r + m[7] * g + m[8] * b), a: 1 };
}
/** Perceptual distance (CIE76 on Lab); under about 10 two colours are hard to tell apart side by side. */
export function deltaE(a: Rgb, b: Rgb): number {
  const lab = (c: Rgb) => {
    const [r, g, bl] = [lin(c.r), lin(c.g), lin(c.b)];
    const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * bl) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * bl), z = f((0.0193 * r + 0.1192 * g + 0.9505 * bl) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const [p, q] = [lab(a), lab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

// ---------- Colour temperature (Tanner Helland approximation, 1000–40000 K) ----------
export function kelvinToRgb(k: number): Rgb {
  const t = clamp(k, 1000, 40000) / 100;
  const r = t <= 66 ? 255 : 329.698727446 * (t - 60) ** -0.1332047592;
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * (t - 60) ** -0.0755148492;
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  return { r: Math.round(clamp(r, 0, 255)), g: Math.round(clamp(g, 0, 255)), b: Math.round(clamp(b, 0, 255)), a: 1 };
}

// ---------- CSS generators ----------
export function gradientCss(o: { type: "linear" | "radial" | "conic"; angle: number; stops: { color: string; pos?: number }[]; shape?: "circle" | "ellipse" }): string {
  const stops = o.stops.map((s) => (s.pos === undefined ? s.color : `${s.color} ${s.pos}%`)).join(", ");
  if (o.type === "radial") return `radial-gradient(${o.shape ?? "circle"} at center, ${stops})`;
  if (o.type === "conic") return `conic-gradient(from ${o.angle}deg at 50% 50%, ${stops})`;
  return `linear-gradient(${o.angle}deg, ${stops})`;
}

export function boxShadowCss(o: { x: number; y: number; blur: number; spread: number; color: Rgb; opacity: number; inset?: boolean; layers?: number }): string {
  const n = Math.max(1, Math.min(6, Math.round(o.layers ?? 1)));
  const rgba = (a: number) => `rgb(${o.color.r} ${o.color.g} ${o.color.b} / ${Number(Math.min(1, a).toFixed(3))})`;
  if (n === 1) return `${o.inset ? "inset " : ""}${o.x}px ${o.y}px ${o.blur}px ${o.spread}px ${rgba(o.opacity)}`;
  // Layered "smooth" shadow: each layer doubles the offset and blur and shares the opacity.
  return Array.from({ length: n }, (_, i) => {
    const f = 2 ** i / 2 ** (n - 1);
    const r = (v: number) => Number((v * f).toFixed(1));
    return `${o.inset ? "inset " : ""}${r(o.x)}px ${r(o.y)}px ${r(o.blur)}px ${r(o.spread)}px ${rgba((o.opacity / n) * 1.5)}`;
  }).join(",\n    ");
}

/** CSS clamp() that grows linearly from minSize at minVw to maxSize at maxVw (px in, rem out). */
export function fluidClamp(minSize: number, maxSize: number, minVw: number, maxVw: number, rootPx = 16) {
  const slope = (maxSize - minSize) / (maxVw - minVw);
  const intercept = minSize - slope * minVw;
  const rem = (px: number) => `${Number((px / rootPx).toFixed(4))}rem`;
  const lo = Math.min(minSize, maxSize), hi = Math.max(minSize, maxSize);
  return { css: `clamp(${rem(lo)}, ${rem(intercept)} + ${Number((slope * 100).toFixed(4))}vw, ${rem(hi)})`, slopeVw: slope * 100, interceptRem: intercept / rootPx };
}

export function typeScale(base: number, ratio: number, up: number, down: number) {
  const out: { step: number; px: number }[] = [];
  for (let i = up; i >= -down; i--) out.push({ step: i, px: base * ratio ** i });
  return out;
}
