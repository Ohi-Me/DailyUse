/**
 * School and college science: kinematics, optics, electricity, chemistry (molar mass, balancing, pH, gases).
 * Pure functions, SI units unless a name says otherwise. Constants: CODATA 2018 / IUPAC 2021 standard weights.
 */

export const G_EARTH = 9.80665;
export const G_CONST = 6.6743e-11;
export const K_COULOMB = 8.9875517923e9;
export const AVOGADRO = 6.02214076e23;
export const R_GAS = 8.314462618;

const fin = (...xs: number[]) => xs.every((x) => Number.isFinite(x));

// ---------------------------------------------------------------- kinematics

export interface Suvat { s: number; u: number; v: number; a: number; t: number }
type SuvatKey = keyof Suvat;

/** Smallest positive root of A t² + B t + C = 0. */
function firstPositiveRoot(A: number, B: number, C: number) {
  if (Math.abs(A) < 1e-12) return Math.abs(B) < 1e-12 ? NaN : -C / B;
  const D = B * B - 4 * A * C;
  if (D < 0) return NaN;
  const r = [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)].filter((x) => x > 1e-12).sort((p, q) => p - q);
  return r.length ? r[0] : NaN;
}

/** Solves the constant-acceleration (SUVAT) equations from any three of s, u, v, a, t. */
export function suvat(known: Partial<Suvat>): Suvat | null {
  const keys = (Object.keys(known) as SuvatKey[]).filter((x) => Number.isFinite(known[x]));
  if (keys.length !== 3) return null;
  const miss = (["s", "u", "v", "a", "t"] as SuvatKey[]).filter((x) => !keys.includes(x)).join("");
  let { s, u, v, a, t } = known as Suvat;
  switch (miss) {
    case "st": if (a === 0) return null; t = (v - u) / a; s = (v * v - u * u) / (2 * a); break;
    case "sa": a = (v - u) / t; s = ((u + v) / 2) * t; break;
    case "su": u = v - a * t; s = v * t - 0.5 * a * t * t; break;
    case "sv": v = u + a * t; s = u * t + 0.5 * a * t * t; break;
    case "at": if (u + v === 0) return null; t = (2 * s) / (u + v); a = (v * v - u * u) / (2 * s); break;
    case "ut": u = Math.sqrt(v * v - 2 * a * s); t = a === 0 ? s / v : (v - u) / a; break;
    case "vt": t = firstPositiveRoot(0.5 * a, u, -s); v = u + a * t; break;
    case "ua": u = (2 * s) / t - v; a = (v - u) / t; break;
    case "va": v = (2 * s) / t - u; a = (v - u) / t; break;
    case "uv": u = (s - 0.5 * a * t * t) / t; v = u + a * t; break;
    default: return null;
  }
  return fin(s, u, v, a, t) && t >= 0 ? { s, u, v, a, t } : null;
}

export function projectile(v0: number, angleDeg: number, h0 = 0, g = G_EARTH) {
  const th = (angleDeg * Math.PI) / 180;
  const vx = v0 * Math.cos(th);
  const vy = v0 * Math.sin(th);
  const tFlight = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
  return { vx, vy, tFlight, range: vx * tFlight, maxHeight: h0 + (vy * vy) / (2 * g), tPeak: Math.max(0, vy / g), impactSpeed: Math.hypot(vx, vy - g * tFlight) };
}

/** Solves a = b × c for whichever one is missing (exactly two must be finite). */
export function solveProduct(a: number, b: number, c: number): [number, number, number] | null {
  const known = [a, b, c].filter((x) => Number.isFinite(x)).length;
  if (known !== 2) return null;
  if (!Number.isFinite(a)) return [b * c, b, c];
  if (!Number.isFinite(b)) return c === 0 ? null : [a, a / c, c];
  return b === 0 ? null : [a, b, a / b];
}

export const pendulumPeriod = (lengthM: number, g = G_EARTH) => 2 * Math.PI * Math.sqrt(lengthM / g);
export const gravityForce = (m1: number, m2: number, r: number) => (G_CONST * m1 * m2) / (r * r);
export const coulombForce = (q1: number, q2: number, r: number) => (K_COULOMB * q1 * q2) / (r * r);

// ---------------------------------------------------------------- optics

/** Thin lens (1/f = 1/v − 1/u) or spherical mirror (1/f = 1/v + 1/u), Cartesian sign convention. */
export function imageDistance(kind: "lens" | "mirror", f: number, u: number) {
  const inv = kind === "lens" ? 1 / f + 1 / u : 1 / f - 1 / u;
  if (Math.abs(inv) < 1e-15) return { v: Infinity, m: Infinity };
  const v = 1 / inv;
  return { v, m: kind === "lens" ? v / u : -v / u };
}

