/**
 * Wave 3 medical tools: educational clinical formulas with the formula and source shown.
 * They never recommend a treatment or dose. Merged into CALC_CONFIGS by ./calculators.ts.
 * Engine: src/engines/calc/medical.ts.
 */
import {
  a1cFromEag, anionGap, bsa, ckdStage, cockcroftGault, correctedCalcium, correctedSodium, CREATININE_UMOL_PER_MGDL, dripRate,
  eagFromA1c, egfrCkdEpi2021, ifccFromNgsp, LAB_UNITS, ldl, meanArterialPressure, ngspFromIfcc, qtc,
} from "@/engines/calc/medical";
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
const toggle = (id: string, label: string, hint?: string): FieldDef => ({ id, label, kind: "toggle", default: "false", hint });
const showIf = (f: FieldDef, when: (v: Values) => boolean): FieldDef => ({ ...f, show: when });

const q = (label: string, value: number, unit?: string, big = false): CalcStat => ({ label, value: sci(value, 4), unit, big });
const t = (label: string, value: string, big = false): CalcStat => ({ label, value, big });
const EDU = "Educational use only, not medical advice. Lab reference ranges vary; clinical decisions belong to a qualified professional.";
const note = (formula: string) => `${formula} ${EDU}`;
const sex = seg("sex", "Sex", [["f", "Female"], ["m", "Male"]]);
const creatinine = [numF("scr", "Serum creatinine", "1.0", { min: 0 }), select("scru", "Unit", [["mg", "mg/dL"], ["umol", "µmol/L"]])];
const scrMg = (v: Values) => (v.scru === "umol" ? num(v.scr) / CREATININE_UMOL_PER_MGDL : num(v.scr));

const GCS_E: [string, string][] = [["4", "4: Opens spontaneously"], ["3", "3: To sound"], ["2", "2: To pressure (pain)"], ["1", "1: None"]];
const GCS_V: [string, string][] = [["5", "5: Oriented"], ["4", "4: Confused"], ["3", "3: Words"], ["2", "2: Sounds"], ["1", "1: None"]];
const GCS_M: [string, string][] = [["6", "6: Obeys commands"], ["5", "5: Localising"], ["4", "4: Normal flexion (withdraws)"], ["3", "3: Abnormal flexion"], ["2", "2: Extension"], ["1", "1: None"]];
const APGAR: [string, string, [string, string, string]][] = [
  ["appearance", "Appearance (skin colour)", ["Blue or pale all over", "Body pink, hands and feet blue", "Pink all over"]],
  ["pulse", "Pulse (heart rate)", ["Absent", "Below 100 bpm", "100 bpm or more"]],
  ["grimace", "Grimace (reflex irritability)", ["No response", "Grimace", "Cry, cough or sneeze"]],
  ["activity", "Activity (muscle tone)", ["Limp", "Some flexion", "Active movement"]],
  ["respiration", "Respiration", ["Absent", "Slow or irregular, weak cry", "Good, strong cry"]],
];

