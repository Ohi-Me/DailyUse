/**
 * Wave 3 school and college science calculators: physics and chemistry.
 * Merged into CALC_CONFIGS by ./calculators.ts. Engines: src/engines/calc/science.ts.
 */
import {
  acidity, AVOGADRO, balanceEquation, combine, combinedGas, coulombForce, decay, G_CONST, G_EARTH, gravityForce, idealGas,
  imageDistance, molarMass, pendulumPeriod, projectile, REFRACTIVE, snell, solveProduct, SPECIFIC_HEAT, suvat,
} from "@/engines/calc/science";
import { num, type FieldDef, type Values } from "../parts/fields";
import type { CalcConfig, CalcResult, CalcStat } from "../templates/calc-types";

const ok = (...xs: number[]) => xs.every((x) => Number.isFinite(x));
const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);
type NumberField = Extract<FieldDef, { kind: "number" }>;
const numF = (id: string, label: string, def: string, extra: Partial<Omit<NumberField, "id" | "label" | "kind">> = {}): FieldDef => ({ id, label, kind: "number", default: def, step: "any", ...extra });
const hinted = (f: FieldDef, hint: string): FieldDef => ({ ...f, hint });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const seg = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "segmented", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const textF = (id: string, label: string, def: string, placeholder?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder, mono: true });

/** Plain number between 0.001 and 10⁶, otherwise scientific notation (× 10ⁿ). */
const SUP: Record<string, string> = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
export function sci(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return "—";
  if (x === 0) return "0";
  const a = Math.abs(x);
  if (a >= 1e-3 && a < 1e6) return Number(x.toPrecision(digits + 2)).toLocaleString("en-US", { maximumFractionDigits: 6 });
  const [m, e] = x.toExponential(digits - 1).split("e");
  return `${Number(m)} × 10${String(Number(e)).replace(/[-\d]/g, (c) => SUP[c])}`;
}
const q = (label: string, value: number, unit?: string, big = false): CalcStat => ({ label, value: sci(value), unit, big });
const t = (label: string, value: string, big = false, copy = false): CalcStat => ({ label, value, big, copy });
const deg = (x: number) => `${sci(x, 4)}°`;

/** "Solve for the blank": exactly `need` of the ids must be filled. */
function filled(v: Values, ids: string[], need: number): Record<string, number> | { error: string } | null {
  const vals = Object.fromEntries(ids.map((id) => [id, num(v[id])]));
  const count = ids.filter((id) => Number.isFinite(vals[id])).length;
  if (count < need) return null;
  if (count > need) return { error: `Fill in ${need} values and leave the one you want to find blank` };
  return vals;
}
const isErr = (x: unknown): x is { error: string } => typeof x === "object" && x !== null && "error" in x;

const SUVAT_LABEL: Record<string, [string, string]> = {
  s: ["Displacement (s)", "m"], u: ["Initial velocity (u)", "m/s"], v: ["Final velocity (v)", "m/s"], a: ["Acceleration (a)", "m/s²"], t: ["Time (t)", "s"],
};
const G_FIELD = select("g", "Gravity", [[String(G_EARTH), "Earth (9.81 m/s²)"], ["10", "Earth, rounded (10 m/s²)"], ["1.62", "Moon (1.62 m/s²)"], ["3.71", "Mars (3.71 m/s²)"], ["24.79", "Jupiter (24.79 m/s²)"]]);
const LENGTH_UNITS: [string, string, number][] = [["m", "m", 1], ["cm", "cm", 0.01], ["km", "km", 1000]];
const MEDIA = REFRACTIVE.map(([k, l, n]): [string, string] => [k, Number.isFinite(n) ? `${l} (n = ${n})` : l]);

function chemTable(formula: string): { mm: number; table: NonNullable<CalcResult["table"]> } | null {
  const m = molarMass(formula);
  if (!m) return null;
  return {
    mm: m.total,
    table: { caption: "Composition by mass", head: ["Element", "Atoms", "Mass (g/mol)", "Mass %"], rows: m.rows.map((r) => [r.el, r.n, r.mass.toFixed(3), `${r.percent.toFixed(2)}%`]) },
  };
}

