/** Fitness and wellbeing formulas, with the published source named on each. Pure functions. */
import type { Sex } from "./body";

export const DIETS = {
  balanced: { label: "Balanced (30/40/30)", p: 30, c: 40, f: 30 },
  "high-protein": { label: "High protein (40/30/30)", p: 40, c: 30, f: 30 },
  "low-carb": { label: "Low carb (40/20/40)", p: 40, c: 20, f: 40 },
  keto: { label: "Keto (25/5/70)", p: 25, c: 5, f: 70 },
  endurance: { label: "Endurance (20/55/25)", p: 20, c: 55, f: 25 },
} as const;

/** Grams from calories: protein and carbs 4 kcal/g, fat 9 kcal/g. */
export function macros(kcal: number, p: number, c: number, f: number) {
  return { protein: (kcal * p) / 100 / 4, carbs: (kcal * c) / 100 / 4, fat: (kcal * f) / 100 / 9 };
}

/** Lean body mass (kg) by the Boer, James and Hume formulas. Weight in kg, height in cm. */
export function leanBodyMass(sex: Sex, kg: number, cm: number) {
  const m = sex === "male";
  return {
    boer: m ? 0.407 * kg + 0.267 * cm - 19.2 : 0.252 * kg + 0.473 * cm - 48.3,
    james: m ? 1.1 * kg - 128 * (kg / cm) ** 2 : 1.07 * kg - 148 * (kg / cm) ** 2,
    hume: m ? 0.3281 * kg + 0.33929 * cm - 29.5336 : 0.29569 * kg + 0.41813 * cm - 43.2933,
  };
}

/** Waist-to-hip ratio with the WHO cut-offs (0.90 men, 0.85 women). */
export function waistHip(sex: Sex, waist: number, hip: number) {
  const ratio = waist / hip;
  const cut = sex === "male" ? 0.9 : 0.85;
  return { ratio, cut, high: ratio >= cut };
}

export const HR_ZONES = [
  { name: "Zone 1 · Recovery", lo: 50, hi: 60 },
  { name: "Zone 2 · Endurance", lo: 60, hi: 70 },
  { name: "Zone 3 · Tempo", lo: 70, hi: 80 },
  { name: "Zone 4 · Threshold", lo: 80, hi: 90 },
  { name: "Zone 5 · Maximum", lo: 90, hi: 100 },
];

/** Heart-rate zones from max HR (220 − age or Tanaka 208 − 0.7 × age); Karvonen if a resting HR is given. */
export function heartZones(age: number, formula: "fox" | "tanaka", resting?: number) {
  const max = formula === "tanaka" ? 208 - 0.7 * age : 220 - age;
  const at = (pct: number) => (resting ? resting + ((max - resting) * pct) / 100 : (max * pct) / 100);
  return { max, zones: HR_ZONES.map((z) => ({ ...z, from: Math.round(at(z.lo)), to: Math.round(at(z.hi)) })) };
}

/** Riegel's race-time prediction: T2 = T1 × (D2 / D1)^1.06. */
export const riegel = (seconds: number, fromKm: number, toKm: number) => seconds * (toKm / fromKm) ** 1.06;

/** One-rep max estimates. Most accurate for 10 reps or fewer. */
export function oneRepMax(weight: number, reps: number) {
  if (reps === 1) return { epley: weight, brzycki: weight, lombardi: weight, average: weight };
  const epley = weight * (1 + reps / 30);
  const brzycki = (weight * 36) / (37 - reps);
  const lombardi = weight * reps ** 0.1;
  return { epley, brzycki, lombardi, average: (epley + brzycki + lombardi) / 3 };
}

/** MET values from the 2011 Compendium of Physical Activities. */
export const ACTIVITIES: { value: string; label: string; met: number }[] = [
  { value: "walk-slow", label: "Walking, slow (3 km/h)", met: 2.8 },
  { value: "walk", label: "Walking, brisk (5.6 km/h)", met: 4.3 },
  { value: "run-8", label: "Running, 8 km/h", met: 8.3 },
  { value: "run-10", label: "Running, 10 km/h", met: 9.8 },
  { value: "run-12", label: "Running, 12 km/h", met: 11.8 },
  { value: "cycle-easy", label: "Cycling, leisure (< 16 km/h)", met: 4.0 },
  { value: "cycle", label: "Cycling, moderate (19–22 km/h)", met: 8.0 },
  { value: "swim", label: "Swimming, moderate laps", met: 5.8 },
  { value: "yoga", label: "Yoga (hatha)", met: 2.5 },
  { value: "weights", label: "Weight training, vigorous", met: 6.0 },
  { value: "skipping", label: "Skipping rope, moderate", met: 11.8 },
  { value: "dance", label: "Dancing, aerobic", met: 7.3 },
  { value: "cricket", label: "Cricket (batting, bowling)", met: 4.8 },
  { value: "badminton", label: "Badminton, social", met: 5.5 },
  { value: "football", label: "Football, casual", met: 7.0 },
  { value: "stairs", label: "Climbing stairs", met: 8.8 },
  { value: "housework", label: "Housework, general cleaning", met: 3.3 },
];

/** kcal = MET × 3.5 × kg ÷ 200 per minute. */
export const metCalories = (met: number, kg: number, minutes: number) => (met * 3.5 * kg * minutes) / 200;

/** A daily water estimate: 35 ml per kg, 350 ml per 30 minutes of exercise, 500 ml extra in hot weather. */
export function waterIntake(kg: number, exerciseMin: number, hot: boolean) {
  const ml = kg * 35 + (exerciseMin / 30) * 350 + (hot ? 500 : 0);
  return { ml, glasses: ml / 250 };
}

/**
 * Ovulation is taken as 14 days before the next period; the fertile window is the 5 days
 * before ovulation and the day after. Dates are UTC midnights.
 */
export function ovulation(lmp: Date, cycleDays: number, cycles = 3) {
  const DAY = 86_400_000;
  return Array.from({ length: cycles }, (_, k) => {
    const start = new Date(lmp.getTime() + k * cycleDays * DAY);
    const next = new Date(start.getTime() + cycleDays * DAY);
    const ov = new Date(next.getTime() - 14 * DAY);
    return { period: start, ovulation: ov, fertileFrom: new Date(ov.getTime() - 5 * DAY), fertileTo: new Date(ov.getTime() + DAY), nextPeriod: next };
  });
}
