/** School and everyday maths: number theory, algebra, geometry and statistics. Pure functions. */

// ------------------------------------------------------------------ number theory

export function gcd(a: bigint, b: bigint): bigint {
  a = a < BigInt(0) ? -a : a;
  b = b < BigInt(0) ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

export function lcm(a: bigint, b: bigint): bigint {
  if (a === BigInt(0) || b === BigInt(0)) return BigInt(0);
  const v = (a / gcd(a, b)) * b;
  return v < BigInt(0) ? -v : v;
}

/** Parses whole numbers separated by commas, spaces or new lines. */
export function parseIntList(text: string): { values: bigint[]; bad: string[] } {
  const values: bigint[] = [];
  const bad: string[] = [];
  for (const tok of text.split(/[\s,;]+/).filter(Boolean)) {
    if (/^[+-]?\d+$/.test(tok)) values.push(BigInt(tok));
    else bad.push(tok);
  }
  return { values, bad };
}

export function gcdLcm(values: bigint[]) {
  return { gcd: values.reduce((a, b) => gcd(a, b)), lcm: values.reduce((a, b) => lcm(a, b)) };
}

/** Largest number the factoriser accepts (trial division stays well under a second). */
export const FACTOR_LIMIT = 1e15;

/** Prime factorisation by trial division with a 6k ± 1 wheel. n must be a whole number ≥ 2. */
export function primeFactors(n: number): [prime: number, power: number][] {
  const out: [number, number][] = [];
  const take = (p: number) => {
    let k = 0;
    while (n % p === 0) {
      n /= p;
      k++;
    }
    if (k) out.push([p, k]);
  };
  take(2);
  take(3);
  for (let p = 5; p * p <= n; p += 6) {
    take(p);
    take(p + 2);
  }
  if (n > 1) out.push([n, 1]);
  return out;
}

/** Trial division that stops at the first divisor. */
export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let p = 5; p * p <= n; p += 6) if (n % p === 0 || n % (p + 2) === 0) return false;
  return true;
}

export function divisorCount(factors: [number, number][]): number {
  return factors.reduce((acc, [, k]) => acc * (k + 1), 1);
}

/** Nearest primes below and above n (searching up to 10,000 away). */
export function neighbourPrimes(n: number): { below: number | null; above: number | null } {
  let below: number | null = null;
  let above: number | null = null;
  for (let k = n - 1; k >= 2 && k > n - 10_000; k--) if (isPrime(k)) { below = k; break; }
  for (let k = n + 1; k < n + 10_000; k++) if (isPrime(k)) { above = k; break; }
  return { below, above };
}

// ------------------------------------------------------------------ fractions

export interface Fraction {
  n: bigint;
  d: bigint;
}

export function simplify(f: Fraction): Fraction {
  if (f.d === BigInt(0)) throw new RangeError("Division by zero");
  const g = gcd(f.n, f.d) || BigInt(1);
  const sign = f.d < BigInt(0) ? -BigInt(1) : BigInt(1);
  return { n: (sign * f.n) / g, d: (sign * f.d) / g };
}

