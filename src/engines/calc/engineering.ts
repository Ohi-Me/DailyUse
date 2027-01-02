/**
 * Engineering calculators: civil (concrete, steel, beams, earthwork), mechanical (gears, torque, belts, stress, fluids,
 * sections), electrical (dividers, LEDs, RC/RL, resonance, power factor, 3-phase, wire gauge, dB, 555, op-amps,
 * transformers) and computer science (IEEE-754, two's complement, truth tables with Quine–McCluskey, Hamming, CRC).
 * SI units unless a name says otherwise.
 */

// ---------------------------------------------------------------- civil

/** Nominal mixes (IS 456): cement : sand : aggregate. Dry volume = wet × 1.54. Cement 1440 kg/m³, 50 kg bags. */
export const NOMINAL_MIX: Record<string, [string, number, number, number]> = {
  M7_5: ["M7.5 (1 : 4 : 8)", 1, 4, 8], M10: ["M10 (1 : 3 : 6)", 1, 3, 6], M15: ["M15 (1 : 2 : 4)", 1, 2, 4],
  M20: ["M20 (1 : 1.5 : 3)", 1, 1.5, 3], M25: ["M25 (1 : 1 : 2)", 1, 1, 2],
};
export function concreteMix(wetVolume: number, c: number, s: number, a: number, wc = 0.5) {
  const dry = wetVolume * 1.54;
  const parts = c + s + a;
  const cementM3 = (dry * c) / parts;
  const cementKg = cementM3 * 1440;
  return { dry, cementKg, bags: cementKg / 50, sand: (dry * s) / parts, aggregate: (dry * a) / parts, water: cementKg * wc };
}
/** Unit weight of round steel bars, kg/m = d² / 162 (d in mm, density 7850 kg/m³). */
export const barWeightPerM = (d: number) => (d * d) / 162.2;

export type BeamCase = "ss-point" | "ss-udl" | "cant-point" | "cant-udl";
/** Max bending moment, shear and deflection. P in N (point) or w in N/m (UDL), L in m, E in Pa, I in m⁴. */
export function beam(kind: BeamCase, load: number, L: number, E: number, I: number) {
  const EI = E * I;
  switch (kind) {
    case "ss-point": return { moment: (load * L) / 4, shear: load / 2, deflection: (load * L ** 3) / (48 * EI), reactions: [load / 2, load / 2] };
    case "ss-udl": return { moment: (load * L * L) / 8, shear: (load * L) / 2, deflection: (5 * load * L ** 4) / (384 * EI), reactions: [(load * L) / 2, (load * L) / 2] };
    case "cant-point": return { moment: load * L, shear: load, deflection: (load * L ** 3) / (3 * EI), reactions: [load, 0] };
    default: return { moment: (load * L * L) / 2, shear: load * L, deflection: (load * L ** 4) / (8 * EI), reactions: [load * L, 0] };
  }
}

// ---------------------------------------------------------------- mechanical

