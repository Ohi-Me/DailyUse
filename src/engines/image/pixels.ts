/**
 * In-place operations on RGBA pixel arrays (ImageData.data layout). Pure, so they are unit tested and shared by the
 * PDF render tools and the image tools.
 */
type Px = Uint8ClampedArray;

/** Rec. 601 luma, the weighting most viewers expect from "black and white". */
export const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

export function grayscale(d: Px): Px {
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = luma(d[i], d[i + 1], d[i + 2]);
  return d;
}

/** Pure black and white: pixels at or above the threshold (0–255) become white, the rest black. */
export function threshold(d: Px, t = 160): Px {
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = luma(d[i], d[i + 1], d[i + 2]) >= t ? 255 : 0;
  return d;
}

export function invert(d: Px): Px {
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 255 - d[i];
    d[i + 1] = 255 - d[i + 1];
    d[i + 2] = 255 - d[i + 2];
  }
  return d;
}

/**
 * Dark mode for documents: inverts lightness but keeps hue, so white paper turns dark grey and black text light,
 * while coloured highlights stay recognisable.
 */
export function darkMode(d: Px, paper = 24): Px {
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const y = luma(r, g, b);
    const shift = paper + ((255 - y) / 255) * (235 - paper) - y;
    d[i] = r + shift;
    d[i + 1] = g + shift;
    d[i + 2] = b + shift;
  }
  return d;
}

/** Brightness (−100…100) and contrast (−100…100), applied around mid grey. */
export function brightnessContrast(d: Px, brightness: number, contrast: number): Px {
  const c = Math.max(-99.9, Math.min(100, contrast)) * 2.55;
  const f = (259 * (c + 255)) / (255 * (259 - c));
  const b = brightness * 2.55;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = f * (d[i] - 128) + 128 + b;
    d[i + 1] = f * (d[i + 1] - 128) + 128 + b;
    d[i + 2] = f * (d[i + 2] - 128) + 128 + b;
  }
  return d;
}

/** Small deterministic PRNG (mulberry32) so effects are repeatable in tests. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Adds grey film-grain noise of the given strength (0–100). */
export function noise(d: Px, amount: number, seed = 1): Px {
  const rand = rng(seed);
  const s = Math.max(0, amount) * 1.2;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * s;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  return d;
}

/** Share of pixels (0–1) darker than the cut-off: a page whose ink share is near zero is blank. */
export function inkRatio(d: Px, cutoff = 230): number {
  let ink = 0;
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && luma(d[i], d[i + 1], d[i + 2]) < cutoff) ink++;
  return n ? ink / n : 0;
}

/* Batch N4 (2026-12-22): creative filters. All work in place on RGBA data. */
const hexRgb = (h: string): [number, number, number] => {
  const m = h.replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [0, 0, 0];
};

/** Maps brightness onto a gradient between two colours (shadows → highlights). */
export function duotone(d: Px, dark: string, light: string): Px {
  const a = hexRgb(dark), b = hexRgb(light);
  for (let i = 0; i < d.length; i += 4) {
    const t = luma(d[i], d[i + 1], d[i + 2]) / 255;
    d[i] = a[0] + (b[0] - a[0]) * t; d[i + 1] = a[1] + (b[1] - a[1]) * t; d[i + 2] = a[2] + (b[2] - a[2]) * t;
  }
  return d;
}

/** Reduces each channel to `levels` steps (2–32), for a poster / pop-art look. */
export function posterize(d: Px, levels: number): Px {
  const n = Math.max(2, Math.min(32, Math.round(levels))) - 1;
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = Math.round((Math.round((d[i + c] / 255) * n) / n) * 255);
  return d;
}

/** Emboss: grey relief from the difference with the up-left neighbour. */
export function emboss(d: Px, w: number, h: number, strength = 1): Px {
  const g = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) g[p] = luma(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, q = Math.max(0, y - 1) * w + Math.max(0, x - 1);
    const v = 128 + (g[p] - g[q]) * 2 * strength;
    d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = v;
  }
  return d;
}

/** Pencil sketch: colour-dodge the greyscale with its blurred negative (`blurred` = blurred copy of the grey image). */
export function sketchBlend(grey: Px, blurredNegative: Px, darkness = 1): Px {
  for (let i = 0; i < grey.length; i += 4) {
    const base = grey[i], top = blurredNegative[i];
    let v = top >= 255 ? 255 : Math.min(255, (base * 255) / (255 - top));
    v = 255 - (255 - v) * darkness;
    grey[i] = grey[i + 1] = grey[i + 2] = v;
  }
  return grey;
}

