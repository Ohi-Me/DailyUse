import { defineTool } from "../define";
import type { ToolInput } from "../schema";

/** Wave 3 medical formulas, educational only (configs in src/tool-ui/configs/medical.ts). */
type Input = Omit<Parameters<typeof defineTool>[0], "template" | "category">;
const med = (t: Input) => defineTool({ ...t, template: "calculator", category: "health" });

export const medicalTools: ToolInput[] = [
  med({
    id: "health.body-surface-area", slug: "body-surface-area-calculator", name: "Body Surface Area (BSA) Calculator",
    summary: "Body surface area by the Mosteller, Du Bois and Haycock formulas from height and weight.",
    tags: ["bsa", "body surface area", "mosteller", "medical", "nursing"], aliases: ["bsa calculator", "mosteller formula", "du bois formula"],
    faq: [["Which formula is standard?", "Mosteller is the most widely used because it is simple and accurate for adults; Haycock is common in children."]],
    related: ["health.bmi", "health.creatinine-clearance"], icon: "Ruler", popularity: 30,
  }),
  med({
    id: "health.egfr", slug: "egfr-calculator", name: "eGFR Calculator (CKD-EPI 2021)",
    summary: "Estimated GFR from creatinine, age and sex with the race-free CKD-EPI 2021 equation and CKD stage.",
    tags: ["egfr", "kidney function", "ckd-epi", "creatinine", "nephrology"], aliases: ["gfr calculator", "kidney function calculator", "ckd epi 2021", "ckd stage calculator"],
    faq: [["Why race-free?", "The 2021 equation dropped the race coefficient, following a US NKF–ASN task force recommendation."]],
    related: ["health.creatinine-clearance", "health.lab-units"], icon: "Droplets", popularity: 36,
  }),
  med({
    id: "health.creatinine-clearance", slug: "creatinine-clearance-calculator", name: "Creatinine Clearance (Cockcroft–Gault)",
    summary: "Creatinine clearance by Cockcroft–Gault using actual or ideal body weight.",
    tags: ["creatinine clearance", "cockcroft gault", "kidney", "pharmacy", "renal"], aliases: ["cockcroft gault calculator", "crcl calculator", "renal function calculator"],
    faq: [["How is it different from eGFR?", "Cockcroft–Gault estimates clearance in mL/min for the person's size; eGFR is normalised to 1.73 m² body surface area."]],
    related: ["health.egfr", "health.body-surface-area"], icon: "FlaskConical", popularity: 30,
  }),
  med({
    id: "health.qtc", slug: "qtc-calculator", name: "QTc Calculator",
    summary: "Corrected QT interval by the Bazett, Fridericia, Framingham and Hodges formulas.",
    tags: ["qtc", "ecg", "qt interval", "cardiology", "bazett"], aliases: ["corrected qt calculator", "bazett formula", "fridericia qtc", "ecg qt correction"],
    faq: [["Why correct the QT?", "The QT interval shortens as heart rate rises, so it's corrected to a rate of 60 bpm to compare readings."]],
    related: ["health.heart-rate-zones"], icon: "Activity", popularity: 28,
  }),
  med({
    id: "health.anion-gap", slug: "anion-gap-calculator", name: "Anion Gap Calculator",
    summary: "Serum anion gap with optional potassium and the albumin-corrected gap.",
    tags: ["anion gap", "acid base", "electrolytes", "metabolic acidosis", "medical"], aliases: ["albumin corrected anion gap", "ag calculator"],
    faq: [["Why correct for albumin?", "Albumin is the main unmeasured anion; low albumin hides a raised gap."]],
    related: ["health.corrected-calcium", "health.corrected-sodium"], icon: "Scale", popularity: 26,
  }),
  med({
    id: "health.corrected-calcium", slug: "corrected-calcium-calculator", name: "Corrected Calcium Calculator",
    summary: "Total calcium corrected for low albumin (Payne formula), in mg/dL and mmol/L.",
    tags: ["corrected calcium", "albumin", "calcium", "electrolytes", "medical"], aliases: ["albumin corrected calcium", "payne formula", "adjusted calcium"],
    faq: [["Why correct calcium?", "About 40% of blood calcium is bound to albumin, so low albumin makes total calcium look low."]],
    related: ["health.anion-gap", "health.lab-units"], icon: "TestTubes", popularity: 26,
  }),
  med({
    id: "health.corrected-sodium", slug: "corrected-sodium-calculator", name: "Corrected Sodium for Glucose",
    summary: "Sodium corrected for high blood glucose with the Katz (1.6) and Hillier (2.4) factors.",
    tags: ["corrected sodium", "hyperglycemia", "sodium", "electrolytes", "dka"], aliases: ["sodium correction for glucose", "katz formula", "hillier sodium"],
    faq: [["Which factor is right?", "Both are used; Hillier's 2.4 fits better at very high glucose levels."]],
    related: ["health.anion-gap"], icon: "Droplet", popularity: 22,
  }),
  med({
    id: "health.glasgow-coma-scale", slug: "glasgow-coma-scale-calculator", name: "Glasgow Coma Scale (GCS) Calculator",
    summary: "GCS total and E-V-M breakdown from eye, verbal and motor responses.",
    tags: ["gcs", "glasgow coma scale", "consciousness", "emergency", "neurology"], aliases: ["gcs calculator", "coma scale", "gcs score"],
    faq: [["What's the lowest score?", "3, meaning no eye, verbal or motor response. The highest is 15."]],
    related: ["health.apgar"], icon: "Activity", popularity: 30,
  }),
  med({
    id: "health.apgar", slug: "apgar-score-calculator", name: "APGAR Score Calculator",
    summary: "Newborn APGAR score from appearance, pulse, grimace, activity and respiration.",
    tags: ["apgar", "newborn", "neonatal", "obstetrics", "nursing"], aliases: ["apgar calculator", "newborn score"],
    faq: [["When is it measured?", "At 1 and 5 minutes after birth, and every 5 minutes after that if the score is low."]],
    related: ["health.due-date", "health.glasgow-coma-scale"], icon: "Baby", popularity: 24,
  }),
  med({
    id: "health.ldl-cholesterol", slug: "ldl-cholesterol-calculator", name: "LDL Cholesterol Calculator",
    summary: "LDL by the Friedewald and NIH (Sampson) equations, plus non-HDL cholesterol, in mg/dL or mmol/L.",
    tags: ["ldl", "cholesterol", "lipid profile", "friedewald", "heart health"], aliases: ["friedewald formula", "calculated ldl", "non hdl cholesterol", "sampson ldl"],
    faq: [["Why two equations?", "Friedewald is the classic but fails with high triglycerides; the NIH equation stays accurate at higher levels."]],
    related: ["health.lab-units", "health.hba1c"], icon: "Heart", popularity: 30,
  }),
  med({
    id: "health.hba1c", slug: "hba1c-calculator", name: "HbA1c ↔ Average Glucose Converter",
    summary: "Convert HbA1c between % and mmol/mol and to estimated average glucose (eAG).",
    tags: ["hba1c", "a1c", "diabetes", "blood sugar", "eag"], aliases: ["a1c to average glucose", "hba1c mmol/mol", "eag calculator", "a1c converter"],
    faq: [["What does HbA1c measure?", "The share of haemoglobin with glucose attached, reflecting average blood sugar over about 2–3 months."]],
    related: ["health.lab-units", "health.ldl-cholesterol"], icon: "Droplet", popularity: 36,
  }),
  med({
    id: "health.mean-arterial-pressure", slug: "mean-arterial-pressure-calculator", name: "Mean Arterial Pressure (MAP) Calculator",
    summary: "Mean arterial pressure and pulse pressure from systolic and diastolic blood pressure.",
    tags: ["map", "blood pressure", "mean arterial pressure", "pulse pressure", "nursing"], aliases: ["map calculator", "mean arterial pressure formula"],
    faq: [["Why one third?", "At rest the heart spends about a third of each beat in systole and two thirds in diastole."]],
    related: ["health.heart-rate-zones"], icon: "Gauge", popularity: 26,
  }),
  med({
    id: "health.cha2ds2-vasc", slug: "cha2ds2-vasc-calculator", name: "CHA₂DS₂-VASc Score Calculator",
    summary: "Stroke risk score for atrial fibrillation from age, sex and medical history, point by point.",
    tags: ["cha2ds2-vasc", "atrial fibrillation", "stroke risk", "cardiology", "score"], aliases: ["chads vasc calculator", "af stroke risk score", "chads2 vasc"],
    faq: [["Does a score decide treatment?", "No. It's one input; clinicians also weigh bleeding risk and the person's preferences."]],
    related: ["health.qtc", "health.mean-arterial-pressure"], icon: "Heart", popularity: 22,
  }),
  med({
    id: "health.lab-units", slug: "lab-unit-converter", name: "Lab Value Unit Converter (mg/dL ↔ mmol/L)",
    summary: "Convert glucose, cholesterol, creatinine, calcium, vitamin D and other lab results between US and SI units.",
    tags: ["lab units", "mg/dl to mmol/l", "si units", "blood test", "conversion"], aliases: ["mg/dl to mmol/l", "glucose unit converter", "cholesterol mmol to mg", "creatinine umol to mg"],
    faq: [["Why do units differ?", "The US mostly reports mass per volume (mg/dL); most other countries use SI molar units (mmol/L)."]],
    related: ["health.hba1c", "health.egfr"], icon: "TestTubes", popularity: 34,
  }),
  med({
    id: "health.iv-drip-rate", slug: "iv-drip-rate-calculator", name: "IV Drip Rate Calculator",
    summary: "Drops per minute and mL per hour for a prescribed volume, time and giving-set drop factor.",
    tags: ["iv drip rate", "infusion", "nursing", "drops per minute", "gtt"], aliases: ["drops per minute calculator", "iv flow rate", "gtt/min calculator", "infusion rate calculator"],
    faq: [["What is the drop factor?", "How many drops make 1 mL in the giving set, printed on its packaging: commonly 10, 15, 20 or 60 (micro)."]],
    related: ["health.body-surface-area"], icon: "Droplets", popularity: 30,
  }),
];
