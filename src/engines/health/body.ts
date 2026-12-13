/**
 * Body measurements. These are screening estimates, not a diagnosis; the UI says so.
 * Lengths in cm, weights in kg.
 */

export type Sex = "male" | "female";

/** WHO adult cut-offs, or the lower ones recommended for South Asian adults. */
export function bmi(kg: number, cm: number, scale: "who" | "asian" = "who") {
  const m = cm / 100;
  const value = kg / (m * m);
  const [over, obese] = scale === "asian" ? [23, 27.5] : [25, 30];
  const category = value < 18.5 ? "Underweight" : value < over ? "Healthy weight" : value < obese ? "Overweight" : "Obese";
  return { value, category, healthyMin: 18.5 * m * m, healthyMax: (over - 0.1) * m * m };
}

/** Mifflin–St Jeor resting energy, kcal/day. */
export function bmr(sex: Sex, kg: number, cm: number, age: number): number {
  return 10 * kg + 6.25 * cm - 5 * age + (sex === "male" ? 5 : -161);
}

export const ACTIVITY = [
  { value: "1.2", label: "Little or no exercise" },
  { value: "1.375", label: "Light: 1–3 days a week" },
  { value: "1.55", label: "Moderate: 3–5 days a week" },
  { value: "1.725", label: "Hard: 6–7 days a week" },
  { value: "1.9", label: "Very hard: physical job or twice a day" },
] as const;

/** US Navy tape method. Returns body fat %. Women also need the hip measurement. */
export function bodyFatNavy(sex: Sex, cm: number, neck: number, waist: number, hip = 0): number {
  if (sex === "male") {
    return 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(cm)) - 450;
  }
  return 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(cm)) - 450;
}

/** Classic ideal-weight formulas (kg). They take height over 5 ft in inches. */
export function idealWeight(sex: Sex, cm: number) {
  const over = cm / 2.54 - 60;
  const male = sex === "male";
  return {
    devine: (male ? 50 : 45.5) + 2.3 * over,
    robinson: (male ? 52 : 49) + (male ? 1.9 : 1.7) * over,
    miller: (male ? 56.2 : 53.1) + (male ? 1.41 : 1.36) * over,
    hamwi: (male ? 48 : 45.5) + (male ? 2.7 : 2.2) * over,
  };
}