export const powerFromTorque = (torqueNm: number, rpm: number) => (2 * Math.PI * rpm * torqueNm) / 60;
export function beltLength(d1: number, d2: number, c: number, crossed = false) {
  const base = 2 * c + (Math.PI * (d1 + d2)) / 2;
  return crossed ? base + (d1 + d2) ** 2 / (4 * c) : base + (d1 - d2) ** 2 / (4 * c);
}
/** Fluids at 20 °C: density kg/m³, dynamic viscosity Pa·s. */
export const FLUIDS: [string, string, number, number][] = [
  ["water", "Water (20 °C)", 998.2, 1.002e-3], ["seawater", "Seawater (20 °C)", 1025, 1.08e-3], ["air", "Air (20 °C, 1 atm)", 1.204, 1.825e-5],
  ["oil", "Light oil (SAE 10, 20 °C)", 870, 0.065], ["glycerine", "Glycerine (20 °C)", 1260, 1.41], ["petrol", "Petrol (20 °C)", 740, 5.0e-4],
];
export const reynolds = (rho: number, v: number, d: number, mu: number) => (rho * v * d) / mu;
/** Swamee–Jain explicit friction factor (turbulent), 64/Re when laminar. */
export function frictionFactor(re: number, roughness: number, d: number) {
  if (re < 2300) return 64 / re;
  return 0.25 / Math.log10(roughness / (3.7 * d) + 5.74 / re ** 0.9) ** 2;
}
export function pipeLoss(flowM3s: number, d: number, length: number, roughness: number, rho: number, mu: number) {
  const area = (Math.PI * d * d) / 4;
  const v = flowM3s / area;
  const re = reynolds(rho, v, d, mu);
  const f = frictionFactor(re, roughness, d);
  const head = (f * (length / d) * v * v) / (2 * 9.80665);
  return { v, re, f, head, pressure: head * rho * 9.80665 };
}
/** Linear expansion coefficients, per kelvin. */
export const EXPANSION: [string, string, number][] = [
  ["steel", "Steel", 12e-6], ["aluminium", "Aluminium", 23e-6], ["copper", "Copper", 17e-6], ["brass", "Brass", 19e-6], ["concrete", "Concrete", 12e-6],
  ["glass", "Glass (soda-lime)", 9e-6], ["pyrex", "Borosilicate glass", 3.3e-6], ["pvc", "PVC", 52e-6], ["invar", "Invar", 1.2e-6], ["gold", "Gold", 14e-6],
];
export type Section = "rect" | "circle" | "hollow-circle" | "i-section";
/** Second moment of area about the centroidal axes (dimensions in mm, results in mm⁴). */
export function sectionProps(kind: Section, d: number[]) {
  let A = 0, Ix = 0, Iy = 0, yMax = 0, xMax = 0;
  if (kind === "rect") {
    const [b, h] = d;
    A = b * h; Ix = (b * h ** 3) / 12; Iy = (h * b ** 3) / 12; yMax = h / 2; xMax = b / 2;
  } else if (kind === "circle") {
    const [D] = d;
    A = (Math.PI * D * D) / 4; Ix = Iy = (Math.PI * D ** 4) / 64; yMax = xMax = D / 2;
  } else if (kind === "hollow-circle") {
    const [D, di] = d;
    A = (Math.PI * (D * D - di * di)) / 4; Ix = Iy = (Math.PI * (D ** 4 - di ** 4)) / 64; yMax = xMax = D / 2;
  } else {
    const [B, H, tf, tw] = d; // flange width, overall depth, flange thickness, web thickness
    const hw = H - 2 * tf;
    A = 2 * B * tf + hw * tw;
    Ix = (B * H ** 3 - (B - tw) * hw ** 3) / 12;
    Iy = (2 * tf * B ** 3 + hw * tw ** 3) / 12;
    yMax = H / 2; xMax = B / 2;
  }
  return { A, Ix, Iy, Zx: Ix / yMax, Zy: Iy / xMax, rx: Math.sqrt(Ix / A), ry: Math.sqrt(Iy / A) };
}

// ---------------------------------------------------------------- electrical

export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
/** Nearest E12 resistor at or above r (ohms). */
export function e12Above(r: number) {
  if (!(r > 0)) return r;
  const decade = 10 ** Math.floor(Math.log10(r));
  for (const m of [...E12, 10]) if (m * decade >= r * (1 - 1e-9)) return Number((m * decade).toPrecision(3));
  return 10 * decade;
}
/** AWG n: diameter 0.127 mm × 92^((36 − n)/39). "0000" = −3. */
export const awgDiameter = (n: number) => 0.127 * 92 ** ((36 - n) / 39);
export const COPPER_RESISTIVITY = 1.724e-8; // Ω·m at 20 °C (IACS annealed copper)
export function awgFromArea(mm2: number) {
  const d = Math.sqrt((4 * mm2) / Math.PI);
  return 36 - (39 * Math.log(d / 0.127)) / Math.log(92);
}
export const awgLabel = (n: number) => (n >= 0 ? String(n) : `${"0".repeat(1 - n)} (${-n + 1}/0)`);

export function powerTriangle(kw: number, pf: number) {
  const kva = kw / pf;
  return { kw, kva, kvar: Math.sqrt(Math.max(kva * kva - kw * kw, 0)), angle: (Math.acos(pf) * 180) / Math.PI };
}
/** kVAR of capacitors needed to raise power factor from pf1 to pf2 at real power kw. */
export const pfCorrection = (kw: number, pf1: number, pf2: number) => kw * (Math.tan(Math.acos(pf1)) - Math.tan(Math.acos(pf2)));

