/** Colour parsing, conversion and WCAG contrast. Channels are 0–255; alpha 0–1. */

export interface Rgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** Accepts #rgb, #rrggbb, #rrggbbaa, rgb()/rgba(), hsl()/hsla() and "r, g, b". */
export function parseColor(input: string): Rgb | null {
  const s = input.trim().toLowerCase();
  let m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(s);
  if (m) {
    let hex = m[1];
    if (hex.length <= 4) hex = [...hex].map((c) => c + c).join("");
    const n = (i: number) => parseInt(hex.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: hex.length === 8 ? n(6) / 255 : 1 };
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(s) ?? /^([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)$/.exec(s);
  if (m) {
    const [r, g, b] = [m[1], m[2], m[3]].map(Number);
    if ([r, g, b].some((v) => v > 255)) return null;
    return { r, g, b, a: alpha(m[4]) };
  }
  m = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(s);
  if (m) {
    const [r, g, b] = hslToRgb(Number(m[1]) % 360, clamp(Number(m[2]), 0, 100), clamp(Number(m[3]), 0, 100));
    return { r, g, b, a: alpha(m[4]) };
  }
  return null;
}

function alpha(s: string | undefined): number {
  if (!s) return 1;
  return clamp(s.endsWith("%") ? parseFloat(s) / 100 : parseFloat(s), 0, 1);
}

const hex2 = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0");

export function toHex({ r, g, b, a }: Rgb): string {
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${a < 1 ? hex2(a * 255) : ""}`;
}

export function toHsl({ r, g, b }: Rgb): [number, number, number] {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l * 100];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [(h * 60 + 360) % 360, s * 100, l * 100];
}

export function toHsv({ r, g, b }: Rgb): [number, number, number] {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const d = max - Math.min(R, G, B);
  const [h] = toHsl({ r, g, b, a: 1 });
  return [h, max ? (d / max) * 100 : 0, max * 100];
}

/** Naive CMYK (no ICC profile), as most web converters give. */
export function toCmyk({ r, g, b }: Rgb): [number, number, number, number] {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const k = 1 - Math.max(R, G, B);
  if (k === 1) return [0, 0, 0, 100];
  return [((1 - R - k) / (1 - k)) * 100, ((1 - G - k) / (1 - k)) * 100, ((1 - B - k) / (1 - k)) * 100, k * 100];
}

const lin = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

/** OKLCH (L 0–1, C, H degrees), via OKLab. */
export function toOklch({ r, g, b }: Rgb): [number, number, number] {
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.sqrt(A * A + Bb * Bb);
  const H = C < 1e-4 ? 0 : (Math.atan2(Bb, A) * 180) / Math.PI;
  return [L, C, (H + 360) % 360];
}

export function relativeLuminance({ r, g, b }: Rgb): number {
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2.x contrast ratio, 1–21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d;

export function formatRgb(c: Rgb): string {
  return c.a < 1 ? `rgba(${round(c.r)}, ${round(c.g)}, ${round(c.b)}, ${round(c.a, 2)})` : `rgb(${round(c.r)}, ${round(c.g)}, ${round(c.b)})`;
}

export function formatHsl(c: Rgb): string {
  const [h, s, l] = toHsl(c);
  return `hsl(${round(h)}, ${round(s)}%, ${round(l)}%)`;
}
