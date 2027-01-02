/**
 * Wave 3 engineering tools: civil, mechanical, electrical and computer-science calculators.
 * Merged into CALC_CONFIGS by ./calculators.ts. Engine: src/engines/calc/engineering.ts.
 */
import {
  adler32, awgDiameter, awgFromArea, awgLabel, barWeightPerM, beam, beltLength, concreteMix, COPPER_RESISTIVITY, crc, e12Above,
  EXPANSION, FLUIDS, fromIeeeHex, fromTwos, hammingDecode, hammingEncode, ieee754, minimize, NOMINAL_MIX, parseBool, pfCorrection,
  pipeLoss, powerFromTorque, powerTriangle, reynolds, sectionProps, timer555Astable, timer555Mono, truthTable, twosComplement,
  type BeamCase, type Section,
} from "@/engines/calc/engineering";
import { num, type FieldDef, type Values } from "../parts/fields";
import type { CalcConfig, CalcStat } from "../templates/calc-types";
import { sci } from "./science";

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
const text = (id: string, label: string, def: string, placeholder?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder, mono: true });
const showIf = (f: FieldDef, when: (v: Values) => boolean): FieldDef => ({ ...f, show: when });

const q = (label: string, value: number, unit?: string, big = false): CalcStat => ({ label, value: sci(value, 5), unit, big });
const t = (label: string, value: string, big = false, copy = false): CalcStat => ({ label, value, big, copy });
const group4 = (bits: string) => bits.replace(/(?=(?:.{4})+$)/g, " ").trim();
const hex = (n: number, digits: number) => `0x${n.toString(16).toUpperCase().padStart(digits, "0")}`;

/** Engineering prefixes: 0.0047 → "4.7 m". */
function eng(x: number, unit: string) {
  if (!Number.isFinite(x)) return "—";
  if (x === 0) return `0 ${unit}`;
  const prefixes: [number, string][] = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"]];
  const a = Math.abs(x);
  const [m, p] = prefixes.find(([m]) => a >= m * 0.9999) ?? prefixes[prefixes.length - 1];
  return `${sci(x / m, 4)} ${p}${unit}`;
}
const UNIT_L: [string, string][] = [["1e-6", "µH"], ["1e-3", "mH"], ["1", "H"]];
const UNIT_C: [string, string][] = [["1e-12", "pF"], ["1e-9", "nF"], ["1e-6", "µF"], ["1", "F"]];

const ROUGHNESS: [string, string][] = [["0.0015", "PVC / copper (0.0015 mm)"], ["0.045", "Commercial steel (0.045 mm)"], ["0.15", "Galvanised iron (0.15 mm)"], ["0.26", "Cast iron (0.26 mm)"], ["1", "Concrete (1 mm)"]];
const fluidOptions: [string, string][] = [...FLUIDS.map(([id, name]) => [id, name] as [string, string]), ["custom", "Custom"]];
function fluid(v: Values): [number, number] | null {
  if (v.fluid === "custom") {
    const [rho, mu] = [num(v.rho), num(v.mu)];
    return pos(rho, mu) ? [rho, mu / 1000] : null;
  }
  const f = FLUIDS.find(([id]) => id === v.fluid) ?? FLUIDS[0];
  return [f[2], f[3]];
}
const customFluid = (when = (v: Values) => v.fluid === "custom"): FieldDef[] => [showIf(numF("rho", "Density", "1000", { suffix: "kg/m³", min: 0 }), when), showIf(numF("mu", "Dynamic viscosity", "1", { suffix: "mPa·s", min: 0 }), when)];