export function timer555Astable(r1: number, r2: number, c: number) {
  const high = 0.693 * (r1 + r2) * c;
  const low = 0.693 * r2 * c;
  return { high, low, period: high + low, freq: 1 / (high + low), duty: high / (high + low) };
}
export const timer555Mono = (r: number, c: number) => 1.1 * r * c;

// ---------------------------------------------------------------- computer science

/** IEEE-754 bits of a number in single or double precision. */
export function ieee754(x: number, bits: 32 | 64) {
  const buf = new DataView(new ArrayBuffer(8));
  if (bits === 32) buf.setFloat32(0, x);
  else buf.setFloat64(0, x);
  const bytes = Array.from({ length: bits / 8 }, (_, i) => buf.getUint8(i));
  const bin = bytes.map((b) => b.toString(2).padStart(8, "0")).join("");
  const eBits = bits === 32 ? 8 : 11;
  const sign = bin[0];
  const exp = bin.slice(1, 1 + eBits);
  const mant = bin.slice(1 + eBits);
  const bias = bits === 32 ? 127 : 1023;
  const stored = bits === 32 ? buf.getFloat32(0) : buf.getFloat64(0);
  return { bin, sign, exp, mant, hex: bytes.map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase(), expValue: parseInt(exp, 2) - bias, stored, error: stored - x };
}
export function fromIeeeHex(hex: string): number | null {
  const h = hex.replace(/^0x/i, "").replace(/\s+/g, "");
  if (!/^[0-9a-f]+$/i.test(h) || (h.length !== 8 && h.length !== 16)) return null;
  const buf = new DataView(new ArrayBuffer(h.length / 2));
  for (let i = 0; i < h.length / 2; i++) buf.setUint8(i, parseInt(h.slice(i * 2, i * 2 + 2), 16));
  return h.length === 8 ? buf.getFloat32(0) : buf.getFloat64(0);
}

/** Two's complement bit string of n in `width` bits, or null when out of range. */
export function twosComplement(n: bigint, width: number): string | null {
  const min = -(BigInt(1) << BigInt(width - 1));
  const max = (BigInt(1) << BigInt(width - 1)) - BigInt(1);
  if (n < min || n > max) return null;
  const v = n < BigInt(0) ? (BigInt(1) << BigInt(width)) + n : n;
  return v.toString(2).padStart(width, "0");
}
export function fromTwos(bits: string): bigint | null {
  if (!/^[01]+$/.test(bits)) return null;
  const v = BigInt(`0b${bits}`);
  return bits[0] === "1" ? v - (BigInt(1) << BigInt(bits.length)) : v;
}

// --- boolean expressions and Quine–McCluskey

