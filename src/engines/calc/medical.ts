/**
 * Clinical formulas for education and checking hand calculations. Each function cites its published source.
 * Not medical advice, and no function here chooses a treatment or dose.
 */

/** Body surface area, m² (height cm, weight kg). */
export const bsa = {
  mosteller: (h: number, w: number) => Math.sqrt((h * w) / 3600), // Mosteller, NEJM 1987
  duBois: (h: number, w: number) => 0.007184 * w ** 0.425 * h ** 0.725, // Du Bois & Du Bois 1916
  haycock: (h: number, w: number) => 0.024265 * w ** 0.5378 * h ** 0.3964, // Haycock et al. 1978
};

/** CKD-EPI 2021 creatinine equation without race (Inker et al., NEJM 2021). Scr in mg/dL. mL/min/1.73 m². */
export function egfrCkdEpi2021(scr: number, age: number, female: boolean) {
  const k = female ? 0.7 : 0.9;
  const a = female ? -0.241 : -0.302;
  const r = scr / k;
  return 142 * Math.min(r, 1) ** a * Math.max(r, 1) ** -1.2 * 0.9938 ** age * (female ? 1.012 : 1);
}
export function ckdStage(egfr: number): [string, string] {
  if (egfr >= 90) return ["G1", "Normal or high"];
  if (egfr >= 60) return ["G2", "Mildly decreased"];
  if (egfr >= 45) return ["G3a", "Mildly to moderately decreased"];
  if (egfr >= 30) return ["G3b", "Moderately to severely decreased"];
  if (egfr >= 15) return ["G4", "Severely decreased"];
  return ["G5", "Kidney failure range"];
}
/** Cockcroft–Gault creatinine clearance, mL/min (Cockcroft & Gault 1976). Scr in mg/dL. */
export const cockcroftGault = (age: number, weight: number, scr: number, female: boolean) => (((140 - age) * weight) / (72 * scr)) * (female ? 0.85 : 1);
export const CREATININE_UMOL_PER_MGDL = 88.42;

/** Corrected QT, ms. QT in ms, heart rate in bpm. */
export function qtc(qt: number, hr: number) {
  const rr = 60 / hr;
  return {
    rr,
    bazett: qt / Math.sqrt(rr),
    fridericia: qt / Math.cbrt(rr),
    framingham: qt + 154 * (1 - rr),
    hodges: qt + 1.75 * (hr - 60),
  };
}

/** Anion gap (mmol/L) and albumin-corrected gap (Figge 1998: +2.5 per g/dL below 4). */
export function anionGap(na: number, cl: number, hco3: number, k?: number, albuminGdl?: number) {
  const gap = na + (k ?? 0) - (cl + hco3);
  const corrected = albuminGdl === undefined ? undefined : gap + 2.5 * (4 - albuminGdl);
  return { gap, corrected };
}
/** Calcium corrected for albumin (Payne 1973), mg/dL with albumin in g/dL. */
export const correctedCalcium = (ca: number, albumin: number) => ca + 0.8 * (4 - albumin);
/** Sodium corrected for hyperglycaemia; glucose in mg/dL. Katz 1973 (1.6) and Hillier 1999 (2.4). */
export const correctedSodium = (na: number, glucose: number, factor: 1.6 | 2.4) => na + (factor * (glucose - 100)) / 100;

/** LDL estimates in mg/dL. Friedewald 1972; Sampson (NIH) 2020. */
export function ldl(tc: number, hdl: number, tg: number) {
  const nonHdl = tc - hdl;
  return {
    nonHdl,
    friedewald: tc - hdl - tg / 5,
    sampson: tc / 0.948 - hdl / 0.971 - (tg / 8.56 + (tg * nonHdl) / 2140 - (tg * tg) / 16100) - 9.44,
  };
}
/** ADAG study (Nathan et al., Diabetes Care 2008): eAG mg/dL = 28.7 × A1c − 46.7. IFCC mmol/mol from NGSP %. */
export const eagFromA1c = (a1c: number) => 28.7 * a1c - 46.7;
export const a1cFromEag = (eag: number) => (eag + 46.7) / 28.7;
export const ifccFromNgsp = (a1c: number) => (a1c - 2.15) * 10.929;
export const ngspFromIfcc = (mmol: number) => mmol / 10.929 + 2.15;

export const meanArterialPressure = (sbp: number, dbp: number) => dbp + (sbp - dbp) / 3;

/** Conventional ↔ SI lab units: multiply conventional by `factor` to get SI. */
export const LAB_UNITS: { id: string; name: string; conv: string; si: string; factor: number }[] = [
  { id: "glucose", name: "Glucose", conv: "mg/dL", si: "mmol/L", factor: 0.0555 },
  { id: "chol", name: "Cholesterol (total, LDL, HDL)", conv: "mg/dL", si: "mmol/L", factor: 0.02586 },
  { id: "tg", name: "Triglycerides", conv: "mg/dL", si: "mmol/L", factor: 0.01129 },
  { id: "creat", name: "Creatinine", conv: "mg/dL", si: "µmol/L", factor: 88.42 },
  { id: "bun", name: "Urea nitrogen (BUN → urea)", conv: "mg/dL", si: "mmol/L", factor: 0.357 },
  { id: "ca", name: "Calcium", conv: "mg/dL", si: "mmol/L", factor: 0.2495 },
  { id: "mg", name: "Magnesium", conv: "mg/dL", si: "mmol/L", factor: 0.4114 },
  { id: "phos", name: "Phosphate", conv: "mg/dL", si: "mmol/L", factor: 0.3229 },
  { id: "urate", name: "Uric acid", conv: "mg/dL", si: "µmol/L", factor: 59.48 },
  { id: "bili", name: "Bilirubin", conv: "mg/dL", si: "µmol/L", factor: 17.1 },
  { id: "hb", name: "Haemoglobin", conv: "g/dL", si: "g/L", factor: 10 },
  { id: "alb", name: "Albumin", conv: "g/dL", si: "g/L", factor: 10 },
  { id: "iron", name: "Iron", conv: "µg/dL", si: "µmol/L", factor: 0.1791 },
  { id: "vitd", name: "Vitamin D (25-OH)", conv: "ng/mL", si: "nmol/L", factor: 2.496 },
  { id: "b12", name: "Vitamin B12", conv: "pg/mL", si: "pmol/L", factor: 0.7378 },
  { id: "tsh-t4", name: "Free T4", conv: "ng/dL", si: "pmol/L", factor: 12.87 },
];

/** Drops per minute for a prescribed volume and time. */
export const dripRate = (volumeMl: number, hours: number, dropFactor: number) => ({ mlPerHour: volumeMl / hours, dropsPerMin: (volumeMl * dropFactor) / (hours * 60) });