/** Darkens the edges; amount 0–100, size 0–100 (how far the dark edge reaches in). */
export function vignette(d: Px, w: number, h: number, amount: number, size = 50, color = "#000000"): Px {
  const [r, g, b] = hexRgb(color), cx = w / 2, cy = h / 2, maxD = Math.hypot(cx, cy);
  const start = 1 - Math.max(5, Math.min(100, size)) / 100, a = Math.max(0, Math.min(100, amount)) / 100;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = Math.hypot(x - cx, y - cy) / maxD;
    if (t <= start) continue;
    const k = a * ((t - start) / (1 - start)) ** 2, i = (y * w + x) * 4;
    d[i] += (r - d[i]) * k; d[i + 1] += (g - d[i + 1]) * k; d[i + 2] += (b - d[i + 2]) * k;
  }
  return d;
}

/** Makes pixels close to `key` transparent; tolerance and softness are 0–100 (distance in RGB space). Returns pixels removed. */
export function chromaKey(d: Px, key: string, tolerance: number, softness = 10): number {
  const k = hexRgb(key), tol = (Math.max(0, tolerance) / 100) * 441.7, soft = (Math.max(0, softness) / 100) * 441.7;
  let removed = 0;
  for (let i = 0; i < d.length; i += 4) {
    const dist = Math.hypot(d[i] - k[0], d[i + 1] - k[1], d[i + 2] - k[2]);
    if (dist <= tol) { d[i + 3] = 0; removed++; }
    else if (soft > 0 && dist < tol + soft) d[i + 3] = Math.min(d[i + 3], Math.round((255 * (dist - tol)) / soft));
  }
  return removed;
}

/** The most common colour along the image border (a good guess for a plain background), as #rrggbb. */
export function borderColor(d: Px, w: number, h: number): string {
  const counts = new Map<number, number>();
  const add = (x: number, y: number) => { const i = (y * w + x) * 4; const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4); counts.set(key, (counts.get(key) ?? 0) + 1); };
  for (let x = 0; x < w; x++) { add(x, 0); add(x, h - 1); }
  for (let y = 0; y < h; y++) { add(0, y); add(w - 1, y); }
  let best = 0, n = -1;
  for (const [k, c] of counts) if (c > n) { n = c; best = k; }
  const ch = (v: number) => ((v << 4) | 8).toString(16).padStart(2, "0");
  return `#${ch((best >> 8) & 15)}${ch((best >> 4) & 15)}${ch(best & 15)}`;
}

export const ASCII_RAMPS: Record<string, string> = {
  standard: "@%#*+=-:. ",
  detailed: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
  blocks: "█▓▒░ ",
  simple: "#+-. ",
};

/** Turns pixels into ASCII art `cols` characters wide (characters are about twice as tall as wide). */
export function asciiArt(d: Px, w: number, h: number, cols: number, ramp: string, invert = false): string {
  const c = Math.max(10, Math.min(400, Math.round(cols))), cellW = w / c, cellH = cellW * 2, rows = Math.max(1, Math.round(h / cellH));
  const out: string[] = [];
  for (let r = 0; r < rows; r++) {
    let line = "";
    for (let col = 0; col < c; col++) {
      let sum = 0, n = 0;
      const x0 = Math.floor(col * cellW), x1 = Math.max(x0 + 1, Math.floor((col + 1) * cellW)), y0 = Math.floor(r * cellH), y1 = Math.min(h, Math.max(y0 + 1, Math.floor((r + 1) * cellH)));
      for (let y = y0; y < y1; y += 1) for (let x = x0; x < Math.min(w, x1); x += 1) {
        const i = (y * w + x) * 4, a = d[i + 3] / 255;
        sum += luma(d[i], d[i + 1], d[i + 2]) * a + 255 * (1 - a); n++;
      }
      const t = n ? sum / n / 255 : 1, v = invert ? 1 - t : t;
      line += ramp[Math.min(ramp.length - 1, Math.floor(v * ramp.length))];
    }
    out.push(line.replace(/\s+$/, ""));
  }
  return out.join("\n");
}