export const CALC_CONFIGS_SCIENCE: Record<string, CalcConfig> = {
  // ------------------------------------------------------------- physics
  "calculators.suvat": {
    fields: (["s", "u", "v", "a", "t"] as const).map((k) => numF(k, SUVAT_LABEL[k][0], { s: "", u: "0", v: "", a: "9.8", t: "3" }[k], { suffix: SUVAT_LABEL[k][1] })),
    compute: (v) => {
      const ids = ["s", "u", "v", "a", "t"];
      const f = filled(v, ids, 3);
      if (!f || isErr(f)) return f;
      const known = Object.fromEntries(Object.entries(f).filter(([, x]) => Number.isFinite(x)));
      const r = suvat(known);
      if (!r) return { error: "No real motion fits these values (slowing down means a negative acceleration)" };
      return {
        stats: ids.map((k) => q(SUVAT_LABEL[k][0], r[k as keyof typeof r], SUVAT_LABEL[k][1], !(k in known))),
        note: "v = u + at · s = ut + ½at² · v² = u² + 2as · s = ½(u + v)t. Pick one direction as positive; values against it are negative.",
      };
    },
  },
  "calculators.projectile": {
    fields: [numF("v0", "Launch speed", "20", { suffix: "m/s", min: 0 }), numF("angle", "Launch angle", "45", { suffix: "degrees", min: -90, max: 90 }), numF("h0", "Launch height", "0", { suffix: "m", min: 0 }), G_FIELD],
    compute: (v) => {
      const [v0, ang, h0, g] = ["v0", "angle", "h0", "g"].map((k) => num(v[k]));
      if (!ok(v0, ang, h0) || !pos(g) || v0 < 0 || h0 < 0) return null;
      const p = projectile(v0, ang, h0, g);
      return {
        stats: [q("Range", p.range, "m", true), q("Time of flight", p.tFlight, "s", true), q("Maximum height", p.maxHeight, "m", true), q("Time to the top", p.tPeak, "s"), q("Horizontal velocity", p.vx, "m/s"), q("Initial vertical velocity", p.vy, "m/s"), q("Impact speed", p.impactSpeed, "m/s")],
        note: "No air resistance. Range = vₓ × T, H = h₀ + v_y² ÷ 2g. On level ground the longest range is at 45°.",
      };
    },
  },
  "calculators.force": {
    fields: [numF("f", "Force (F)", "", { suffix: "N" }), numF("m", "Mass (m)", "10", { suffix: "kg" }), numF("a", "Acceleration (a)", "2", { suffix: "m/s²" })],
    compute: (v) => {
      const f = filled(v, ["f", "m", "a"], 2);
      if (!f || isErr(f)) return f;
      const r = solveProduct(f.f, f.m, f.a);
      if (!r) return { error: "Mass and acceleration can't be zero here" };
      return { stats: [q("Force", r[0], "N", true), q("Mass", r[1], "kg", true), q("Acceleration", r[2], "m/s²", true), q("Weight of this mass on Earth", r[1] * G_EARTH, "N")], note: "Newton's second law: F = m × a. 1 N accelerates 1 kg by 1 m/s². Leave the one you want blank." };
    },
  },
  "calculators.kinetic-energy": {
    fields: [numF("m", "Mass", "2", { suffix: "kg", min: 0 }), numF("v", "Speed", "10", { suffix: "m/s" }), numF("h", "Height (for potential energy)", "5", { suffix: "m" }), G_FIELD],
    compute: (v) => {
      const [m, sp, h, g] = ["m", "v", "h", "g"].map((k) => num(v[k]));
      if (!pos(m, g) || !ok(sp)) return null;
      const ke = 0.5 * m * sp * sp;
      const extra = ok(h) ? [q("Potential energy", m * g * h, "J"), q("Total mechanical energy", ke + m * g * h, "J"), q("Speed if dropped from this height", Math.sqrt(2 * g * Math.max(h, 0)), "m/s")] : [];
      return { stats: [q("Kinetic energy", ke, "J", true), q("Momentum", m * sp, "kg·m/s", true), ...extra], note: "KE = ½mv², p = mv, PE = mgh. 1 J = 1 N·m." };
    },
  },
  "calculators.work-power": {
    fields: [numF("f", "Force", "50", { suffix: "N" }), numF("d", "Distance moved", "10", { suffix: "m" }), numF("angle", "Angle between force and motion", "0", { suffix: "degrees" }), numF("t", "Time taken (for power)", "5", { suffix: "s", min: 0 })],
    compute: (v) => {
      const [f, d, a, tt] = ["f", "d", "angle", "t"].map((k) => num(v[k]));
      if (!ok(f, d, a)) return null;
      const w = f * d * Math.cos((a * Math.PI) / 180);
      return {
        stats: [q("Work done", w, "J", true), ...(pos(tt) ? [q("Power", w / tt, "W", true), q("Power", w / tt / 745.7, "hp")] : [])],
        note: "W = F × d × cos θ, P = W ÷ t. A force at 90° to the motion does no work.",
      };
    },
  },
  "calculators.lens-mirror": {
    fields: [
      seg("kind", "Optical element", [["lens", "Lens"], ["mirror", "Mirror"]]),
      hinted(numF("f", "Focal length (f)", "10", { suffix: "cm" }), "Convex lens and convex mirror: positive. Concave lens and concave mirror: negative."),
      hinted(numF("u", "Object distance (u)", "-15", { suffix: "cm" }), "The object is on the left, so u is negative."),
      numF("h", "Object height (optional)", "2", { suffix: "cm" }),
    ],
    compute: (v) => {
      const [f, u, h] = [num(v.f), num(v.u), num(v.h)];
      if (!ok(f, u) || f === 0 || u === 0) return null;
      const kind = v.kind === "mirror" ? "mirror" : "lens";
      const r = imageDistance(kind, f, u);
      if (!Number.isFinite(r.v)) return { stats: [t("Image", "At infinity (the object is at the focus)", true)] };
      const real = kind === "lens" ? r.v > 0 : r.v < 0;
      const size = Math.abs(r.m) > 1.0001 ? "magnified" : Math.abs(r.m) < 0.9999 ? "diminished" : "same size";
      return {
        stats: [
          q("Image distance (v)", r.v, "cm", true), q("Magnification (m)", r.m, undefined, true),
          t("Nature", `${real ? "Real" : "Virtual"}, ${r.m < 0 ? "inverted" : "upright"}, ${size}`),
          ...(ok(h) ? [q("Image height", r.m * h, "cm")] : []), ...(kind === "lens" ? [q("Power", 100 / f, "dioptres")] : []),
        ],
        note: kind === "lens" ? "Lens formula 1/f = 1/v − 1/u, m = v/u (Cartesian sign convention, as in NCERT)." : "Mirror formula 1/f = 1/v + 1/u, m = −v/u (Cartesian sign convention, as in NCERT).",
      };
    },
  },
  "calculators.snell": {
    fields: [
      select("m1", "From medium", MEDIA, "air"), { ...numF("n1", "n₁", "1", { min: 1 }), show: (v: Values) => v.m1 === "custom" },
      select("m2", "Into medium", MEDIA, "glass"), { ...numF("n2", "n₂", "1.5", { min: 1 }), show: (v: Values) => v.m2 === "custom" },
      numF("a", "Angle of incidence", "30", { suffix: "degrees", min: 0, max: 90 }),
    ],
    compute: (v) => {
      const pick = (m: string, n: string) => (m === "custom" ? num(n) : REFRACTIVE.find(([k]) => k === m)?.[2] ?? NaN);
      const [n1, n2, a] = [pick(v.m1, v.n1), pick(v.m2, v.n2), num(v.a)];
      if (!pos(n1, n2) || !ok(a) || a < 0 || a > 90) return null;
      const s = snell(n1, n2, a);
      return {
        stats: [
          s.angle2 === null ? t("Refracted ray", "Total internal reflection", true) : t("Angle of refraction", deg(s.angle2), true),
          t("Critical angle", s.critical === null ? "None (light enters a denser medium)" : deg(s.critical)),
          q("Relative index n₂/n₁", n2 / n1), q("Speed of light in the second medium", 299_792_458 / n2, "m/s"),
        ],
        note: "n₁ sin θ₁ = n₂ sin θ₂. Going into a less dense medium beyond the critical angle (sin θc = n₂/n₁), all light reflects.",
      };
    },
  },
  "calculators.resistors": {
    fields: [seg("kind", "Components", [["r", "Resistors"], ["c", "Capacitors"], ["l", "Inductors"]]), textF("list", "Values, comma separated", "10, 20, 20", "10, 22, 47")],
    compute: (v) => {
      const vals = v.list.split(/[\s,;]+/).filter(Boolean).map(Number);
      if (!vals.length) return null;
      if (vals.some((x) => !Number.isFinite(x) || x <= 0)) return { error: "Use positive numbers separated by commas" };
      const c = combine(vals);
      const unit = v.kind === "c" ? "(your unit, e.g. µF)" : v.kind === "l" ? "(your unit, e.g. mH)" : "Ω";
      const [ser, par] = v.kind === "c" ? [c.parallel, c.series] : [c.series, c.parallel];
      return {
        stats: [q("In series", ser, unit, true), q("In parallel", par, unit, true), t("Count", String(vals.length))],
        note: v.kind === "c" ? "Capacitors add directly in parallel and as reciprocals in series (the opposite of resistors)." : "Series: R = R₁ + R₂ + … · Parallel: 1/R = 1/R₁ + 1/R₂ + …",
      };
    },
  },
  "calculators.coulomb": {
    fields: [numF("q1", "Charge q₁", "2", { suffix: "µC" }), numF("q2", "Charge q₂", "-3", { suffix: "µC" }), numF("r", "Distance", "0.1", { suffix: "m", min: 0 }), hinted(numF("k", "Relative permittivity of the medium", "1", { min: 1 }), "1 for vacuum or air, about 80 for water.")],
    compute: (v) => {
      const [q1, q2, r, k] = ["q1", "q2", "r", "k"].map((x) => num(v[x]));
      if (!ok(q1, q2) || !pos(r, k)) return null;
      const F = coulombForce(q1 * 1e-6, q2 * 1e-6, r) / k;
      return {
        stats: [q("Force", Math.abs(F), "N", true), t("Direction", F < 0 ? "Attractive (opposite charges)" : F > 0 ? "Repulsive (like charges)" : "No force"), q("Field of q₁ at that distance", Math.abs(coulombForce(q1 * 1e-6, 1, r) / k), "N/C")],
        note: "F = k q₁q₂ / r², k = 8.99 × 10⁹ N·m²/C², divided by the medium's relative permittivity.",
      };
    },
  },
  "calculators.gravitation": {
    fields: [numF("m1", "Mass 1", "5.972e24", { suffix: "kg" }), numF("m2", "Mass 2", "70", { suffix: "kg" }), numF("r", "Distance between centres", "6.371e6", { suffix: "m" })],
    compute: (v) => {
      const [m1, m2, r] = ["m1", "m2", "r"].map((x) => num(v[x]));
      if (!pos(m1, m2, r)) return null;
      const F = gravityForce(m1, m2, r);
      return {
        stats: [q("Gravitational force", F, "N", true), q("Acceleration due to mass 1 (g)", F / m2, "m/s²"), q("Escape velocity from mass 1", Math.sqrt((2 * G_CONST * m1) / r), "m/s"), q("Circular orbit speed", Math.sqrt((G_CONST * m1) / r), "m/s")],
        note: "F = G m₁m₂ / r², G = 6.674 × 10⁻¹¹ N·m²/kg². Defaults: Earth and a 70 kg person on its surface. Type 5.972e24 for 5.972 × 10²⁴.",
      };
    },
  },
  "calculators.half-life": {
    fields: [numF("n0", "Starting amount", "100", { min: 0 }), numF("half", "Half-life", "5730", { min: 0 }), numF("t", "Time elapsed (same unit as the half-life)", "10000", { min: 0 })],
    compute: (v) => {
      const [n0, h, tt] = ["n0", "half", "t"].map((x) => num(v[x]));
      if (!pos(n0, h) || !ok(tt) || tt < 0) return null;
      const d = decay(n0, h, tt);
      return {
        stats: [q("Remaining", d.remaining, undefined, true), q("Decayed", d.decayed), t("Fraction left", `${sci(d.fraction * 100)}%`), q("Half-lives passed", d.halfLives), q("Decay constant λ", d.lambda, "per time unit"), q("Mean life τ", d.meanLife, "time units")],
        table: { caption: "After each half-life", head: ["Half-lives", "Time", "Remaining"], rows: [1, 2, 3, 4, 5, 6].map((k) => [k, sci(k * h), sci(n0 / 2 ** k)]) },
        note: "N = N₀ × (½)^(t/T½) = N₀e^(−λt), λ = ln 2 ÷ T½. Default: carbon-14 (5,730 years).",
      };
    },
  },
  "calculators.density": {
    fields: [numF("rho", "Density (ρ)", "", { suffix: "kg/m³" }), numF("m", "Mass (m)", "2.7", { suffix: "kg" }), numF("vol", "Volume (V)", "0.001", { suffix: "m³" })],
    compute: (v) => {
      const f = filled(v, ["rho", "m", "vol"], 2);
      if (!f || isErr(f)) return f;
      const r = solveProduct(f.m, f.rho, f.vol); // m = ρ × V
      if (!r || !pos(...r)) return { error: "Use positive values" };
      const [m, rho, vol] = r;
      return {
        stats: [q("Density", rho, "kg/m³", true), q("Density", rho / 1000, "g/cm³"), q("Mass", m, "kg", true), q("Volume", vol, "m³", true), q("Volume", vol * 1000, "litres"), t("In water", rho > 1000 ? "Sinks" : rho < 1000 ? "Floats" : "Neither sinks nor floats")],
        note: "ρ = m ÷ V. Leave the one you want blank. Water is 1,000 kg/m³ (1 g/cm³); aluminium 2,700 kg/m³.",
      };
    },
  },
  "calculators.wave-speed": {
    fields: [numF("v", "Wave speed (v)", "343", { suffix: "m/s" }), numF("f", "Frequency (f)", "440", { suffix: "Hz" }), numF("l", "Wavelength (λ)", "", { suffix: "m" })],
    compute: (v) => {
      const f = filled(v, ["v", "f", "l"], 2);
      if (!f || isErr(f)) return f;
      const r = solveProduct(f.v, f.f, f.l);
      if (!r || !pos(...r)) return { error: "Use positive values" };
      const [sp, fr, l] = r;
      return {
        stats: [q("Speed", sp, "m/s", true), q("Frequency", fr, "Hz", true), q("Wavelength", l, "m", true), q("Period", 1 / fr, "s"), q("Angular frequency", 2 * Math.PI * fr, "rad/s")],
        note: "v = f × λ, T = 1/f. Sound in air ≈ 343 m/s at 20 °C; light in vacuum 299,792,458 m/s.",
      };
    },
  },
  "calculators.pendulum": {
    fields: [numF("l", "Length", "1", { min: 0 }), select("unit", "Unit", LENGTH_UNITS.map(([k, l]) => [k, l])), G_FIELD],
    compute: (v) => {
      const L = num(v.l) * (LENGTH_UNITS.find(([k]) => k === v.unit)?.[2] ?? 1);
      const g = num(v.g);
      if (!pos(L, g)) return null;
      const T = pendulumPeriod(L, g);
      return {
        stats: [q("Period (one full swing)", T, "s", true), q("Frequency", 1 / T, "Hz"), q("Swings per minute", 60 / T), q("Length of a seconds pendulum (2 s period)", g / (Math.PI * Math.PI), "m")],
        note: "T = 2π√(L/g), accurate for small swings (under about 15°).",
      };
    },
  },
  "calculators.specific-heat": {
    fields: [
      select("mat", "Material", [...SPECIFIC_HEAT.map(([k, l, c]): [string, string] => [k, `${l} (${c} J/kg·K)`]), ["custom", "Enter my own"]]),
      { ...numF("c", "Specific heat", "4186", { suffix: "J/kg·K" }), show: (v: Values) => v.mat === "custom" },
      numF("m", "Mass", "1", { suffix: "kg", min: 0 }), numF("t1", "Start temperature", "20", { suffix: "°C" }), numF("t2", "End temperature", "100", { suffix: "°C" }),
    ],
    compute: (v) => {
      const c = v.mat === "custom" ? num(v.c) : SPECIFIC_HEAT.find(([k]) => k === v.mat)?.[2] ?? NaN;
      const [m, t1, t2] = [num(v.m), num(v.t1), num(v.t2)];
      if (!pos(c, m) || !ok(t1, t2)) return null;
      const Q = m * c * (t2 - t1);
      return {
        stats: [q(Q >= 0 ? "Heat absorbed" : "Heat released", Math.abs(Q), "J", true), q("In kilojoules", Math.abs(Q) / 1000, "kJ"), q("In kilocalories", Math.abs(Q) / 4184, "kcal"), q("In kWh (electric heating, 100% efficient)", Math.abs(Q) / 3.6e6, "kWh")],
        note: "Q = m × c × ΔT. Doesn't include melting or boiling (latent heat): boiling water away takes another 2,260 kJ/kg.",
      };
    },
  },
  // ------------------------------------------------------------- chemistry
  "calculators.molar-mass": {
    fields: [hinted(textF("f", "Chemical formula", "CuSO4·5H2O", "H2SO4, Ca(OH)2, C6H12O6"), "Case matters: Co is cobalt, CO is carbon monoxide. Use ( ) [ ] and · (or .) for hydrates.")],
    compute: (v) => {
      if (!v.f?.trim()) return null;
      const c = chemTable(v.f);
      if (!c) return { error: "Couldn't read that formula. Check capital letters and brackets." };
      return { stats: [q("Molar mass", c.mm, "g/mol", true), q("Mass of one molecule", c.mm / AVOGADRO, "g")], table: c.table, note: "IUPAC standard atomic weights. Molar mass in g/mol equals the molecular mass in u (Da)." };
    },
  },
  "calculators.moles": {
    fields: [
      textF("f", "Formula", "H2O", "NaCl"),
      seg("from", "I know the", [["mass", "Mass (g)"], ["mol", "Moles"], ["n", "Particles"]]),
      hinted(numF("x", "Amount", "36", { min: 0 }), "Grams, moles or number of particles (type 6.022e23 for 6.022 × 10²³)."),
    ],
    compute: (v) => {
      const x = num(v.x);
      if (!v.f?.trim() || !ok(x)) return null;
      const m = molarMass(v.f);
      if (!m) return { error: "Couldn't read that formula" };
      const mol = v.from === "mass" ? x / m.total : v.from === "mol" ? x : x / AVOGADRO;
      return {
        stats: [q("Moles", mol, "mol", true), q("Mass", mol * m.total, "g", true), q("Particles", mol * AVOGADRO, "molecules or atoms", true), q("Molar mass used", m.total, "g/mol"), q("Gas volume at STP (if a gas)", mol * 22.414, "L")],
        note: "n = mass ÷ molar mass, particles = n × 6.022 × 10²³. STP volume uses 22.414 L/mol (0 °C, 1 atm).",
      };
    },
  },
  "calculators.molarity": {
    fields: [
      textF("f", "Solute formula", "NaCl", "NaOH"),
      seg("mode", "Find", [["m", "Molarity"], ["g", "Grams needed"]]),
      { ...numF("g", "Mass of solute", "5.844", { suffix: "g", min: 0 }), show: (v: Values) => v.mode !== "g" },
      { ...numF("M", "Target molarity", "0.1", { suffix: "mol/L", min: 0 }), show: (v: Values) => v.mode === "g" },
      numF("vol", "Solution volume", "1000", { suffix: "mL", min: 0 }),
    ],
    compute: (v) => {
      const vol = num(v.vol) / 1000;
      if (!v.f?.trim() || !pos(vol)) return null;
      const m = molarMass(v.f);
      if (!m) return { error: "Couldn't read that formula" };
      if (v.mode === "g") {
        const M = num(v.M);
        if (!pos(M)) return null;
        const grams = M * vol * m.total;
        return { stats: [q("Weigh out", grams, "g", true), q("Moles of solute", M * vol, "mol")], note: `Dissolve ${sci(grams)} g of ${v.f} and make up to ${sci(vol * 1000)} mL. Molarity = moles ÷ litres of solution.` };
      }
      const g = num(v.g);
      if (!pos(g)) return null;
      const mol = g / m.total;
      return { stats: [q("Molarity", mol / vol, "mol/L (M)", true), q("Moles of solute", mol, "mol"), q("Concentration", g / vol, "g/L"), q("Molar mass", m.total, "g/mol")], note: "M = (mass ÷ molar mass) ÷ volume in litres." };
    },
  },
  "calculators.dilution": {
    fields: [numF("c1", "Stock concentration (C₁)", "2"), numF("v1", "Stock volume (V₁)", ""), numF("c2", "Final concentration (C₂)", "0.5"), numF("v2", "Final volume (V₂)", "100")],
    compute: (v) => {
      const f = filled(v, ["c1", "v1", "c2", "v2"], 3);
      if (!f || isErr(f)) return f;
      let { c1, v1, c2, v2 } = f;
      if (!Number.isFinite(c1)) c1 = (c2 * v2) / v1;
      else if (!Number.isFinite(v1)) v1 = (c2 * v2) / c1;
      else if (!Number.isFinite(c2)) c2 = (c1 * v1) / v2;
      else v2 = (c1 * v1) / c2;
      if (!pos(c1, v1, c2, v2)) return { error: "Values must be positive" };
      if (c2 > c1 * (1 + 1e-9)) return { error: "Diluting can't make a solution stronger than the stock" };
      return {
        stats: [q("C₁", c1, undefined, true), q("V₁", v1, undefined, true), q("C₂", c2, undefined, true), q("V₂", v2, undefined, true), q("Solvent to add (V₂ − V₁)", v2 - v1), t("Dilution factor", `1 : ${sci(v2 / v1)}`)],
        note: "C₁V₁ = C₂V₂. Use the same units on both sides (e.g. mol/L and mL). Leave the one you want blank.",
      };
    },
  },
  "calculators.ph": {
    fields: [seg("kind", "I know", [["ph", "pH"], ["poh", "pOH"], ["h", "[H⁺]"], ["oh", "[OH⁻]"]], "h"), hinted(numF("x", "Value", "0.001"), "Concentrations in mol/L; 1e-3 means 0.001.")],
    compute: (v) => {
      const x = num(v.x);
      const kind = (["ph", "poh", "h", "oh"].includes(v.kind) ? v.kind : "h") as "ph" | "poh" | "h" | "oh";
      if (!ok(x) || ((kind === "h" || kind === "oh") && x <= 0)) return null;
      const a = acidity(kind, x);
      return {
        stats: [q("pH", a.ph, undefined, true), q("pOH", a.poh), q("[H⁺]", a.h, "mol/L"), q("[OH⁻]", a.oh, "mol/L"), t("Nature", a.nature)],
        note: "pH = −log₁₀[H⁺], pH + pOH = 14 at 25 °C. For a strong acid, [H⁺] = molarity × protons released.",
      };
    },
  },
  "calculators.ideal-gas": {
    fields: [numF("p", "Pressure (P)", "101.325", { suffix: "kPa" }), numF("v", "Volume (V)", "", { suffix: "L" }), numF("n", "Amount (n)", "1", { suffix: "mol" }), numF("t", "Temperature (T)", "0", { suffix: "°C" })],
    compute: (v) => {
      const f = filled(v, ["p", "v", "n", "t"], 3);
      if (!f || isErr(f)) return f;
      const r = idealGas({ p: f.p * 1000, v: f.v / 1000, n: f.n, t: f.t + 273.15 });
      if (!r || !pos(r.p, r.v, r.n, r.t)) return { error: "These values give a non-physical answer (temperature must be above −273.15 °C)" };
      const solved = (k: string) => !Number.isFinite(f[k]);
      return {
        stats: [q("Pressure", r.p / 1000, "kPa", solved("p")), q("Volume", r.v * 1000, "L", solved("v")), q("Amount", r.n, "mol", solved("n")), q("Temperature", r.t - 273.15, "°C", solved("t")), q("Pressure", r.p / 101_325, "atm"), q("Temperature", r.t, "K")],
        note: "PV = nRT, R = 8.314 J/(mol·K). Leave the one you want blank. Real gases deviate at high pressure or low temperature.",
      };
    },
  },
  "calculators.gas-laws": {
    fields: [numF("p1", "P₁", "100"), numF("v1", "V₁", "2"), numF("t1", "T₁ (°C)", "27"), numF("p2", "P₂", "200"), numF("v2", "V₂", ""), numF("t2", "T₂ (°C)", "27")],
    compute: (v) => {
      const ids = ["p1", "v1", "t1", "p2", "v2", "t2"];
      const f = filled(v, ids, 5);
      if (!f || isErr(f)) return f;
      const r = combinedGas(ids.map((k) => (k.startsWith("t") ? f[k] + 273.15 : f[k])));
      if (!r) return { error: "These values give a non-physical answer" };
      const lab = ["P₁", "V₁", "T₁ (°C)", "P₂", "V₂", "T₂ (°C)"];
      const missing = ids.findIndex((k) => !Number.isFinite(f[k]));
      const out = r.map((x, i) => (i % 3 === 2 ? x - 273.15 : x));
      return {
        stats: [q(lab[missing], out[missing], undefined, true), ...out.map((x, i) => q(lab[i], x)).filter((_, i) => i !== missing)],
        note: "P₁V₁/T₁ = P₂V₂/T₂ with T in kelvin. Equal T: Boyle's law. Equal P: Charles's law. Equal V: Gay-Lussac's law. Use the same pressure and volume units on both sides.",
      };
    },
  },
  "calculators.balance-equation": {
    fields: [hinted(textF("eq", "Unbalanced equation", "KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2", "C3H8 + O2 -> CO2 + H2O"), "Use -> or = between the sides and + between compounds. Ions: Fe^3+, MnO4^-.")],
    compute: (v) => {
      if (!v.eq?.trim()) return null;
      const r = balanceEquation(v.eq);
      if ("error" in r) return { error: r.error };
      const names = [...r.left, ...r.right];
      return {
        stats: [t("Balanced equation", r.text, true, true)],
        table: { caption: "Coefficients", head: ["Compound", "Side", "Coefficient", "Molar mass (g/mol)"], rows: names.map((nm, i) => [nm, i < r.left.length ? "Reactant" : "Product", r.coef[i], molarMass(nm)?.total.toFixed(3) ?? "—"]) },
        note: "Solved exactly from conservation of every element (and charge), giving the smallest whole-number coefficients.",
      };
    },
  },
};