export const CALC_CONFIGS_MEDICAL: Record<string, CalcConfig> = {
  "health.body-surface-area": {
    fields: [numF("h", "Height", "170", { suffix: "cm", min: 0 }), numF("w", "Weight", "70", { suffix: "kg", min: 0 })],
    compute: (v) => {
      const [h, w] = [num(v.h), num(v.w)];
      if (!pos(h, w)) return null;
      return { stats: [q("BSA (Mosteller)", bsa.mosteller(h, w), "m²", true), q("Du Bois", bsa.duBois(h, w), "m²"), q("Haycock (often used for children)", bsa.haycock(h, w), "m²")], note: note("Mosteller: √(height cm × weight kg ÷ 3600) (NEJM 1987). Du Bois: 0.007184 × W^0.425 × H^0.725 (1916). Typical adult BSA is about 1.7–2.0 m².") };
    },
  },
  "health.egfr": {
    fields: [sex, numF("age", "Age", "50", { suffix: "years", min: 18, max: 120 }), ...creatinine],
    compute: (v) => {
      const [age, scr] = [num(v.age), scrMg(v)];
      if (!pos(age, scr)) return null;
      if (age < 18) return { error: "CKD-EPI is for adults (18+). Children use the bedside Schwartz equation." };
      const e = egfrCkdEpi2021(scr, age, v.sex === "f");
      const [stage, label] = ckdStage(e);
      return { stats: [q("eGFR", e, "mL/min/1.73 m²", true), t("GFR category", `${stage}: ${label}`, true), q("Creatinine", scr, "mg/dL"), q("Creatinine", scr * CREATININE_UMOL_PER_MGDL, "µmol/L")], note: note("CKD-EPI 2021 creatinine equation without race (Inker et al., NEJM 2021): 142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^−1.2 × 0.9938^age × 1.012 if female. A CKD diagnosis also needs kidney damage markers or a low eGFR for over 3 months (KDIGO).") };
    },
  },
  "health.creatinine-clearance": {
    fields: [sex, numF("age", "Age", "60", { suffix: "years", min: 18, max: 120 }), numF("w", "Actual body weight", "72", { suffix: "kg", min: 0 }), hinted(numF("h", "Height (optional)", "", { suffix: "cm", min: 0 }), "Adds results using ideal body weight (Devine)."), ...creatinine],
    compute: (v) => {
      const [age, w, h, scr] = [num(v.age), num(v.w), num(v.h), scrMg(v)];
      if (!pos(age, w, scr)) return null;
      const f = v.sex === "f";
      const crcl = cockcroftGault(age, w, scr, f);
      const ibw = pos(h) ? (f ? 45.5 : 50) + 2.3 * (h / 2.54 - 60) : NaN;
      return {
        stats: [q("Creatinine clearance (actual weight)", crcl, "mL/min", true), ...(pos(ibw) ? [q("Ideal body weight (Devine)", ibw, "kg"), q("Creatinine clearance (ideal weight)", cockcroftGault(age, Math.min(ibw, w), scr, f), "mL/min", true)] : [])],
        note: note("Cockcroft–Gault (1976): (140 − age) × weight ÷ (72 × Scr mg/dL), × 0.85 if female. It estimates clearance in mL/min, not normalised to body surface area; drug labels often still use it, but the right weight to use is a clinical judgement."),
      };
    },
  },
  "health.qtc": {
    fields: [sex, numF("qt", "QT interval", "400", { suffix: "ms", min: 0 }), numF("hr", "Heart rate", "75", { suffix: "bpm", min: 0 })],
    compute: (v) => {
      const [qt, hr] = [num(v.qt), num(v.hr)];
      if (!pos(qt, hr)) return null;
      const r = qtc(qt, hr);
      const limit = v.sex === "f" ? 460 : 450;
      const flag = (x: number): CalcStat["tone"] => (x >= 500 ? "bad" : x > limit ? "warn" : "good");
      return {
        stats: [{ label: "QTc (Bazett)", value: `${sci(r.bazett, 4)} ms`, big: true, tone: flag(r.bazett) }, { label: "QTc (Fridericia)", value: `${sci(r.fridericia, 4)} ms`, big: true, tone: flag(r.fridericia) }, q("QTc (Framingham)", r.framingham, "ms"), q("QTc (Hodges)", r.hodges, "ms"), q("RR interval", r.rr * 1000, "ms")],
        note: note(`Bazett QT/√RR; Fridericia QT/∛RR; Framingham QT + 154(1 − RR); Hodges QT + 1.75(HR − 60). Commonly quoted upper limits: ${limit} ms (${v.sex === "f" ? "women" : "men"}), with 500 ms or more considered high. Bazett over-corrects at fast heart rates, so Fridericia is often preferred.`),
      };
    },
  },
  "health.anion-gap": {
    fields: [numF("na", "Sodium (Na⁺)", "140", { suffix: "mmol/L", min: 0 }), numF("cl", "Chloride (Cl⁻)", "104", { suffix: "mmol/L", min: 0 }), numF("hco3", "Bicarbonate (HCO₃⁻)", "24", { suffix: "mmol/L", min: 0 }), toggle("usek", "Include potassium"), showIf(numF("k", "Potassium (K⁺)", "4", { suffix: "mmol/L", min: 0 }), (v) => v.usek === "true"), hinted(numF("alb", "Albumin (optional)", "", { min: 0 }), "Corrects the gap for low albumin."), seg("albu", "Albumin unit", [["gdl", "g/dL"], ["gl", "g/L"]])],
    compute: (v) => {
      const [na, cl, hco3, k, albRaw] = [num(v.na), num(v.cl), num(v.hco3), num(v.k), num(v.alb)];
      if (!pos(na, cl, hco3)) return null;
      const alb = pos(albRaw) ? (v.albu === "gl" ? albRaw / 10 : albRaw) : undefined;
      const r = anionGap(na, cl, hco3, v.usek === "true" && ok(k) ? k : undefined, alb);
      return { stats: [q("Anion gap", r.gap, "mmol/L", true), ...(r.corrected !== undefined ? [q("Albumin-corrected anion gap", r.corrected, "mmol/L", true)] : [])], note: note(`AG = Na⁺ ${v.usek === "true" ? "+ K⁺ " : ""}− (Cl⁻ + HCO₃⁻). Corrected AG adds 2.5 for every 1 g/dL albumin below 4 (Figge 1998). Typical range without K⁺ is about 8–12 mmol/L, but each lab sets its own.`) };
    },
  },
  "health.corrected-calcium": {
    fields: [numF("ca", "Total calcium", "8.0", { min: 0 }), seg("cau", "Calcium unit", [["mg", "mg/dL"], ["mmol", "mmol/L"]]), numF("alb", "Albumin", "2.5", { min: 0 }), seg("albu", "Albumin unit", [["gdl", "g/dL"], ["gl", "g/L"]])],
    compute: (v) => {
      const [caRaw, albRaw] = [num(v.ca), num(v.alb)];
      if (!pos(caRaw, albRaw)) return null;
      const ca = v.cau === "mmol" ? caRaw / 0.2495 : caRaw;
      const alb = v.albu === "gl" ? albRaw / 10 : albRaw;
      const c = correctedCalcium(ca, alb);
      return { stats: [q("Corrected calcium", c, "mg/dL", true), q("Corrected calcium", c * 0.2495, "mmol/L", true)], note: note("Payne formula: corrected Ca (mg/dL) = measured Ca + 0.8 × (4 − albumin g/dL). It's an approximation; ionised calcium is measured directly when accuracy matters.") };
    },
  },
  "health.corrected-sodium": {
    fields: [numF("na", "Measured sodium", "130", { suffix: "mmol/L", min: 0 }), numF("glu", "Glucose", "600", { min: 0 }), seg("gu", "Glucose unit", [["mg", "mg/dL"], ["mmol", "mmol/L"]])],
    compute: (v) => {
      const [na, gRaw] = [num(v.na), num(v.glu)];
      if (!pos(na, gRaw)) return null;
      const g = v.gu === "mmol" ? gRaw / 0.0555 : gRaw;
      return { stats: [q("Corrected sodium (Katz, 1.6)", correctedSodium(na, g, 1.6), "mmol/L", true), q("Corrected sodium (Hillier, 2.4)", correctedSodium(na, g, 2.4), "mmol/L", true), q("Glucose", g, "mg/dL")], note: note("Adds 1.6 (Katz 1973) or 2.4 (Hillier 1999) mmol/L of sodium for every 100 mg/dL of glucose above 100. High glucose draws water into the blood and dilutes sodium.") };
    },
  },
  "health.glasgow-coma-scale": {
    fields: [select("e", "Eye opening (E)", GCS_E), select("vb", "Verbal response (V)", GCS_V), select("m", "Motor response (M)", GCS_M)],
    compute: (v) => {
      const [e, vb, m] = [Number(v.e), Number(v.vb), Number(v.m)];
      if (!ok(e, vb, m)) return null;
      const total = e + vb + m;
      const sev = total >= 13 ? "Mild (13–15)" : total >= 9 ? "Moderate (9–12)" : "Severe (3–8)";
      return { stats: [q("GCS total", total, "/ 15", true), t("Recorded as", `E${e} V${vb} M${m}`, true), t("Brain-injury severity band", sev)], note: note("Glasgow Coma Scale (Teasdale & Jennett 1974; 2014 wording). Report the three parts, not just the total. Use 'NT' (not testable) when a part can't be assessed, for example V with a breathing tube.") };
    },
  },
  "health.apgar": {
    fields: APGAR.map(([id, label, opts]) => select(id, label, opts.map((o, i) => [String(i), `${i}: ${o}`] as [string, string]), "2")),
    compute: (v) => {
      const scores = APGAR.map(([id]) => Number(v[id]));
      if (!ok(...scores)) return null;
      const total = scores.reduce((a, b) => a + b, 0);
      return { stats: [q("APGAR score", total, "/ 10", true), t("Range", total >= 7 ? "7–10: reassuring" : total >= 4 ? "4–6: moderately abnormal" : "0–3: low")], table: { caption: "Breakdown", head: ["Sign", "Score"], rows: APGAR.map(([, label], i) => [label, scores[i]]) }, note: note("APGAR (Virginia Apgar, 1953) is scored at 1 and 5 minutes after birth. It describes the newborn's condition; it's not used alone to decide on resuscitation.") };
    },
  },
  "health.ldl-cholesterol": {
    fields: [seg("u", "Units", [["mg", "mg/dL"], ["mmol", "mmol/L"]]), numF("tc", "Total cholesterol", "200", { min: 0 }), numF("hdl", "HDL cholesterol", "50", { min: 0 }), numF("tg", "Triglycerides", "150", { min: 0 })],
    compute: (v) => {
      const mmol = v.u === "mmol";
      const [tc, hdl, tg] = [num(v.tc) / (mmol ? 0.02586 : 1), num(v.hdl) / (mmol ? 0.02586 : 1), num(v.tg) / (mmol ? 0.01129 : 1)];
      if (!pos(tc, hdl, tg)) return null;
      const r = ldl(tc, hdl, tg);
      const out = (mgdl: number) => (mmol ? `${sci(mgdl * 0.02586, 3)} mmol/L` : `${sci(mgdl, 4)} mg/dL`);
      return {
        stats: [t("LDL (Sampson / NIH 2020)", out(r.sampson), true), { label: "LDL (Friedewald)", value: tg >= 400 ? "Not valid when TG ≥ 400 mg/dL" : out(r.friedewald), big: true, tone: tg >= 400 ? "warn" : undefined }, t("Non-HDL cholesterol", out(r.nonHdl)), q("Total / HDL ratio", tc / hdl)],
        note: note("Friedewald (1972): LDL = TC − HDL − TG/5 (mg/dL), unreliable with high triglycerides. Sampson (JAMA Cardiol 2020) stays accurate up to TG 800 mg/dL. A directly measured LDL is preferred when available."),
      };
    },
  },
  "health.hba1c": {
    fields: [seg("from", "Convert from", [["ngsp", "HbA1c %"], ["ifcc", "HbA1c mmol/mol"], ["eag", "Average glucose"]]), showIf(numF("a1c", "HbA1c", "7", { suffix: "%", min: 0 }), (v) => v.from === "ngsp"), showIf(numF("ifcc", "HbA1c", "53", { suffix: "mmol/mol", min: 0 }), (v) => v.from === "ifcc"), showIf(numF("eag", "Average glucose", "154", { min: 0 }), (v) => v.from === "eag"), showIf(seg("gu", "Glucose unit", [["mg", "mg/dL"], ["mmol", "mmol/L"]]), (v) => v.from === "eag")],
    compute: (v) => {
      let a1c: number;
      if (v.from === "ifcc") a1c = ngspFromIfcc(num(v.ifcc));
      else if (v.from === "eag") a1c = a1cFromEag(v.gu === "mmol" ? num(v.eag) / 0.0555 : num(v.eag));
      else a1c = num(v.a1c);
      if (!pos(a1c)) return null;
      const eag = eagFromA1c(a1c);
      return {
        stats: [q("HbA1c", a1c, "%", true), q("HbA1c (IFCC)", ifccFromNgsp(a1c), "mmol/mol", true), q("Estimated average glucose", eag, "mg/dL", true), q("Estimated average glucose", eag * 0.0555, "mmol/L"), t("ADA category", a1c >= 6.5 ? "In the diabetes range (≥ 6.5%)" : a1c >= 5.7 ? "In the prediabetes range (5.7–6.4%)" : "Below 5.7%")],
        note: note("ADAG study (Nathan et al., Diabetes Care 2008): eAG (mg/dL) = 28.7 × A1c − 46.7. IFCC (mmol/mol) = (NGSP % − 2.15) × 10.929. Anaemia and some haemoglobin variants make HbA1c unreliable."),
      };
    },
  },
  "health.mean-arterial-pressure": {
    fields: [numF("sbp", "Systolic", "120", { suffix: "mmHg", min: 0 }), numF("dbp", "Diastolic", "80", { suffix: "mmHg", min: 0 })],
    compute: (v) => {
      const [s, d] = [num(v.sbp), num(v.dbp)];
      if (!pos(s, d)) return null;
      if (d >= s) return { error: "Diastolic should be lower than systolic" };
      return { stats: [q("Mean arterial pressure", meanArterialPressure(s, d), "mmHg", true), q("Pulse pressure", s - d, "mmHg")], note: note("MAP ≈ DBP + (SBP − DBP)/3, because the heart spends about two thirds of each beat in diastole. A MAP of about 65 mmHg is commonly cited as the minimum for organ perfusion.") };
    },
  },
  "health.cha2ds2-vasc": {
    fields: [sex, seg("age", "Age", [["0", "Under 65"], ["1", "65–74"], ["2", "75 or older"]]), toggle("chf", "Congestive heart failure"), toggle("htn", "Hypertension"), toggle("dm", "Diabetes"), toggle("stroke", "Previous stroke, TIA or thromboembolism"), toggle("vasc", "Vascular disease (prior heart attack, peripheral artery disease, aortic plaque)")],
    compute: (v) => {
      const yes = (id: string) => v[id] === "true";
      const parts: [string, number][] = [["Congestive heart failure", yes("chf") ? 1 : 0], ["Hypertension", yes("htn") ? 1 : 0], ["Age", Number(v.age) || 0], ["Diabetes", yes("dm") ? 1 : 0], ["Stroke / TIA / thromboembolism", yes("stroke") ? 2 : 0], ["Vascular disease", yes("vasc") ? 1 : 0], ["Sex category (female)", v.sex === "f" ? 1 : 0]];
      const total = parts.reduce((a, [, s]) => a + s, 0);
      return { stats: [q("CHA₂DS₂-VASc score", total, "/ 9", true), t("Without the sex point", String(total - (v.sex === "f" ? 1 : 0)))], table: { caption: "Points", head: ["Factor", "Points"], rows: parts.map(([f, s]) => [f, s]) }, note: note("CHA₂DS₂-VASc (Lip et al., Chest 2010) estimates stroke risk in atrial fibrillation. Female sex is a risk modifier rather than a risk factor on its own. Whether to treat is decided with a clinician, weighing bleeding risk too.") };
    },
  },
  "health.lab-units": {
    fields: [select("a", "Test", LAB_UNITS.map((u) => [u.id, `${u.name} (${u.conv} ↔ ${u.si})`])), seg("dir", "Convert", [["to", "Conventional → SI"], ["from", "SI → conventional"]]), numF("x", "Value", "100", { min: 0 })],
    compute: (v) => {
      const u = LAB_UNITS.find((x) => x.id === v.a) ?? LAB_UNITS[0];
      const x = num(v.x);
      if (!ok(x)) return null;
      const to = v.dir !== "from";
      const r = to ? x * u.factor : x / u.factor;
      return { stats: [q(u.name, r, to ? u.si : u.conv, true)], table: { caption: `${u.name}: quick reference`, head: [u.conv, u.si], rows: [0.5, 1, 2, 5, 10].map((m) => { const c = to ? x * m : (x * m) / u.factor; return [sci(c, 4), sci(c * u.factor, 4)]; }) }, note: note(`1 ${u.conv} × ${u.factor} = ${u.si}. Factors follow standard molar masses (e.g. glucose 180.16 g/mol, cholesterol 386.65 g/mol).`) };
    },
  },
  "health.iv-drip-rate": {
    fields: [numF("vol", "Volume to infuse", "1000", { suffix: "mL", min: 0 }), numF("h", "Time", "8", { suffix: "hours", min: 0 }), numF("min", "Plus minutes", "0", { suffix: "min", min: 0 }), select("df", "Drop factor of the giving set", [["10", "10 gtt/mL (macro)"], ["15", "15 gtt/mL (macro)"], ["20", "20 gtt/mL (standard)"], ["60", "60 gtt/mL (micro)"]], "20")],
    compute: (v) => {
      const hours = (num(v.h) || 0) + (num(v.min) || 0) / 60;
      const [vol, df] = [num(v.vol), Number(v.df)];
      if (!pos(vol, hours, df)) return null;
      const r = dripRate(vol, hours, df);
      return { stats: [q("Drip rate", r.dropsPerMin, "drops/min", true), q("Pump rate", r.mlPerHour, "mL/h", true), q("Drops every 15 seconds", r.dropsPerMin / 4), t("Drop rounded for counting", `${Math.round(r.dropsPerMin)} drops/min`)], note: note("Drops/min = volume (mL) × drop factor ÷ time (min). This converts a prescribed volume and time into a rate; it doesn't decide what to infuse. Check against the order and local policy.") };
    },
  },
};