/** Accepts "3/4", "1 1/2", "-2", "0.75" and "-1 3/8". */
export function parseFraction(text: string): Fraction | null {
  const s = text.trim();
  let m = /^([+-]?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (m) {
    const d = BigInt(m[4]);
    if (d === BigInt(0)) return null;
    const v = BigInt(m[2]) * d + BigInt(m[3]);
    return simplify({ n: m[1] === "-" ? -v : v, d });
  }
  m = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(s);
  if (m) {
    const d = BigInt(m[2]);
    return d === BigInt(0) ? null : simplify({ n: BigInt(m[1]), d });
  }
  m = /^([+-]?)(\d*)(?:\.(\d+))?$/.exec(s);
  if (m && (m[2] || m[3])) {
    const frac = m[3] ?? "";
    const d = BigInt(10) ** BigInt(frac.length);
    const v = BigInt(m[2] || "0") * d + BigInt(frac || "0");
    return simplify({ n: m[1] === "-" ? -v : v, d });
  }
  return null;
}

export function fractionOp(a: Fraction, b: Fraction, op: "+" | "-" | "*" | "/"): Fraction {
  switch (op) {
    case "+": return simplify({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });
    case "-": return simplify({ n: a.n * b.d - b.n * a.d, d: a.d * b.d });
    case "*": return simplify({ n: a.n * b.n, d: a.d * b.d });
    case "/":
      if (b.n === BigInt(0)) throw new RangeError("Division by zero");
      return simplify({ n: a.n * b.d, d: a.d * b.n });
  }
}

export function formatFraction(f: Fraction): string {
  return f.d === BigInt(1) ? `${f.n}` : `${f.n}/${f.d}`;
}

export function mixedNumber(f: Fraction): string {
  const neg = f.n < BigInt(0);
  const n = neg ? -f.n : f.n;
  const whole = n / f.d;
  const rest = n % f.d;
  if (!rest) return `${neg ? "-" : ""}${whole}`;
  if (!whole) return `${neg ? "-" : ""}${rest}/${f.d}`;
  return `${neg ? "-" : ""}${whole} ${rest}/${f.d}`;
}

export const fractionValue = (f: Fraction) => Number(f.n) / Number(f.d);

// ------------------------------------------------------------------ algebra

export type QuadraticRoots =
  | { kind: "two"; x1: number; x2: number; disc: number }
  | { kind: "one"; x: number; disc: number }
  | { kind: "complex"; re: number; im: number; disc: number }
  | { kind: "linear"; x: number }
  | { kind: "none" | "all" };

/** Roots of ax² + bx + c = 0, using the numerically stable form for the real case. */
export function quadratic(a: number, b: number, c: number): QuadraticRoots {
  if (a === 0) {
    if (b === 0) return { kind: c === 0 ? "all" : "none" };
    return { kind: "linear", x: -c / b };
  }
  const disc = b * b - 4 * a * c;
  if (disc > 0) {
    const q = -0.5 * (b + Math.sign(b || 1) * Math.sqrt(disc));
    const r1 = q / a;
    const r2 = c / q;
    return { kind: "two", x1: Math.max(r1, r2), x2: Math.min(r1, r2), disc };
  }
  if (disc === 0) return { kind: "one", x: -b / (2 * a), disc };
  return { kind: "complex", re: -b / (2 * a), im: Math.sqrt(-disc) / (2 * Math.abs(a)), disc };
}

function factorial(n: bigint): bigint {
  let r = BigInt(1);
  for (let k = BigInt(2); k <= n; k++) r *= k;
  return r;
}

function nCr(n: bigint, r: bigint): bigint {
  if (r < BigInt(0) || r > n) return BigInt(0);
  if (r > n - r) r = n - r;
  let v = BigInt(1);
  for (let k = BigInt(1); k <= r; k++) v = (v * (n - r + k)) / k;
  return v;
}

/** Exact counts. With repetition: n^r arrangements and C(n + r − 1, r) selections. */
export function permComb(n: number, r: number, repetition = false) {
  const N = BigInt(n);
  const R = BigInt(r);
  if (repetition) return { permutations: N ** R, combinations: nCr(BigInt(n + r - 1), R) };
  if (r > n) return { permutations: BigInt(0), combinations: BigInt(0) };
  return { permutations: factorial(N) / factorial(N - R), combinations: nCr(N, R) };
}

/** a : b = c : x → x. */
export const solveProportion = (a: number, b: number, c: number) => (b * c) / a;

/** Smallest whole-number ratio for decimal inputs (up to 6 decimal places). */
export function simplifyRatio(values: number[]): number[] {
  const places = Math.min(6, Math.max(...values.map((v) => (String(v).split(".")[1] ?? "").length)));
  const ints = values.map((v) => BigInt(Math.round(v * 10 ** places)));
  const g = ints.reduce((a, b) => gcd(a, b));
  return ints.map((v) => Number(g ? v / g : v));
}

export function weightedAverage(pairs: [value: number, weight: number][]) {
  const totalWeight = pairs.reduce((s, [, w]) => s + w, 0);
  const sum = pairs.reduce((s, [v, w]) => s + v * w, 0);
  return { average: sum / totalWeight, totalWeight, sum };
}

/** Parses lines of "value, weight" (or "value weight"). */
export function parsePairs(text: string): { pairs: [number, number][]; bad: string[] } {
  const pairs: [number, number][] = [];
  const bad: string[] = [];
  for (const line of text.split(/\n/).map((l) => l.trim()).filter(Boolean)) {
    const nums = line.replace(/%/g, "").split(/[\s,;:|]+/).filter(Boolean).map(Number);
    if (nums.length >= 2 && nums.slice(-2).every(Number.isFinite)) pairs.push([nums[nums.length - 2], nums[nums.length - 1]]);
    else bad.push(line);
  }
  return { pairs, bad };
}

// ------------------------------------------------------------------ geometry

const DEG = Math.PI / 180;

export interface Triangle {
  a: number;
  b: number;
  c: number;
  /** Angles in degrees, opposite sides a, b, c. */
  A: number;
  B: number;
  C: number;
  area: number;
  perimeter: number;
  kind: string;
}

function describeTriangle(a: number, b: number, c: number, A: number, B: number, C: number): Triangle {
  const s = (a + b + c) / 2;
  const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
  const eq = (x: number, y: number) => Math.abs(x - y) < 1e-9 * Math.max(x, y);
  const bySide = eq(a, b) && eq(b, c) ? "Equilateral" : eq(a, b) || eq(b, c) || eq(a, c) ? "Isosceles" : "Scalene";
  const big = Math.max(A, B, C);
  const byAngle = Math.abs(big - 90) < 1e-7 ? "right" : big > 90 ? "obtuse" : "acute";
  return { a, b, c, A, B, C, area, perimeter: 2 * s, kind: `${bySide}, ${byAngle}` };
}

/** Three sides (SSS). Returns null if they cannot form a triangle. */
export function triangleSSS(a: number, b: number, c: number): Triangle | null {
  if (!(a > 0 && b > 0 && c > 0) || a + b <= c || a + c <= b || b + c <= a) return null;
  const ang = (x: number, y: number, z: number) => Math.acos(Math.min(1, Math.max(-1, (y * y + z * z - x * x) / (2 * y * z)))) / DEG;
  const A = ang(a, b, c);
  const B = ang(b, a, c);
  return describeTriangle(a, b, c, A, B, 180 - A - B);
}

/** Two sides and the angle between them (SAS): sides b, c and angle A. */
export function triangleSAS(b: number, c: number, A: number): Triangle | null {
  if (!(b > 0 && c > 0 && A > 0 && A < 180)) return null;
  return triangleSSS(Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(A * DEG)), b, c);
}