const IEC_SIZES = [0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
const AWG_OPTIONS: [string, string][] = Array.from({ length: 44 }, (_, i) => i - 3).map((n) => [String(n), `AWG ${awgLabel(n)}`]);

function parseBytes(input: string, mode: string): Uint8Array | { error: string } {
  if (mode !== "hex") return new TextEncoder().encode(input);
  const h = input.replace(/0x/gi, "").replace(/[\s,:-]/g, "");
  if (!/^[0-9a-f]*$/i.test(h) || h.length % 2) return { error: "Hex needs pairs of 0–9 / A–F digits, such as 31 32 33" };
  return new Uint8Array(h.match(/../g)?.map((b) => parseInt(b, 16)) ?? []);
}

export const CALC_CONFIGS_ENGINEERING: Record<string, CalcConfig> = {
  // ------------------------------------------------------------ civil
  "calculators.concrete-mix": {
    fields: [
      seg("mode", "Quantity from", [["dims", "Dimensions"], ["vol", "Volume"]]),
      showIf(numF("l", "Length", "5", { suffix: "m", min: 0 }), (v) => v.mode !== "vol"), showIf(numF("w", "Width", "4", { suffix: "m", min: 0 }), (v) => v.mode !== "vol"),
      showIf(numF("d", "Thickness / depth", "0.15", { suffix: "m", min: 0 }), (v) => v.mode !== "vol"), showIf(numF("vol", "Wet volume", "3", { suffix: "m³", min: 0 }), (v) => v.mode === "vol"),
      select("grade", "Grade (nominal mix)", Object.entries(NOMINAL_MIX).map(([k, [label]]) => [k, label]), "M20"),
      hinted(numF("wc", "Water–cement ratio", "0.5", { min: 0.3, max: 0.7 }), "0.45–0.55 is typical for reinforced concrete."),
    ],
    compute: (v) => {
      const vol = v.mode === "vol" ? num(v.vol) : num(v.l) * num(v.w) * num(v.d);
      const wc = num(v.wc);
      if (!pos(vol) || !pos(wc)) return null;
      const [, c, s, a] = NOMINAL_MIX[v.grade] ?? NOMINAL_MIX.M20;
      const m = concreteMix(vol, c, s, a, wc);
      return {
        stats: [q("Cement", Math.ceil(m.bags * 10) / 10, "bags (50 kg)", true), q("Cement", m.cementKg, "kg"), q("Sand", m.sand, "m³", true), q("Coarse aggregate", m.aggregate, "m³", true), q("Water", m.water, "litres"), q("Wet volume", vol, "m³"), q("Dry volume (× 1.54)", m.dry, "m³")],
        table: { caption: "Approximate weights", head: ["Material", "Volume (m³)", "Weight (tonnes)", "Volume (cft)"], rows: [["Sand", sci(m.sand, 4), sci(m.sand * 1.6, 4), sci(m.sand * 35.3147, 4)], ["Aggregate", sci(m.aggregate, 4), sci(m.aggregate * 1.5, 4), sci(m.aggregate * 35.3147, 4)]] },
        note: "Nominal mix by volume (IS 456): dry volume = wet × 1.54 for voids and bulking; cement 1440 kg/m³. For M25 and above, design mixes from a lab are recommended. Add 5–10% for wastage.",
      };
    },
  },
  "calculators.steel-weight": {
    fields: [
      seg("shape", "Shape", [["bar", "Round bar (rebar)"], ["plate", "Plate / flat"]]),
      showIf(select("d", "Bar diameter", ["6", "8", "10", "12", "16", "20", "25", "28", "32", "36", "40"].map((d) => [d, `${d} mm`]), "12"), (v) => v.shape !== "plate"),
      showIf(numF("len", "Length per bar", "12", { suffix: "m", min: 0 }), (v) => v.shape !== "plate"), showIf(numF("n", "Number of bars", "10", { min: 1, step: 1 }), (v) => v.shape !== "plate"),
      showIf(numF("pl", "Length", "2000", { suffix: "mm", min: 0 }), (v) => v.shape === "plate"), showIf(numF("pw", "Width", "1000", { suffix: "mm", min: 0 }), (v) => v.shape === "plate"),
      showIf(numF("pt", "Thickness", "10", { suffix: "mm", min: 0 }), (v) => v.shape === "plate"),
    ],
    compute: (v) => {
      if (v.shape === "plate") {
        const [l, w, th] = [num(v.pl), num(v.pw), num(v.pt)];
        if (!pos(l, w, th)) return null;
        const kg = (l * w * th * 7850) / 1e9;
        return { stats: [q("Weight", kg, "kg", true), q("Weight per m²", th * 7.85, "kg/m²")], note: "Steel density 7850 kg/m³." };
      }
      const [d, len, n] = [Number(v.d), num(v.len), num(v.n)];
      if (!pos(d, len, n)) return null;
      const perM = barWeightPerM(d);
      return {
        stats: [q("Total weight", perM * len * n, "kg", true), q("Weight per metre", perM, "kg/m"), q("Weight per bar", perM * len, "kg"), q("Total length", len * n, "m")],
        table: { caption: "Unit weights", head: ["Diameter", "kg/m", "kg per 12 m bar"], rows: [8, 10, 12, 16, 20, 25, 32].map((x) => [`${x} mm`, sci(barWeightPerM(x), 4), sci(barWeightPerM(x) * 12, 4)]) },
        note: "Weight per metre = d² ÷ 162 (d in mm), from a steel density of 7850 kg/m³.",
      };
    },
  },
  "calculators.beam-deflection": {
    fields: [
      select("case", "Beam and load", [["ss-point", "Simply supported, point load at centre"], ["ss-udl", "Simply supported, uniform load"], ["cant-point", "Cantilever, point load at free end"], ["cant-udl", "Cantilever, uniform load"]]),
      numF("load", "Load", "20", { min: 0 }), showIf(numF("span", "Span", "4", { suffix: "m", min: 0 }), () => true),
      numF("e", "Young's modulus (E)", "200", { suffix: "GPa", min: 0 }), hinted(numF("i", "Moment of inertia (I)", "8603.6", { suffix: "cm⁴", min: 0 }), "From a steel table or the Moment of Inertia calculator. 8603.6 cm⁴ is ISMB 300."),
      hinted(numF("lim", "Allowable deflection: span ÷", "325", { min: 1 }), "Typical limits: span/250 to span/360."),
    ],
    compute: (v) => {
      const [load, L, E, I, lim] = [num(v.load), num(v.span), num(v.e), num(v.i), num(v.lim)];
      if (!pos(L, E, I) || !ok(load) || load < 0) return null;
      const kind = v.case as BeamCase;
      const udl = kind.endsWith("udl");
      const r = beam(kind, load * 1000, L, E * 1e9, I * 1e-8);
      const dmm = r.deflection * 1000;
      const allowed = pos(lim) ? (L * 1000) / lim : NaN;
      return {
        stats: [q("Maximum deflection", dmm, "mm", true), q("Maximum bending moment", r.moment / 1000, "kN·m", true), q("Maximum shear force", r.shear / 1000, "kN"), t("Deflection ratio", dmm > 0 ? `span / ${sci((L * 1000) / dmm, 4)}` : "—"), ...(ok(allowed) ? [{ label: `Limit (span/${lim})`, value: `${sci(allowed, 4)} mm: ${dmm <= allowed ? "OK" : "exceeds"}`, tone: dmm <= allowed ? "good" : "bad" } as CalcStat] : []), t("Support reactions", kind.startsWith("ss") ? `${sci(r.reactions[0] / 1000, 4)} kN each` : `${sci(r.reactions[0] / 1000, 4)} kN at the fixed end`)],
        note: `Load is in ${udl ? "kN per metre" : "kN"}. Formulas: ${({ "ss-point": "δ = PL³/48EI, M = PL/4", "ss-udl": "δ = 5wL⁴/384EI, M = wL²/8", "cant-point": "δ = PL³/3EI, M = PL", "cant-udl": "δ = wL⁴/8EI, M = wL²/2" } as Record<BeamCase, string>)[kind]}. Self-weight is not added. Elastic beam theory only: a structural engineer must check real designs.`,
      };
    },
  },
  // ------------------------------------------------------------ mechanical
  "calculators.torque-power": {
    fields: [hinted(numF("p", "Power", "", { suffix: "kW", min: 0 }), "Leave one of the three blank to solve for it."), numF("tq", "Torque", "100", { suffix: "N·m", min: 0 }), numF("rpm", "Speed", "1500", { suffix: "rpm", min: 0 })],
    compute: (v) => {
      let [p, tq, n] = [num(v.p), num(v.tq), num(v.rpm)];
      const blanks = [p, tq, n].filter((x) => !Number.isFinite(x)).length;
      if (blanks > 1) return null;
      if (!ok(p)) p = powerFromTorque(tq, n) / 1000;
      else if (!ok(tq)) tq = n > 0 ? (p * 1000 * 60) / (2 * Math.PI * n) : NaN;
      else if (!ok(n)) n = tq > 0 ? (p * 1000 * 60) / (2 * Math.PI * tq) : NaN;
      if (!ok(p, tq, n)) return { error: "Can't solve with a zero value" };
      return {
        stats: [q("Power", p, "kW", true), q("Torque", tq, "N·m", true), q("Speed", n, "rpm", true), q("Power", p * 1.34102, "hp"), q("Power", p * 1.35962, "PS (metric hp)"), q("Torque", tq * 0.737562, "lb·ft"), q("Angular speed", (2 * Math.PI * n) / 60, "rad/s")],
        note: "P = 2πNT/60 (P in W, N in rpm, T in N·m).",
      };
    },
  },
  "calculators.gear-ratio": {
    fields: [numF("z1", "Driver gear teeth", "20", { min: 1, step: 1 }), numF("z2", "Driven gear teeth", "60", { min: 1, step: 1 }), numF("rpm", "Input speed", "1500", { suffix: "rpm", min: 0 }), numF("tq", "Input torque", "50", { suffix: "N·m", min: 0 }), numF("eff", "Efficiency", "98", { suffix: "%", min: 1, max: 100 })],
    compute: (v) => {
      const [z1, z2, n, tq, eff] = [num(v.z1), num(v.z2), num(v.rpm), num(v.tq), num(v.eff)];
      if (!pos(z1, z2)) return null;
      const ratio = z2 / z1;
      const e = ok(eff) ? eff / 100 : 1;
      return {
        stats: [t("Gear ratio", `${sci(ratio, 5)} : 1`, true), t("Type", ratio > 1 ? "Reduction: slower, more torque" : ratio < 1 ? "Overdrive: faster, less torque" : "1 : 1"), ...(ok(n) ? [q("Output speed", n / ratio, "rpm", true)] : []), ...(ok(tq) ? [q("Output torque", tq * ratio * e, "N·m", true)] : []), ...(ok(n, tq) ? [q("Output power", (powerFromTorque(tq * ratio * e, n / ratio)) / 1000, "kW")] : [])],
        note: "Ratio = driven ÷ driver teeth. Speed divides by the ratio and torque multiplies by it (less losses). For a gear train, multiply the ratios of each stage.",
      };
    },
  },
  "calculators.belt-length": {
    fields: [numF("d1", "Driver pulley diameter", "100", { suffix: "mm", min: 0 }), numF("d2", "Driven pulley diameter", "250", { suffix: "mm", min: 0 }), numF("c", "Centre distance", "600", { suffix: "mm", min: 0 }), seg("type", "Belt", [["open", "Open"], ["crossed", "Crossed"]]), hinted(numF("rpm", "Driver speed (optional)", "1440", { suffix: "rpm", min: 0 }), "For the driven speed and belt speed.")],
    compute: (v) => {
      const [d1, d2, c, n] = [num(v.d1), num(v.d2), num(v.c), num(v.rpm)];
      if (!pos(d1, d2, c)) return null;
      const crossed = v.type === "crossed";
      if (!crossed && c <= Math.abs(d1 - d2) / 2) return { error: "The centre distance is too short for these pulleys" };
      const L = beltLength(d1, d2, c, crossed);
      const wrap = crossed ? 180 + (2 * Math.asin((d1 + d2) / (2 * c)) * 180) / Math.PI : 180 - (2 * Math.asin(Math.abs(d2 - d1) / (2 * c)) * 180) / Math.PI;
      return {
        stats: [q("Belt length", L, "mm", true), q("Wrap angle on smaller pulley", Number.isFinite(wrap) ? wrap : NaN, "°"), t("Speed ratio", `${sci(d2 / d1, 4)} : 1`), ...(ok(n) ? [q("Driven speed", (n * d1) / d2, "rpm", true), q("Belt speed", (Math.PI * d1 * n) / 60000, "m/s")] : [])],
        note: crossed ? "Crossed belt: L = 2C + π(D + d)/2 + (D + d)²/4C. The pulleys turn in opposite directions." : "Open belt: L = 2C + π(D + d)/2 + (D − d)²/4C. Belt slip (1–3%) is ignored.",
      };
    },
  },
  "calculators.stress-strain": {
    fields: [numF("f", "Axial force", "50", { suffix: "kN" }), seg("am", "Cross-section", [["d", "Round (diameter)"], ["a", "Area"]]), showIf(numF("d", "Diameter", "20", { suffix: "mm", min: 0 }), (v) => v.am !== "a"), showIf(numF("a", "Area", "314.16", { suffix: "mm²", min: 0 }), (v) => v.am === "a"), numF("l0", "Original length", "200", { suffix: "mm", min: 0 }), hinted(numF("dl", "Change in length", "0.16", { suffix: "mm" }), "Optional: gives strain and Young's modulus."), hinted(numF("fy", "Yield strength", "250", { suffix: "MPa", min: 0 }), "Optional: gives the factor of safety. 250 MPa is mild steel.")],
    compute: (v) => {
      const area = v.am === "a" ? num(v.a) : (Math.PI * num(v.d) ** 2) / 4;
      const [f, l0, dl, fy] = [num(v.f), num(v.l0), num(v.dl), num(v.fy)];
      if (!pos(area) || !ok(f)) return null;
      const stress = (f * 1000) / area;
      const strain = ok(dl) && pos(l0) ? dl / l0 : NaN;
      return {
        stats: [q("Stress", stress, "MPa (N/mm²)", true), ...(ok(strain) ? [q("Strain", strain), q("Strain", strain * 1e6, "µε")] : []), ...(ok(strain) && strain !== 0 ? [q("Young's modulus", stress / strain / 1000, "GPa", true)] : []), ...(pos(fy) && stress !== 0 ? [{ label: "Factor of safety", value: sci(fy / Math.abs(stress), 4), tone: fy / Math.abs(stress) >= 1.5 ? "good" : fy / Math.abs(stress) >= 1 ? "warn" : "bad" } as CalcStat] : []), q("Area", area, "mm²")],
        note: "σ = F/A, ε = ΔL/L₀, E = σ/ε. Valid in the elastic range only. Typical E: steel 200 GPa, aluminium 69 GPa, copper 117 GPa.",
      };
    },
  },
  "calculators.reynolds-number": {
    fields: [select("fluid", "Fluid", fluidOptions), ...customFluid(), numF("v", "Flow velocity", "1.5", { suffix: "m/s", min: 0 }), numF("d", "Pipe diameter (or length scale)", "50", { suffix: "mm", min: 0 })],
    compute: (v) => {
      const f = fluid(v);
      const [vel, d] = [num(v.v), num(v.d)];
      if (!f || !pos(vel, d)) return null;
      const re = reynolds(f[0], vel, d / 1000, f[1]);
      const regime = re < 2300 ? "Laminar" : re < 4000 ? "Transitional" : "Turbulent";
      return { stats: [q("Reynolds number", re, undefined, true), { label: "Flow regime (pipe)", value: regime, tone: re < 2300 ? "good" : re < 4000 ? "warn" : undefined }, q("Kinematic viscosity", (f[1] / f[0]) * 1e6, "mm²/s (cSt)")], note: "Re = ρvD/μ. In pipes, flow is laminar below about 2300 and turbulent above about 4000." };
    },
  },
  "calculators.pipe-pressure-loss": {
    fields: [select("fluid", "Fluid", fluidOptions), ...customFluid(), numF("q", "Flow rate", "2", { suffix: "L/s", min: 0 }), numF("d", "Inside diameter", "50", { suffix: "mm", min: 0 }), numF("l", "Pipe length", "100", { suffix: "m", min: 0 }), select("e", "Pipe material (roughness)", ROUGHNESS, "0.045")],
    compute: (v) => {
      const f = fluid(v);
      const [qv, d, l, e] = [num(v.q), num(v.d), num(v.l), Number(v.e)];
      if (!f || !pos(qv, d, l)) return null;
      const r = pipeLoss(qv / 1000, d / 1000, l, e / 1000, f[0], f[1]);
      return {
        stats: [q("Pressure drop", r.pressure / 1000, "kPa", true), q("Pressure drop", r.pressure / 1e5, "bar"), q("Head loss", r.head, "m", true), q("Velocity", r.v, "m/s"), q("Reynolds number", r.re), q("Friction factor (Darcy)", r.f), t("Regime", r.re < 2300 ? "Laminar" : r.re < 4000 ? "Transitional (estimate)" : "Turbulent")],
        note: "Darcy–Weisbach hf = f(L/D)(v²/2g), with f from Swamee–Jain (turbulent) or 64/Re (laminar). Fittings and valves add minor losses not included here.",
      };
    },
  },
  "calculators.thermal-expansion": {
    fields: [select("m", "Material", [...EXPANSION.map(([id, name, a]) => [id, `${name} (${sci(a * 1e6, 3)} × 10⁻⁶/K)`] as [string, string]), ["custom", "Custom coefficient"]]), showIf(numF("a", "Coefficient α", "12", { suffix: "× 10⁻⁶ /K" }), (v) => v.m === "custom"), numF("l", "Original length", "10", { suffix: "m", min: 0 }), numF("t1", "Initial temperature", "20", { suffix: "°C" }), numF("t2", "Final temperature", "60", { suffix: "°C" })],
    compute: (v) => {
      const alpha = v.m === "custom" ? num(v.a) * 1e-6 : (EXPANSION.find(([id]) => id === v.m) ?? EXPANSION[0])[2];
      const [l, t1, t2] = [num(v.l), num(v.t1), num(v.t2)];
      if (!ok(alpha) || !pos(l) || !ok(t1, t2)) return null;
      const dl = alpha * l * (t2 - t1);
      return { stats: [q("Change in length", dl * 1000, "mm", true), q("Final length", l + dl, "m"), q("Temperature change", t2 - t1, "K"), q("Volume change (≈ 3α)", 3 * alpha * (t2 - t1) * 100, "%")], note: "ΔL = α L ΔT. A restrained part builds stress instead: σ = E α ΔT (about 2.4 MPa per K for steel)." };
    },
  },
  "calculators.moment-of-inertia": {
    fields: [
      select("s", "Section", [["rect", "Rectangle"], ["circle", "Solid circle"], ["hollow-circle", "Hollow circle (tube)"], ["i-section", "I-section (symmetric)"]]),
      showIf(numF("b", "Width (b)", "100", { suffix: "mm", min: 0 }), (v) => v.s === "rect"), showIf(numF("h", "Height (h)", "200", { suffix: "mm", min: 0 }), (v) => v.s === "rect"),
      showIf(numF("D", "Outer diameter", "100", { suffix: "mm", min: 0 }), (v) => v.s === "circle" || v.s === "hollow-circle"), showIf(numF("di", "Inner diameter", "80", { suffix: "mm", min: 0 }), (v) => v.s === "hollow-circle"),
      showIf(numF("B", "Flange width", "140", { suffix: "mm", min: 0 }), (v) => v.s === "i-section"), showIf(numF("H", "Overall depth", "300", { suffix: "mm", min: 0 }), (v) => v.s === "i-section"),
      showIf(numF("tf", "Flange thickness", "12.4", { suffix: "mm", min: 0 }), (v) => v.s === "i-section"), showIf(numF("tw", "Web thickness", "7.5", { suffix: "mm", min: 0 }), (v) => v.s === "i-section"),
    ],
    compute: (v) => {
      const s = v.s as Section;
      const dims = s === "rect" ? [num(v.b), num(v.h)] : s === "circle" ? [num(v.D)] : s === "hollow-circle" ? [num(v.D), num(v.di)] : [num(v.B), num(v.H), num(v.tf), num(v.tw)];
      if (!pos(...dims)) return null;
      if (s === "hollow-circle" && dims[1] >= dims[0]) return { error: "The inner diameter must be smaller than the outer" };
      if (s === "i-section" && (2 * dims[2] >= dims[1] || dims[3] >= dims[0])) return { error: "Flanges and web don't fit inside the overall size" };
      const r = sectionProps(s, dims);
      return {
        stats: [q("Iₓₓ (about horizontal axis)", r.Ix / 1e4, "cm⁴", true), q("Iᵧᵧ (about vertical axis)", r.Iy / 1e4, "cm⁴", true), q("Area", r.A, "mm²"), q("Section modulus Zₓₓ", r.Zx / 1e3, "cm³"), q("Section modulus Zᵧᵧ", r.Zy / 1e3, "cm³"), q("Radius of gyration rₓ", r.rx, "mm"), q("Radius of gyration rᵧ", r.ry, "mm"), q("Iₓₓ", r.Ix, "mm⁴")],
        note: "Second moment of area about the centroid. Rectangle: bh³/12; circle: πD⁴/64. Bending stress σ = M/Z. I-section ignores root fillets, so steel-table values are slightly higher.",
      };
    },
  },
  // ------------------------------------------------------------ electrical
  "calculators.voltage-divider": {
    fields: [seg("mode", "Find", [["vout", "Output voltage"], ["r2", "R2 for a target output"]]), numF("vin", "Input voltage", "12", { suffix: "V" }), numF("r1", "R1 (top)", "10000", { suffix: "Ω", min: 0 }), showIf(numF("r2", "R2 (bottom)", "4700", { suffix: "Ω", min: 0 }), (v) => v.mode !== "r2"), showIf(numF("vout", "Target output", "3.3", { suffix: "V" }), (v) => v.mode === "r2"), hinted(numF("load", "Load resistance (optional)", "", { suffix: "Ω", min: 0 }), "A load across R2 lowers the output.")],
    compute: (v) => {
      const [vin, r1, load] = [num(v.vin), num(v.r1), num(v.load)];
      if (!ok(vin) || !pos(r1)) return null;
      let r2 = num(v.r2);
      const extra: CalcStat[] = [];
      if (v.mode === "r2") {
        const vo = num(v.vout);
        if (!ok(vo)) return null;
        if (vo <= 0 || vo >= vin) return { error: "The target must be between 0 and the input voltage" };
        r2 = (r1 * vo) / (vin - vo);
        const std = e12Above(r2);
        extra.push(q("R2 needed", r2, "Ω", true), t("Nearest E12 value (at or above)", eng(std, "Ω")), q("Output with that E12 value", (vin * std) / (r1 + std), "V"));
      }
      if (!pos(r2)) return null;
      const eff = pos(load) ? (r2 * load) / (r2 + load) : r2;
      const vout = (vin * eff) / (r1 + eff);
      const i = vin / (r1 + eff);
      return { stats: [...extra, q(pos(load) ? "Output voltage (loaded)" : "Output voltage", vout, "V", v.mode !== "r2"), ...(pos(load) ? [q("Output with no load", (vin * r2) / (r1 + r2), "V")] : []), t("Current through R1", eng(i, "A")), t("Power in R1", eng(i * i * r1, "W")), t("Power in R2", eng((vout * vout) / r2, "W")), q("Ratio Vout/Vin", vout / vin)], note: "Vout = Vin × R2 / (R1 + R2). Keep the load at least 10× R2, or buffer the output." };
    },
  },
  "calculators.led-resistor": {
    fields: [numF("vs", "Supply voltage", "5", { suffix: "V", min: 0 }), select("led", "LED colour (typical forward voltage)", [["1.8", "Red (1.8 V)"], ["2.0", "Orange / yellow (2.0 V)"], ["2.2", "Yellow-green (2.2 V)"], ["3.0", "Green, blue, white (3.0 V)"], ["3.3", "Bright blue / white (3.3 V)"], ["1.5", "Infrared (1.5 V)"], ["custom", "Custom"]], "2.0"), showIf(numF("vf", "Forward voltage", "2.1", { suffix: "V", min: 0 }), (v) => v.led === "custom"), numF("ma", "LED current", "20", { suffix: "mA", min: 0 }), numF("n", "LEDs in series", "1", { min: 1, step: 1 })],
    compute: (v) => {
      const vf = v.led === "custom" ? num(v.vf) : Number(v.led);
      const [vs, ma, n] = [num(v.vs), num(v.ma), num(v.n)];
      if (!pos(vs, ma, n) || !ok(vf)) return null;
      const drop = vs - vf * n;
      if (drop <= 0) return { error: `The supply (${vs} V) must be higher than the LED voltage (${sci(vf * n)} V)` };
      const r = drop / (ma / 1000);
      const std = e12Above(r);
      const iStd = drop / std;
      const p = iStd * iStd * std;
      const rating = [0.125, 0.25, 0.5, 1, 2, 5].find((w) => w >= p * 2) ?? 10;
      return {
        stats: [t("Resistor", eng(r, "Ω"), true), t("Nearest standard (E12, at or above)", eng(std, "Ω"), true), q("Actual current", iStd * 1000, "mA"), t("Power in resistor", eng(p, "W")), t("Use a resistor rated at least", rating < 1 ? `${["1/8", "1/4", "1/2"][[0.125, 0.25, 0.5].indexOf(rating)]} W` : `${rating} W`), q("Efficiency (LED power ÷ total)", ((vf * n) / vs) * 100, "%")],
        note: "R = (Vsupply − n × Vf) ÷ I. Use the forward voltage from your LED's datasheet. For parallel strings, give each string its own resistor.",
      };
    },
  },
  "calculators.rc-time-constant": {
    fields: [seg("type", "Circuit", [["rc", "RC"], ["rl", "RL"]]), numF("r", "Resistance", "10000", { suffix: "Ω", min: 0 }), showIf(numF("c", "Capacitance", "100", { min: 0 }), (v) => v.type !== "rl"), showIf(select("cu", "Unit", UNIT_C, "1e-6"), (v) => v.type !== "rl"), showIf(numF("l", "Inductance", "10", { min: 0 }), (v) => v.type === "rl"), showIf(select("lu", "Unit", UNIT_L, "1e-3"), (v) => v.type === "rl"), hinted(numF("vs", "Supply voltage (optional)", "5", { suffix: "V" }), "For the voltage or current at each step.")],
    compute: (v) => {
      const r = num(v.r);
      const tau = v.type === "rl" ? (num(v.l) * Number(v.lu)) / r : r * num(v.c) * Number(v.cu);
      if (!pos(r, tau)) return null;
      const vs = num(v.vs);
      return {
        stats: [t("Time constant τ", eng(tau, "s"), true), t("Settling time (5τ, 99.3%)", eng(5 * tau, "s")), t("Cutoff frequency 1/(2πτ)", eng(1 / (2 * Math.PI * tau), "Hz")), t("Rise time (10–90%)", eng(2.197 * tau, "s"))],
        table: { caption: v.type === "rl" ? "Current rise" : "Capacitor charging", head: ["Time", "% of final", ...(ok(vs) ? [v.type === "rl" ? "Current" : "Voltage"] : []), "% when discharging"], rows: [0.5, 1, 2, 3, 4, 5].map((k) => { const f = 1 - Math.exp(-k); return [`${k}τ = ${eng(k * tau, "s")}`, `${sci(f * 100, 4)}%`, ...(ok(vs) ? [v.type === "rl" ? eng((vs / r) * f, "A") : eng(vs * f, "V")] : []), `${sci((1 - f) * 100, 4)}%`]; }) },
        note: v.type === "rl" ? "τ = L/R. The current reaches 63.2% of V/R after one time constant." : "τ = RC. The capacitor reaches 63.2% of the supply after one time constant and is treated as fully charged after 5τ.",
      };
    },
  },
  "calculators.lc-resonance": {
    fields: [numF("l", "Inductance", "10", { min: 0 }), select("lu", "Unit", UNIT_L, "1e-6"), numF("c", "Capacitance", "100", { min: 0 }), select("cu", "Unit", UNIT_C, "1e-12"), hinted(numF("f", "Reactance at frequency (optional)", "", { suffix: "Hz", min: 0 }), "Gives XL and XC at another frequency.")],
    compute: (v) => {
      const L = num(v.l) * Number(v.lu), C = num(v.c) * Number(v.cu), f = num(v.f);
      if (!pos(L, C)) return null;
      const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
      return {
        stats: [t("Resonant frequency f₀", eng(f0, "Hz"), true), t("Angular frequency ω₀", eng(2 * Math.PI * f0, "rad/s")), t("Reactance at f₀ (XL = XC)", eng(Math.sqrt(L / C), "Ω")), t("Period", eng(1 / f0, "s")), t("Wavelength in free space", eng(299792458 / f0, "m")), ...(pos(f) ? [t(`XL at ${eng(f, "Hz")}`, eng(2 * Math.PI * f * L, "Ω")), t(`XC at ${eng(f, "Hz")}`, eng(1 / (2 * Math.PI * f * C), "Ω"))] : [])],
        note: "f₀ = 1 / (2π√(LC)); XL = 2πfL; XC = 1/(2πfC). At resonance a series LC circuit has minimum impedance and a parallel one maximum.",
      };
    },
  },
  "calculators.power-factor": {
    fields: [numF("kw", "Real power", "100", { suffix: "kW", min: 0 }), numF("pf1", "Present power factor", "0.75", { min: 0.01, max: 1 }), numF("pf2", "Target power factor", "0.95", { min: 0.01, max: 1 }), seg("ph", "Supply", [["3", "Three-phase"], ["1", "Single-phase"]]), numF("v", "Line voltage", "415", { suffix: "V", min: 0 }), select("hz", "Frequency", [["50", "50 Hz"], ["60", "60 Hz"]])],
    compute: (v) => {
      const [kw, pf1, pf2, volts, hz] = [num(v.kw), num(v.pf1), num(v.pf2), num(v.v), Number(v.hz)];
      if (!pos(kw, pf1, pf2) || pf1 > 1 || pf2 > 1) return null;
      const before = powerTriangle(kw, pf1), after = powerTriangle(kw, pf2);
      const qc = pfCorrection(kw, pf1, pf2);
      const three = v.ph === "3";
      const amps = (kva: number) => (pos(volts) ? (kva * 1000) / (three ? Math.sqrt(3) * volts : volts) : NaN);
      const w = 2 * Math.PI * hz;
      const cap = pos(volts) && qc > 0 ? (three ? (qc * 1000) / (3 * w * volts * volts) : (qc * 1000) / (w * volts * volts)) : NaN;
      return {
        stats: [q("Capacitor bank needed", Math.max(qc, 0), "kVAR", true), ...(ok(cap) ? [q(three ? "Capacitance per phase (delta)" : "Capacitance", cap * 1e6, "µF")] : []), q("Apparent power before → after", before.kva, `→ ${sci(after.kva, 5)} kVA`), q("Reactive power before", before.kvar, "kVAR"), ...(pos(volts) ? [q("Line current before", amps(before.kva), "A"), q("Line current after", amps(after.kva), "A", true)] : []), q("Current reduction", (1 - pf1 / pf2) * 100, "%"), q("Phase angle before", before.angle, "°")],
        note: pf2 <= pf1 ? "The target is not higher than the present power factor, so no correction is needed." : "Qc = P (tan φ₁ − tan φ₂). Lower current means smaller cables and lower losses; many utilities charge for power factor below 0.9 or 0.95.",
      };
    },
  },
  "calculators.three-phase-power": {
    fields: [seg("mode", "Find", [["p", "Power from current"], ["i", "Current from power"]]), numF("v", "Line voltage (L–L)", "415", { suffix: "V", min: 0 }), showIf(numF("i", "Line current", "20", { suffix: "A", min: 0 }), (v) => v.mode !== "i"), showIf(numF("kw", "Real power", "11", { suffix: "kW", min: 0 }), (v) => v.mode === "i"), numF("pf", "Power factor", "0.85", { min: 0.01, max: 1 }), hinted(numF("eff", "Motor efficiency (optional)", "", { suffix: "%", min: 1, max: 100 }), "For motors, enter shaft power and efficiency to get the input current.")],
    compute: (v) => {
      const [volts, pf, eff] = [num(v.v), num(v.pf), num(v.eff)];
      if (!pos(volts, pf) || pf > 1) return null;
      const e = ok(eff) ? eff / 100 : 1;
      let i = num(v.i), kw = num(v.kw);
      if (v.mode === "i") {
        if (!pos(kw)) return null;
        i = (kw * 1000) / (Math.sqrt(3) * volts * pf * e);
      } else {
        if (!pos(i)) return null;
        kw = (Math.sqrt(3) * volts * i * pf) / 1000;
      }
      const kva = (Math.sqrt(3) * volts * i) / 1000;
      return {
        stats: [...(v.mode === "i" ? [q("Line current", i, "A", true)] : [q("Real power (input)", kw, "kW", true)]), q("Apparent power", kva, "kVA"), q("Reactive power", kva * Math.sqrt(1 - pf * pf), "kVAR"), q("Phase voltage (star)", volts / Math.sqrt(3), "V"), q("Phase current (delta)", i / Math.sqrt(3), "A"), ...(v.mode === "p" && ok(eff) ? [q("Shaft output", kw * e, "kW")] : [])],
        note: "P = √3 × V(L–L) × I × pf. In star, phase voltage is V/√3 and phase current equals line current; in delta it's the other way around.",
      };
    },
  },
  "calculators.wire-gauge": {
    fields: [seg("mode", "From", [["awg", "AWG"], ["mm", "mm²"]]), showIf(select("awg", "Gauge", AWG_OPTIONS, "12"), (v) => v.mode !== "mm"), showIf(numF("mm", "Cross-section", "2.5", { suffix: "mm²", min: 0 }), (v) => v.mode === "mm"), hinted(numF("len", "One-way cable length (optional)", "20", { suffix: "m", min: 0 }), "With a current, gives the voltage drop (copper, out and back)."), numF("amps", "Current (optional)", "10", { suffix: "A", min: 0 }), numF("volts", "Supply voltage (optional)", "230", { suffix: "V", min: 0 })],
    compute: (v) => {
      let awg: number, d: number, area: number;
      if (v.mode === "mm") {
        area = num(v.mm);
        if (!pos(area)) return null;
        d = Math.sqrt((4 * area) / Math.PI);
        awg = Math.round(awgFromArea(area));
      } else {
        awg = Number(v.awg);
        d = awgDiameter(awg);
        area = (Math.PI * d * d) / 4;
      }
      const ohmPerKm = (COPPER_RESISTIVITY / (area * 1e-6)) * 1000;
      const [len, amps, volts] = [num(v.len), num(v.amps), num(v.volts)];
      const drop = pos(len, amps) ? (amps * ohmPerKm * 2 * len) / 1000 : NaN;
      const iec = IEC_SIZES.find((s) => s >= area * 0.98);
      return {
        stats: [q("Cross-section", area, "mm²", true), q("Diameter", d, "mm", true), q("Diameter", d / 25.4, "inch"), t(v.mode === "mm" ? "Nearest AWG" : "Gauge", `AWG ${awgLabel(Math.max(-3, Math.min(40, awg)))}`), t("Next metric (IEC) size up", iec ? `${iec} mm²` : "Above 300 mm²"), q("Copper resistance", ohmPerKm, "Ω/km"), ...(ok(drop) ? [q("Voltage drop (round trip)", drop, "V", true), ...(pos(volts) ? [{ label: "Voltage drop %", value: `${sci((drop / volts) * 100, 4)}%`, tone: drop / volts <= 0.03 ? "good" : drop / volts <= 0.05 ? "warn" : "bad" } as CalcStat] : [])] : [])],
        note: "AWG diameter = 0.127 mm × 92^((36 − n)/39). Copper at 20 °C, 1.724 × 10⁻⁸ Ω·m. Current capacity depends on insulation, installation and local wiring rules, so check your code (NEC, BS 7671, IS 732).",
      };
    },
  },
  "calculators.decibel": {
    fields: [seg("kind", "Quantity", [["power", "Power ratio"], ["field", "Voltage / amplitude ratio"], ["dbm", "dBm ↔ watts"]]), seg("dir", "Convert", [["to", "To dB"], ["from", "From dB"]]), showIf(numF("x", "Ratio", "2", { min: 0 }), (v) => v.dir !== "from" && v.kind !== "dbm"), showIf(numF("w", "Power", "1", { suffix: "mW", min: 0 }), (v) => v.dir !== "from" && v.kind === "dbm"), showIf(numF("db", "Decibels", "3"), (v) => v.dir === "from")],
    compute: (v) => {
      const k = v.kind === "field" ? 20 : 10;
      if (v.dir === "from") {
        const db = num(v.db);
        if (!ok(db)) return null;
        if (v.kind === "dbm") return { stats: [t("Power", eng(10 ** (db / 10) / 1000, "W"), true), q("Power", 10 ** (db / 10), "mW"), q("dBW", db - 30)], note: "P(mW) = 10^(dBm/10). 0 dBm = 1 mW, 30 dBm = 1 W." };
        return { stats: [q(v.kind === "field" ? "Amplitude ratio" : "Power ratio", 10 ** (db / k), undefined, true), q(v.kind === "field" ? "Equivalent power ratio" : "Equivalent amplitude ratio", v.kind === "field" ? 10 ** (db / 10) : 10 ** (db / 20))], note: `Ratio = 10^(dB/${k}).` };
      }
      if (v.kind === "dbm") {
        const mw = num(v.w);
        if (!pos(mw)) return null;
        return { stats: [q("dBm", 10 * Math.log10(mw), undefined, true), q("dBW", 10 * Math.log10(mw / 1000))], note: "dBm = 10 log₁₀(P / 1 mW)." };
      }
      const x = num(v.x);
      if (!pos(x)) return null;
      return { stats: [q("Decibels", k * Math.log10(x), "dB", true)], note: `dB = ${k} log₁₀(ratio). Power ratios use 10; voltage, current and sound-pressure ratios use 20 (power goes with the square). +3 dB ≈ double power, +6 dB ≈ double voltage.` };
    },
  },
  "calculators.timer-555": {
    fields: [seg("mode", "Mode", [["astable", "Astable (oscillator)"], ["mono", "Monostable (one-shot)"]]), numF("r1", "R1", "1", { suffix: "kΩ", min: 0 }), showIf(numF("r2", "R2", "10", { suffix: "kΩ", min: 0 }), (v) => v.mode !== "mono"), numF("c", "Capacitor", "10", { suffix: "µF", min: 0 })],
    compute: (v) => {
      const [r1, r2, c] = [num(v.r1) * 1000, num(v.r2) * 1000, num(v.c) * 1e-6];
      if (v.mode === "mono") {
        if (!pos(r1, c)) return null;
        return { stats: [t("Pulse width", eng(timer555Mono(r1, c), "s"), true)], note: "Monostable: t = 1.1 × R1 × C. Component tolerances (often ±10% for electrolytic capacitors) shift real timings." };
      }
      if (!pos(r1, r2, c)) return null;
      const r = timer555Astable(r1, r2, c);
      return { stats: [t("Frequency", eng(r.freq, "Hz"), true), q("Duty cycle", r.duty * 100, "%", true), t("Period", eng(r.period, "s")), t("High time", eng(r.high, "s")), t("Low time", eng(r.low, "s"))], note: "Astable: t_high = 0.693(R1 + R2)C, t_low = 0.693 R2 C. Duty is always above 50% in this circuit; add a diode across R2 to go lower." };
    },
  },
  "calculators.op-amp-gain": {
    fields: [select("cfg", "Configuration", [["inv", "Inverting"], ["non", "Non-inverting"], ["diff", "Differential (R1 = R3, Rf = R4)"]]), numF("rf", "Feedback resistor Rf", "100", { suffix: "kΩ", min: 0 }), numF("rin", "Input resistor R1", "10", { suffix: "kΩ", min: 0 }), numF("vin", "Input voltage", "0.2", { suffix: "V" }), showIf(numF("vin2", "Second input (V+)", "0.5", { suffix: "V" }), (v) => v.cfg === "diff"), hinted(numF("rail", "Supply rail (±)", "12", { suffix: "V", min: 0 }), "The output can't swing past the rails.")],
    compute: (v) => {
      const [rf, rin, vin, vin2, rail] = [num(v.rf), num(v.rin), num(v.vin), num(v.vin2), num(v.rail)];
      if (!pos(rf, rin) || !ok(vin)) return null;
      const gain = v.cfg === "inv" ? -rf / rin : v.cfg === "non" ? 1 + rf / rin : rf / rin;
      const vout = v.cfg === "diff" ? (ok(vin2) ? gain * (vin2 - vin) : NaN) : gain * vin;
      const clipped = ok(vout) && pos(rail) && Math.abs(vout) > rail;
      return {
        stats: [q("Voltage gain", gain, undefined, true), q("Gain", 20 * Math.log10(Math.abs(gain)), "dB"), ...(ok(vout) ? [{ label: "Output voltage", value: clipped ? `${sci(Math.sign(vout) * rail)} V (clipped; ideal ${sci(vout, 4)} V)` : `${sci(vout, 5)} V`, big: true, tone: clipped ? "bad" : undefined } as CalcStat] : []), t("Input impedance", v.cfg === "non" ? "Very high (op-amp input)" : eng(rin * 1000, "Ω"))],
        note: v.cfg === "inv" ? "Inverting: Av = −Rf/R1." : v.cfg === "non" ? "Non-inverting: Av = 1 + Rf/R1. With Rf = 0 it's a unity-gain buffer." : "Difference amplifier: Vout = (Rf/R1)(V+ − V−) with matched resistor pairs.",
      };
    },
  },
  "calculators.transformer": {
    fields: [numF("np", "Primary turns", "500", { min: 1, step: 1 }), numF("ns", "Secondary turns", "50", { min: 1, step: 1 }), numF("vp", "Primary voltage", "230", { suffix: "V", min: 0 }), hinted(numF("is", "Secondary load current (optional)", "2", { suffix: "A", min: 0 }), "Ideal transformer: no losses.")],
    compute: (v) => {
      const [np, ns, vp, is] = [num(v.np), num(v.ns), num(v.vp), num(v.is)];
      if (!pos(np, ns) || !ok(vp)) return null;
      const vs = (vp * ns) / np;
      return {
        stats: [q("Secondary voltage", vs, "V", true), t("Turns ratio (Np : Ns)", `${sci(np / ns, 5)} : 1`), t("Type", ns > np ? "Step-up" : ns < np ? "Step-down" : "Isolation (1 : 1)"), ...(pos(is) ? [q("Primary current", (is * ns) / np, "A", true), q("Power (VA)", vs * is, "VA"), q("Load resistance (secondary)", vs / is, "Ω"), q("Reflected to primary", (vs / is) * (np / ns) ** 2, "Ω")] : [])],
        note: "Vs/Vp = Ns/Np and Ip/Is = Ns/Np. Impedance reflects by the square of the turns ratio. Real transformers lose a few percent to copper and core losses.",
      };
    },
  },
  // ------------------------------------------------------------ computer science
  "calculators.ieee-754": {
    fields: [seg("dir", "Convert", [["num", "Number → bits"], ["hex", "Hex → number"]]), seg("p", "Precision", [["32", "Single (32-bit)"], ["64", "Double (64-bit)"]]), showIf(text("x", "Number", "0.1", "e.g. 0.1, -2.5e-3, Infinity"), (v) => v.dir !== "hex"), showIf(text("h", "Hex", "3DCCCCCD", "8 or 16 hex digits"), (v) => v.dir === "hex")],
    compute: (v) => {
      let x: number;
      let bits = Number(v.p) as 32 | 64;
      if (v.dir === "hex") {
        const r = fromIeeeHex(v.h ?? "");
        if (r === null) return { error: "Enter 8 hex digits (single) or 16 (double)" };
        x = r;
        bits = (v.h ?? "").replace(/^0x/i, "").replace(/\s+/g, "").length === 8 ? 32 : 64;
      } else {
        const s = (v.x ?? "").trim();
        if (!s) return null;
        x = /^[-+]?inf(inity)?$/i.test(s) ? (s.startsWith("-") ? -Infinity : Infinity) : /^nan$/i.test(s) ? NaN : Number(s);
        if (Number.isNaN(x) && !/^nan$/i.test(s)) return { error: "That isn't a number" };
      }
      const r = ieee754(x, bits);
      const expBits = bits === 32 ? 8 : 11;
      const allOnes = /^1+$/.test(r.exp), allZero = /^0+$/.test(r.exp);
      const kind = allOnes ? (/^0+$/.test(r.mant) ? "Infinity" : "NaN") : allZero ? (/^0+$/.test(r.mant) ? "Zero" : "Subnormal") : "Normal";
      return {
        stats: [t("Hex", r.hex, true, true), t("Binary (sign | exponent | mantissa)", `${r.sign} | ${r.exp} | ${r.mant}`, false, true), t("Stored value (exact)", Number.isFinite(r.stored) ? (bits === 32 ? r.stored.toPrecision(9) : r.stored.toPrecision(17)) : String(r.stored), true), t("Sign", r.sign === "1" ? "1 (negative)" : "0 (positive)"), t("Exponent", kind === "Normal" ? `${parseInt(r.exp, 2)} − ${bits === 32 ? 127 : 1023} = ${r.expValue}` : kind), t("Class", kind), ...(v.dir !== "hex" && Number.isFinite(r.error) ? [t("Rounding error", r.error === 0 ? "0 (exactly representable)" : r.error.toExponential(4))] : [])],
        note: `${bits}-bit layout: 1 sign bit, ${expBits} exponent bits (bias ${bits === 32 ? 127 : 1023}), ${bits - 1 - expBits} fraction bits with an implicit leading 1. Many decimals, like 0.1, can't be stored exactly.`,
      };
    },
  },
  "calculators.twos-complement": {
    fields: [seg("dir", "Convert", [["dec", "Decimal → binary"], ["bin", "Binary → decimal"]]), showIf(text("n", "Decimal integer", "-42"), (v) => v.dir !== "bin"), showIf(select("w", "Bit width", ["4", "8", "16", "32", "64"].map((b) => [b, `${b}-bit`]), "8"), (v) => v.dir !== "bin"), showIf(text("b", "Binary (two's complement)", "11010110"), (v) => v.dir === "bin")],
    compute: (v) => {
      if (v.dir === "bin") {
        const bits = (v.b ?? "").replace(/[\s_]/g, "");
        if (!bits) return null;
        const n = fromTwos(bits);
        if (n === null) return { error: "Use only 0 and 1" };
        return { stats: [t("Signed value", n.toString(), true, true), t("Unsigned value", BigInt(`0b${bits}`).toString()), t("Hex", `0x${BigInt(`0b${bits}`).toString(16).toUpperCase()}`), t("Width", `${bits.length} bits`)], note: "The leftmost bit has weight −2ⁿ⁻¹; the rest are positive powers of two." };
      }
      const s = (v.n ?? "").trim();
      if (!s) return null;
      if (!/^[-+]?\d+$/.test(s)) return { error: "Enter a whole number" };
      const n = BigInt(s);
      const w = Number(v.w);
      const bits = twosComplement(n, w);
      const lo = -(BigInt(1) << BigInt(w - 1)), hi = (BigInt(1) << BigInt(w - 1)) - BigInt(1);
      if (bits === null) return { error: `${w}-bit range is ${lo} to ${hi}` };
      return {
        stats: [t("Binary", group4(bits), true, true), t("Hex", `0x${BigInt(`0b${bits}`).toString(16).toUpperCase().padStart(w / 4, "0")}`, false, true), t("Same bits read as unsigned", BigInt(`0b${bits}`).toString()), t(`${w}-bit signed range`, `${lo} to ${hi}`), ...(n < BigInt(0) && -n <= hi ? [t("How: invert + 1", `${group4(twosComplement(-n, w)!)} → ${group4([...twosComplement(-n, w)!].map((c) => (c === "0" ? "1" : "0")).join(""))} → + 1`)] : [])],
        note: "To negate in two's complement, invert every bit and add 1.",
      };
    },
  },
  "calculators.truth-table": {
    fields: [seg("mode", "Input", [["expr", "Boolean expression"], ["min", "Minterms (K-map)"]]), showIf(hinted(text("e", "Expression", "(A AND B) OR (NOT A AND C)"), "Variables are single letters. Use AND OR NOT XOR NAND NOR, or & | ! ^ + · and A' for NOT A. AB means A AND B."), (v) => v.mode !== "min"), showIf(text("m", "Minterms", "0, 2, 5, 7"), (v) => v.mode === "min"), showIf(select("nv", "Variables", ["2", "3", "4", "5", "6"].map((n) => [n, `${n} (A–${String.fromCharCode(64 + Number(n))})`]), "3"), (v) => v.mode === "min")],
    compute: (v) => {
      let vars: string[];
      let outs: boolean[];
      if (v.mode === "min") {
        const n = Number(v.nv);
        vars = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
        const parts = (v.m ?? "").split(/[\s,]+/).filter(Boolean);
        if (!parts.length) return null;
        const ms = parts.map(Number);
        if (ms.some((m) => !Number.isInteger(m) || m < 0 || m >= 1 << n)) return { error: `Minterms must be whole numbers from 0 to ${(1 << n) - 1}` };
        outs = Array.from({ length: 1 << n }, (_, i) => ms.includes(i));
      } else {
        if (!(v.e ?? "").trim()) return null;
        const p = parseBool(v.e ?? "");
        if ("error" in p) return { error: p.error };
        if (p.vars.length > 8) return { error: "Use up to 8 variables" };
        vars = p.vars.length ? p.vars : ["A"];
        outs = truthTable(p.node, vars).map((r) => r.out);
      }
      const n = vars.length;
      const mins = outs.flatMap((o, i) => (o ? [i] : []));
      const maxs = outs.flatMap((o, i) => (o ? [] : [i]));
      return {
        stats: [t("Simplified (sum of products)", minimize(mins, n, vars), true, true), t("Minterms", mins.length ? `Σm(${mins.join(", ")})` : "None (always 0)"), t("Maxterms", maxs.length ? `ΠM(${maxs.join(", ")})` : "None (always 1)"), t("Result", mins.length === 0 ? "Contradiction (always false)" : maxs.length === 0 ? "Tautology (always true)" : `True in ${mins.length} of ${outs.length} rows`)],
        table: { caption: "Truth table", head: ["#", ...vars, "Out"], rows: outs.map((o, i) => [i, ...vars.map((_, j) => (i >> (n - 1 - j)) & 1), o ? 1 : 0]) },
        note: "Simplified with the Quine–McCluskey method (the same result a Karnaugh map gives). A' means NOT A; + means OR.",
      };
    },
  },
  "calculators.hamming-code": {
    fields: [seg("mode", "Mode", [["enc", "Encode data"], ["dec", "Check / correct a codeword"]]), showIf(text("d", "Data bits", "1011"), (v) => v.mode !== "dec"), showIf(text("c", "Received codeword", "0110111"), (v) => v.mode === "dec")],
    compute: (v) => {
      if (v.mode === "dec") {
        const w = (v.c ?? "").replace(/\s/g, "");
        if (!w) return null;
        const r = hammingDecode(w);
        if (!r) return { error: "Use only 0 and 1" };
        if (r.outOfRange) return { error: "The syndrome points past the end: more than one bit is wrong" };
        return { stats: [{ label: "Status", value: r.syndrome ? `Error in bit ${r.syndrome}: corrected` : "No single-bit error", tone: r.syndrome ? "warn" : "good", big: true }, t("Corrected codeword", r.corrected, false, true), t("Data bits", r.data, true, true), t("Syndrome", `${r.syndrome} (binary ${r.syndrome.toString(2)})`)], note: "Each parity check that fails adds its position; the sum points to the wrong bit. Hamming codes fix one error; two errors can be mis-corrected." };
      }
      const d = (v.d ?? "").replace(/\s/g, "");
      if (!d) return null;
      const code = hammingEncode(d);
      if (!code) return { error: "Use only 0 and 1" };
      const parity = [...code].map((b, i) => (((i + 1) & i) === 0 ? `[${b}]` : b)).join("");
      return { stats: [t("Codeword", code, true, true), t("Parity bits marked", parity), t("Code", `Hamming(${code.length}, ${d.length})`), q("Parity bits", code.length - d.length)], note: "Even parity. Parity bits sit at positions 1, 2, 4, 8…; each covers the positions whose binary index includes it." };
    },
  },
  "calculators.crc-checksum": {
    fields: [seg("in", "Input", [["text", "Text (UTF-8)"], ["hex", "Hex bytes"]]), { id: "s", label: "Data", kind: "textarea", default: "123456789", rows: 3, mono: true }],
    compute: (v) => {
      const b = parseBytes(v.s ?? "", v.in);
      if ("error" in b) return b;
      return {
        stats: [t("CRC-32 (zip, PNG, Ethernet)", hex(crc(b, "crc32"), 8), true, true), t("CRC-16/CCITT-FALSE", hex(crc(b, "crc16-ccitt"), 4), false, true), t("CRC-16/MODBUS", hex(crc(b, "crc16-modbus"), 4), false, true), t("CRC-8 (SMBus)", hex(crc(b, "crc8"), 2), false, true), t("Adler-32 (zlib)", hex(adler32(b), 8), false, true), q("Bytes", b.length)],
        note: "Checksums catch accidental changes such as transmission errors; they're not security hashes. The standard check string \"123456789\" gives CRC-32 0xCBF43926.",
      };
    },
  },
};
