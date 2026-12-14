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