/** Two angles and the side between them (ASA): angles B, C and side a. */
export function triangleASA(B: number, C: number, a: number): Triangle | null {
  const A = 180 - B - C;
  if (!(a > 0 && B > 0 && C > 0 && A > 0)) return null;
  const k = a / Math.sin(A * DEG);
  return triangleSSS(a, k * Math.sin(B * DEG), k * Math.sin(C * DEG));
}

export function circleFrom(known: "radius" | "diameter" | "circumference" | "area", value: number) {
  const r =
    known === "radius" ? value : known === "diameter" ? value / 2 : known === "circumference" ? value / (2 * Math.PI) : Math.sqrt(value / Math.PI);
  return { radius: r, diameter: 2 * r, circumference: 2 * Math.PI * r, area: Math.PI * r * r };
}

type AreaShape = { label: string; dims: string[]; area: (d: number[]) => number; perimeter?: (d: number[]) => number };
export const AREA_SHAPES: Record<string, AreaShape> = {
  square: { label: "Square", dims: ["Side"], area: ([s]) => s * s, perimeter: ([s]) => 4 * s },
  rectangle: { label: "Rectangle", dims: ["Length", "Width"], area: ([l, w]) => l * w, perimeter: ([l, w]) => 2 * (l + w) },
  triangle: { label: "Triangle (base and height)", dims: ["Base", "Height"], area: ([b, h]) => (b * h) / 2 },
  circle: { label: "Circle", dims: ["Radius"], area: ([r]) => Math.PI * r * r, perimeter: ([r]) => 2 * Math.PI * r },
  parallelogram: { label: "Parallelogram", dims: ["Base", "Height"], area: ([b, h]) => b * h },
  trapezoid: { label: "Trapezium", dims: ["Parallel side a", "Parallel side b", "Height"], area: ([a, b, h]) => ((a + b) * h) / 2 },
  rhombus: { label: "Rhombus (diagonals)", dims: ["Diagonal 1", "Diagonal 2"], area: ([p, q]) => (p * q) / 2, perimeter: ([p, q]) => 2 * Math.hypot(p, q) },
  ellipse: { label: "Ellipse", dims: ["Semi-major axis", "Semi-minor axis"], area: ([a, b]) => Math.PI * a * b },
  sector: { label: "Circle sector", dims: ["Radius", "Angle (degrees)"], area: ([r, t]) => (Math.PI * r * r * t) / 360, perimeter: ([r, t]) => 2 * r + (2 * Math.PI * r * t) / 360 },
};