type Tok = { t: "var"; v: string } | { t: "op"; v: string } | { t: "(" | ")" } | { t: "const"; v: boolean };
function tokenize(src: string): Tok[] | null {
  const s = src.replace(/\s+/g, " ").trim();
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === " ") { i++; continue; }
    const word = s.slice(i).match(/^(AND|OR|NOT|XOR|NAND|NOR|and|or|not|xor|nand|nor)\b/);
    if (word) { out.push({ t: "op", v: word[1].toUpperCase() }); i += word[1].length; continue; }
    if (/[A-Za-z]/.test(c)) { out.push({ t: "var", v: c.toUpperCase() }); i++; continue; }
    if (c === "0" || c === "1") { out.push({ t: "const", v: c === "1" }); i++; continue; }
    if (c === "(" || c === ")") { out.push({ t: c }); i++; continue; }
    const sym: Record<string, string> = { "&": "AND", "·": "AND", "*": "AND", ".": "AND", "|": "OR", "+": "OR", "^": "XOR", "⊕": "XOR", "!": "NOT", "~": "NOT", "¬": "NOT", "'": "POSTNOT" };
    if (c in sym) { out.push({ t: "op", v: sym[c] }); i++; continue; }
    return null;
  }
  return out;
}
type Node = { k: "var"; v: string } | { k: "const"; v: boolean } | { k: "not"; a: Node } | { k: "bin"; op: string; a: Node; b: Node };
/** Parses AND (also implicit, as in AB), OR, XOR, NAND, NOR, NOT and postfix ' (A'B). */
export function parseBool(src: string): { node: Node; vars: string[] } | { error: string } {
  const parsed = tokenize(src);
  if (!parsed || !parsed.length) return { error: "Use letters for variables and AND, OR, NOT, XOR (or & | ! ^ + · ')" };
  const toks: Tok[] = parsed;
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => { const t = peek(); return t && t.t === "op" && t.v === v; };
  const atomStart = () => { const t = peek(); return t && (t.t === "var" || t.t === "const" || t.t === "(" || (t.t === "op" && t.v === "NOT")); };
  function or(): Node {
    let a = xor();
    while (isOp("OR") || isOp("NOR")) { const op = (toks[p++] as { v: string }).v; a = { k: "bin", op, a, b: xor() }; }
    return a;
  }
  function xor(): Node {
    let a = and();
    while (isOp("XOR")) { p++; a = { k: "bin", op: "XOR", a, b: and() }; }
    return a;
  }
  function and(): Node {
    let a = unary();
    for (;;) {
      if (isOp("AND") || isOp("NAND")) { const op = (toks[p++] as { v: string }).v; a = { k: "bin", op, a, b: unary() }; }
      else if (atomStart()) a = { k: "bin", op: "AND", a, b: unary() };
      else return a;
    }
  }
  function unary(): Node {
    if (isOp("NOT")) { p++; return { k: "not", a: unary() }; }
    let n = primary();
    while (isOp("POSTNOT")) { p++; n = { k: "not", a: n }; }
    return n;
  }
  function primary(): Node {
    const t = toks[p++];
    if (!t) throw new Error("Expression ends too early");
    if (t.t === "var") return { k: "var", v: t.v };
    if (t.t === "const") return { k: "const", v: t.v };
    if (t.t === "(") {
      const n = or();
      if (toks[p++]?.t !== ")") throw new Error("Missing )");
      return n;
    }
    throw new Error("Unexpected symbol");
  }
  try {
    const node = or();
    if (p !== toks.length) return { error: "Unexpected symbol near the end" };
    const vars = [...new Set(toks.filter((t): t is { t: "var"; v: string } => t.t === "var").map((t) => t.v))].sort();
    return { node, vars };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
export function evalBool(n: Node, env: Record<string, boolean>): boolean {
  switch (n.k) {
    case "var": return env[n.v];
    case "const": return n.v;
    case "not": return !evalBool(n.a, env);
    default: {
      const a = evalBool(n.a, env), b = evalBool(n.b, env);
      return n.op === "AND" ? a && b : n.op === "OR" ? a || b : n.op === "XOR" ? a !== b : n.op === "NAND" ? !(a && b) : !(a || b);
    }
  }
}
export function truthTable(node: Node, vars: string[]) {
  const rows: { bits: number[]; out: boolean }[] = [];
  for (let m = 0; m < 1 << vars.length; m++) {
    const bits = vars.map((_, i) => (m >> (vars.length - 1 - i)) & 1);
    rows.push({ bits, out: evalBool(node, Object.fromEntries(vars.map((v, i) => [v, bits[i] === 1]))) });
  }
  return rows;
}
/** Minimal sum of products by Quine–McCluskey with a greedy cover (exact for most textbook sizes). */
export function minimize(minterms: number[], n: number, vars: string[]): string {
  if (!minterms.length) return "0";
  if (minterms.length === 1 << n) return "1";
  type Imp = { bits: string; covers: number[] };
  let groups: Imp[] = minterms.map((m) => ({ bits: m.toString(2).padStart(n, "0"), covers: [m] }));
  const primes: Imp[] = [];
  while (groups.length) {
    const used = new Set<number>();
    const next = new Map<string, Imp>();
    for (let i = 0; i < groups.length; i++)
      for (let j = i + 1; j < groups.length; j++) {
        const a = groups[i].bits, b = groups[j].bits;
        let diff = -1, count = 0;
        for (let k = 0; k < n; k++) if (a[k] !== b[k]) { count++; diff = k; }
        if (count === 1 && a[diff] !== "-" && b[diff] !== "-") {
          const bits = a.slice(0, diff) + "-" + a.slice(diff + 1);
          used.add(i); used.add(j);
          if (!next.has(bits)) next.set(bits, { bits, covers: [...new Set([...groups[i].covers, ...groups[j].covers])] });
        }
      }
    groups.forEach((g, i) => { if (!used.has(i) && !primes.some((p) => p.bits === g.bits)) primes.push(g); });
    groups = [...next.values()];
  }
  const remaining = new Set(minterms);
  const chosen: Imp[] = [];
  // essential primes first
  for (const m of minterms) {
    const cover = primes.filter((p) => p.covers.includes(m));
    if (cover.length === 1 && !chosen.includes(cover[0])) chosen.push(cover[0]);
  }
  chosen.forEach((p) => p.covers.forEach((m) => remaining.delete(m)));
  while (remaining.size) {
    const best = primes.reduce((a, b) => (b.covers.filter((m) => remaining.has(m)).length > a.covers.filter((m) => remaining.has(m)).length ? b : a));
    chosen.push(best);
    best.covers.forEach((m) => remaining.delete(m));
  }
  const term = (bits: string) => [...bits].map((c, i) => (c === "-" ? "" : c === "1" ? vars[i] : `${vars[i]}'`)).join("") || "1";
  return chosen.map((p) => term(p.bits)).sort((a, b) => a.length - b.length || a.localeCompare(b)).join(" + ");
}

/** Even-parity Hamming code: parity bits at positions 1, 2, 4, 8… (1-indexed). */
export function hammingEncode(data: string): string | null {
  if (!/^[01]+$/.test(data)) return null;
  const k = data.length;
  let r = 0;
  while (2 ** r < k + r + 1) r++;
  const n = k + r;
  const code: number[] = Array(n + 1).fill(0);
  let di = 0;
  for (let pos = 1; pos <= n; pos++) if ((pos & (pos - 1)) !== 0) code[pos] = Number(data[di++]);
  for (let i = 0; i < r; i++) {
    const p = 1 << i;
    let parity = 0;
    for (let pos = 1; pos <= n; pos++) if (pos & p && pos !== p) parity ^= code[pos];
    code[p] = parity;
  }
  return code.slice(1).join("");
}
/** Checks a received Hamming codeword: error position (0 = none), corrected word and the data bits. */
export function hammingDecode(word: string) {
  if (!/^[01]+$/.test(word)) return null;
  const bits = [0, ...[...word].map(Number)];
  let syndrome = 0;
  for (let p = 1; p < bits.length; p <<= 1) {
    let parity = 0;
    for (let pos = 1; pos < bits.length; pos++) if (pos & p) parity ^= bits[pos];
    if (parity) syndrome += p;
  }
  const fixed = [...bits];
  if (syndrome > 0 && syndrome < bits.length) fixed[syndrome] ^= 1;
  const data = fixed.slice(1).filter((_, i) => ((i + 1) & i) !== 0).join("");
  return { syndrome, corrected: fixed.slice(1).join(""), data, outOfRange: syndrome >= bits.length };
}

/** Table-free CRC for common variants over bytes. */
export function crc(bytes: Uint8Array, kind: "crc32" | "crc16-ccitt" | "crc16-modbus" | "crc8") {
  if (kind === "crc32") {
    let c = 0xffffffff;
    for (const b of bytes) {
      c ^= b;
      for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  if (kind === "crc16-ccitt") {
    let c = 0xffff; // CRC-16/CCITT-FALSE
    for (const b of bytes) {
      c ^= b << 8;
      for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
    }
    return c;
  }
  if (kind === "crc16-modbus") {
    let c = 0xffff;
    for (const b of bytes) {
      c ^= b;
      for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xa001 : c >>> 1;
    }
    return c;
  }
  let c = 0; // CRC-8 (poly 0x07, SMBus)
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 0x80 ? ((c << 1) ^ 0x07) & 0xff : (c << 1) & 0xff;
  }
  return c;
}
export function adler32(bytes: Uint8Array) {
  let a = 1, b = 0;
  for (const x of bytes) {
    a = (a + x) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}