export function snell(n1: number, n2: number, angle1Deg: number) {
  const s = (n1 / n2) * Math.sin((angle1Deg * Math.PI) / 180);
  const critical = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null;
  return { angle2: Math.abs(s) > 1 ? null : (Math.asin(s) * 180) / Math.PI, critical };
}

// ---------------------------------------------------------------- circuits

export function combine(values: number[]) {
  const series = values.reduce((a, b) => a + b, 0);
  const parallel = values.some((x) => x === 0) ? 0 : 1 / values.reduce((a, b) => a + 1 / b, 0);
  return { series, parallel };
}

// ---------------------------------------------------------------- nuclear

export function decay(n0: number, halfLife: number, t: number) {
  const lambda = Math.LN2 / halfLife;
  const remaining = n0 * Math.exp(-lambda * t);
  return { remaining, decayed: n0 - remaining, fraction: remaining / n0, lambda, meanLife: 1 / lambda, halfLives: t / halfLife };
}

// ---------------------------------------------------------------- chemistry

/** IUPAC 2021 abridged standard atomic weights (most stable isotope's mass number for elements without one). */
export const ATOMIC_MASS: Record<string, number> = {
  H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007, O: 15.999, F: 18.998, Ne: 20.18,
  Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, Ar: 39.95, K: 39.098, Ca: 40.078,
  Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38,
  Ga: 69.723, Ge: 72.63, As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798, Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224,
  Nb: 92.906, Mo: 95.95, Tc: 97, Ru: 101.07, Rh: 102.91, Pd: 106.42, Ag: 107.87, Cd: 112.41, In: 114.82, Sn: 118.71,
  Sb: 121.76, Te: 127.6, I: 126.9, Xe: 131.29, Cs: 132.91, Ba: 137.33, La: 138.91, Ce: 140.12, Pr: 140.91, Nd: 144.24,
  Pm: 145, Sm: 150.36, Eu: 151.96, Gd: 157.25, Tb: 158.93, Dy: 162.5, Ho: 164.93, Er: 167.26, Tm: 168.93, Yb: 173.05,
  Lu: 174.97, Hf: 178.49, Ta: 180.95, W: 183.84, Re: 186.21, Os: 190.23, Ir: 192.22, Pt: 195.08, Au: 196.97, Hg: 200.59,
  Tl: 204.38, Pb: 207.2, Bi: 208.98, Po: 209, At: 210, Rn: 222, Fr: 223, Ra: 226, Ac: 227, Th: 232.04, Pa: 231.04,
  U: 238.03, Np: 237, Pu: 244, Am: 243, Cm: 247, Bk: 247, Cf: 251, Es: 252, Fm: 257, Md: 258, No: 259, Lr: 262,
  Rf: 267, Db: 270, Sg: 269, Bh: 270, Hs: 270, Mt: 278, Ds: 281, Rg: 281, Cn: 285, Nh: 286, Fl: 289, Mc: 290, Lv: 293,
  Ts: 294, Og: 294,
};

/** Parses "Ca(OH)2", "CuSO4·5H2O", "K4[Fe(CN)6]" or an ion like "SO4^2-" / "NH4+" into element counts and charge. */
export function parseFormula(input: string): { counts: Record<string, number>; charge: number } | null {
  let src = input.replace(/\s+/g, "");
  let charge = 0;
  const ch = src.match(/\^(\d*)([+-])$|([+-])$/);
  if (ch) {
    const sign = (ch[2] ?? ch[3]) === "+" ? 1 : -1;
    charge = (ch[1] ? Number(ch[1]) : 1) * sign;
    src = src.slice(0, -ch[0].length);
  }
  const total: Record<string, number> = {};
  for (const part of src.split(/[·.*]/)) {
    const lead = part.match(/^\d+/);
    const mult = lead ? Number(lead[0]) : 1;
    const body = lead ? part.slice(lead[0].length) : part;
    if (!body) return null;
    let i = 0;
    const readNum = () => {
      const m = body.slice(i).match(/^\d+/);
      if (!m) return 1;
      i += m[0].length;
      return Number(m[0]);
    };
    const group = (close?: string): Record<string, number> | null => {
      const acc: Record<string, number> = {};
      while (i < body.length) {
        const c = body[i];
        if (c === "(" || c === "[") {
          i++;
          const inner = group(c === "(" ? ")" : "]");
          if (!inner) return null;
          const k = readNum();
          for (const [el, n] of Object.entries(inner)) acc[el] = (acc[el] ?? 0) + n * k;
        } else if (c === ")" || c === "]") {
          if (c !== close) return null;
          i++;
          return acc;
        } else {
          const m = body.slice(i).match(/^[A-Z][a-z]?/);
          if (!m || !(m[0] in ATOMIC_MASS)) return null;
          i += m[0].length;
          acc[m[0]] = (acc[m[0]] ?? 0) + readNum();
        }
      }
      return close ? null : acc;
    };
    const g = group();
    if (!g || !Object.keys(g).length) return null;
    for (const [el, n] of Object.entries(g)) total[el] = (total[el] ?? 0) + n * mult;
  }
  return { counts: total, charge };
}