type VolumeShape = { label: string; dims: string[]; volume: (d: number[]) => number; surface: (d: number[]) => number };
export const VOLUME_SHAPES: Record<string, VolumeShape> = {
  cube: { label: "Cube", dims: ["Side"], volume: ([s]) => s ** 3, surface: ([s]) => 6 * s * s },
  cuboid: { label: "Cuboid (box)", dims: ["Length", "Width", "Height"], volume: ([l, w, h]) => l * w * h, surface: ([l, w, h]) => 2 * (l * w + w * h + l * h) },
  cylinder: { label: "Cylinder", dims: ["Radius", "Height"], volume: ([r, h]) => Math.PI * r * r * h, surface: ([r, h]) => 2 * Math.PI * r * (r + h) },
  cone: { label: "Cone", dims: ["Radius", "Height"], volume: ([r, h]) => (Math.PI * r * r * h) / 3, surface: ([r, h]) => Math.PI * r * (r + Math.hypot(r, h)) },
  sphere: { label: "Sphere", dims: ["Radius"], volume: ([r]) => (4 / 3) * Math.PI * r ** 3, surface: ([r]) => 4 * Math.PI * r * r },
  hemisphere: { label: "Hemisphere (solid)", dims: ["Radius"], volume: ([r]) => (2 / 3) * Math.PI * r ** 3, surface: ([r]) => 3 * Math.PI * r * r },
  pyramid: {
    label: "Pyramid (rectangular base)", dims: ["Base length", "Base width", "Height"], volume: ([l, w, h]) => (l * w * h) / 3,
    surface: ([l, w, h]) => l * w + l * Math.hypot(w / 2, h) + w * Math.hypot(l / 2, h),
  },
};

export function twoPoints(x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const slope = dx === 0 ? null : dy / dx;
  return {
    distance: Math.hypot(dx, dy),
    midpoint: [(x1 + x2) / 2, (y1 + y2) / 2] as const,
    slope,
    intercept: slope === null ? null : y1 - slope * x1,
    angle: Math.atan2(dy, dx) / DEG,
  };
}

// ------------------------------------------------------------------ statistics

/** Standard normal cumulative distribution, accurate to about 1e-7 (Abramowitz & Stegun 26.2.17). */
export function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const poly = t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const tail = (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * poly;
  return z >= 0 ? 1 - tail : tail;
}

export function zScore(x: number, mean: number, sd: number) {
  const z = (x - mean) / sd;
  const below = normalCdf(z);
  return { z, below, above: 1 - below, within: 1 - 2 * normalCdf(-Math.abs(z)) };
}

export const Z_FOR_CONFIDENCE: Record<string, number> = { "80": 1.281552, "90": 1.644854, "95": 1.959964, "98": 2.326348, "99": 2.575829 };

/** Cochran's sample size with an optional finite-population correction. */
export function sampleSize(confidence: string, marginPct: number, proportionPct = 50, population?: number) {
  const z = Z_FOR_CONFIDENCE[confidence];
  const p = proportionPct / 100;
  const e = marginPct / 100;
  const n0 = (z * z * p * (1 - p)) / (e * e);
  const n = population && population > 0 ? n0 / (1 + (n0 - 1) / population) : n0;
  return { n0, n: Math.ceil(n - 1e-9) };
}