export function molarMass(formula: string) {
  const p = parseFormula(formula);
  if (!p) return null;
  const rows = Object.entries(p.counts).map(([el, n]) => ({ el, n, mass: n * ATOMIC_MASS[el] }));
  const total = rows.reduce((a, r) => a + r.mass, 0);
  return { total, charge: p.charge, rows: rows.map((r) => ({ ...r, percent: (r.mass / total) * 100 })) };
}

// --- equation balancer (exact rational null space)

const ZERO = BigInt(0);
const ONE = BigInt(1);
function gcd(a: bigint, b: bigint): bigint {
  a = a < ZERO ? -a : a;
  b = b < ZERO ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}
class Frac {
  n: bigint;
  d: bigint;
  constructor(n: bigint, d: bigint = ONE) {
    if (d < ZERO) { n = -n; d = -d; }
    const g = gcd(n, d) || ONE;
    this.n = n / g;
    this.d = d / g;
  }
  sub(o: Frac) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o: Frac) { return new Frac(this.n * o.n, this.d * o.d); }
  div(o: Frac) { return new Frac(this.n * o.d, this.d * o.n); }
  get zero() { return this.n === ZERO; }
}

export type Balanced = { left: string[]; right: string[]; coef: number[]; text: string };

/** Balances "H2 + O2 -> H2O" (ions allowed: "MnO4^- + ..."). Returns smallest whole-number coefficients. */
export function balanceEquation(eq: string): Balanced | { error: string } {
  const sides = eq.split(/\s*(?:->|→|=>|=)\s*/);
  if (sides.length !== 2) return { error: "Write it as reactants -> products, e.g. H2 + O2 -> H2O" };
  const split = (s: string) => s.split(/\s+\+\s+|\s*\+\s*(?=\d*[A-Z(\[])/).map((x) => x.trim()).filter(Boolean).map((x) => x.replace(/^\d+(?=[A-Z(\[])/, ""));
  const left = split(sides[0]);
  const right = split(sides[1]);
  if (!left.length || !right.length) return { error: "Both sides need at least one compound" };
  const all = [...left, ...right];
  const parsed = all.map(parseFormula);
  const bad = parsed.findIndex((p) => !p);
  if (bad >= 0) return { error: `Couldn't read "${all[bad]}"` };
  const sign = (j: number) => (j < left.length ? 1 : -1);
  const els = [...new Set(parsed.flatMap((p) => Object.keys(p!.counts)))];
  const m = els.map((el) => all.map((_, j) => new Frac(BigInt((parsed[j]!.counts[el] ?? 0) * sign(j)))));
  if (parsed.some((p) => p!.charge)) m.push(all.map((_, j) => new Frac(BigInt(parsed[j]!.charge * sign(j)))));
  const cols = all.length;
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < cols && r < m.length; c++) {
    const p = m.findIndex((row, k) => k >= r && !row[c].zero);
    if (p < 0) continue;
    [m[r], m[p]] = [m[p], m[r]];
    const pv = m[r][c];
    m[r] = m[r].map((x) => x.div(pv));
    for (let k = 0; k < m.length; k++) {
      if (k === r || m[k][c].zero) continue;
      const f = m[k][c];
      m[k] = m[k].map((x, j) => x.sub(f.mul(m[r][j])));
    }
    pivots.push(c);
    r++;
  }
  const free = [...Array(cols).keys()].filter((c) => !pivots.includes(c));
  if (free.length !== 1) {
    return { error: free.length ? "This equation balances in more than one way; split it into simpler reactions" : "This equation can't be balanced; check the formulas" };
  }
  const sol: Frac[] = Array.from({ length: cols }, () => new Frac(ZERO));
  sol[free[0]] = new Frac(ONE);
  pivots.forEach((c, k) => (sol[c] = new Frac(ZERO).sub(m[k][free[0]])));
  const l = sol.reduce((acc, f) => (acc * f.d) / gcd(acc, f.d), ONE);
  let ints = sol.map((f) => (f.n * l) / f.d);
  if (ints.some((x) => x < ZERO)) ints = ints.map((x) => -x);
  if (ints.some((x) => x <= ZERO)) return { error: "This equation can't be balanced with positive coefficients; check the formulas" };
  const g = ints.reduce((a, b) => gcd(a, b));
  const coef = ints.map((x) => Number(x / g));
  const term = (c: number, s: string) => (c === 1 ? s : `${c}${s}`);
  const text = `${left.map((s, i) => term(coef[i], s)).join(" + ")} → ${right.map((s, i) => term(coef[left.length + i], s)).join(" + ")}`;
  return { left, right, coef, text };
}

/** pH from any one of pH, pOH, [H⁺] or [OH⁻] (mol/L) at 25 °C (pKw = 14). */
export function acidity(kind: "ph" | "poh" | "h" | "oh", value: number) {
  const ph = kind === "ph" ? value : kind === "poh" ? 14 - value : kind === "h" ? -Math.log10(value) : 14 + Math.log10(value);
  return { ph, poh: 14 - ph, h: 10 ** -ph, oh: 10 ** -(14 - ph), nature: ph < 6.995 ? "Acidic" : ph > 7.005 ? "Basic (alkaline)" : "Neutral" };
}

/** PV = nRT: solve for the missing one (P in Pa, V in m³, n in mol, T in K). */
export function idealGas(k: { p: number; v: number; n: number; t: number }) {
  const { p, v, n, t } = k;
  const known = [p, v, n, t].filter((x) => Number.isFinite(x)).length;
  if (known !== 3) return null;
  if (!Number.isFinite(p)) return { p: (n * R_GAS * t) / v, v, n, t };
  if (!Number.isFinite(v)) return { p, v: (n * R_GAS * t) / p, n, t };
  if (!Number.isFinite(n)) return { p, v, n: (p * v) / (R_GAS * t), t };
  return { p, v, n, t: (p * v) / (n * R_GAS) };
}

/** P1V1/T1 = P2V2/T2 (temperatures in kelvin): fills in the one missing value. */
export function combinedGas(vals: number[]): number[] | null {
  const missing = vals.map((x, i) => (Number.isFinite(x) ? -1 : i)).filter((i) => i >= 0);
  if (missing.length !== 1 || vals.length !== 6) return null;
  const [p1, v1, t1, p2, v2, t2] = vals;
  const out = [...vals];
  switch (missing[0]) {
    case 0: out[0] = (p2 * v2 * t1) / (t2 * v1); break;
    case 1: out[1] = (p2 * v2 * t1) / (t2 * p1); break;
    case 2: out[2] = (p1 * v1 * t2) / (p2 * v2); break;
    case 3: out[3] = (p1 * v1 * t2) / (t1 * v2); break;
    case 4: out[4] = (p1 * v1 * t2) / (t1 * p2); break;
    default: out[5] = (p2 * v2 * t1) / (p1 * v1);
  }
  return out.every((x) => Number.isFinite(x) && x > 0) ? out : null;
}

/** Specific heat capacities in J/(kg·K) near room temperature. */
export const SPECIFIC_HEAT: [string, string, number][] = [
  ["water", "Water", 4186], ["ice", "Ice", 2108], ["steam", "Steam", 2010], ["aluminium", "Aluminium", 897], ["copper", "Copper", 385],
  ["iron", "Iron", 449], ["steel", "Steel", 490], ["lead", "Lead", 129], ["gold", "Gold", 129], ["silver", "Silver", 235],
  ["glass", "Glass", 840], ["concrete", "Concrete", 880], ["wood", "Wood", 1700], ["air", "Air (constant pressure)", 1005],
  ["oil", "Olive oil", 1970], ["ethanol", "Ethanol", 2440],
];

/** Refractive indices (sodium D line, ~589 nm). */
export const REFRACTIVE: [string, string, number][] = [
  ["custom", "Enter my own", NaN], ["air", "Air", 1.0003], ["vacuum", "Vacuum", 1], ["water", "Water", 1.333], ["glass", "Crown glass", 1.52],
  ["flint", "Flint glass", 1.62], ["diamond", "Diamond", 2.417], ["ice", "Ice", 1.31], ["acrylic", "Acrylic", 1.49], ["ethanol", "Ethanol", 1.361],
];
