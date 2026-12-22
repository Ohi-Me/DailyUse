/** Time-of-day logic for the home page window. Pure, so the server never needs to know the visitor's clock. */
export type Phase = "dawn" | "day" | "dusk" | "night";
export type Slot = "morning" | "work" | "evening" | "night";

const clamp = (m: number) => ((Math.round(m) % 1440) + 1440) % 1440;

export function phaseAt(minutes: number): Phase {
  const h = clamp(minutes) / 60;
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}

/** Sun (6:00 to 18:00) or moon (18:00 to 6:00): x from 0 to 1 across the window, y from 0 (horizon) to 1 (top). */
export function skyBody(minutes: number): { body: "sun" | "moon"; x: number; y: number } {
  const m = clamp(minutes);
  const sun = m >= 360 && m < 1080;
  const x = (sun ? m - 360 : (m - 1080 + 1440) % 1440) / 720;
  return { body: sun ? "sun" : "moon", x, y: Math.sin(Math.PI * x) };
}

export function slotAt(minutes: number): Slot {
  const h = clamp(minutes) / 60;
  if (h >= 5 && h < 9) return "morning";
  if (h >= 9 && h < 17) return "work";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

export function greetingAt(minutes: number): string {
  const h = clamp(minutes) / 60;
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 17) return "Good afternoon";
  if (h >= 17 && h < 22) return "Good evening";
  return "Up late";
}

export function clockText(minutes: number): string {
  const m = clamp(minutes), h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** Tools set out on the window sill for each part of the day. */
export const SLOT_TOOLS: Record<Slot, { title: string; slugs: string[] }> = {
  morning: { title: "To start the day", slugs: ["study-planner", "water-intake-calculator", "fuel-cost-calculator", "sunrise-sunset-calculator"] },
  work: { title: "For the working day", slugs: ["merge-pdf", "compress-image", "word-counter", "invoice-generator"] },
  evening: { title: "For the evening", slugs: ["bill-splitter", "recipe-scaler", "calories-burned-calculator", "spin-the-wheel"] },
  night: { title: "Before you sleep", slugs: ["sleep-calculator", "spaced-repetition-revision-scheduler", "subscription-cost-calculator", "moon-phase-calculator"] },
};

/** "Pick what fits you" on the home page. */
export const AUDIENCES: { id: string; label: string; icon: string; slugs: string[] }[] = [
  { id: "popular", label: "Popular", icon: "Flame", slugs: [] },
  { id: "student", label: "Student", icon: "GraduationCap", slugs: ["sgpa-cgpa-calculator", "attendance-calculator", "timetable-maker", "maths-formulas", "scientific-calculator", "python-cheat-sheet", "english-tenses-chart", "marks-percentage-calculator"] },
  { id: "exams", label: "Exam prep", icon: "Landmark", slugs: ["upsc-answer-writing-practice", "important-articles-of-indian-constitution", "important-days-list", "negative-marking-calculator", "study-planner", "one-word-substitution", "upsc-age-limit-calculator", "country-capitals-and-currencies"] },
  { id: "job", label: "Job seeker", icon: "Briefcase", slugs: ["resume-builder", "cover-letter-generator", "hr-interview-questions", "resume-action-verbs", "salary-hike-calculator", "job-offer-comparison-calculator", "notice-period-calculator", "salary-calculator"] },
  { id: "money", label: "Money", icon: "Coins", slugs: ["income-tax-calculator", "sip-calculator", "emi-calculator", "gst-calculator", "ppf-calculator", "hra-exemption-calculator", "50-30-20-budget-calculator", "home-buying-cost-calculator"] },
  { id: "family", label: "Family and health", icon: "Baby", slugs: ["period-tracker", "pregnancy-due-date-calculator", "baby-vaccination-schedule", "blood-group-compatibility", "medicine-refill-calculator", "recipe-scaler", "child-education-cost-calculator", "bmi-calculator"] },
  { id: "shop", label: "Shop or business", icon: "Store", slugs: ["invoice-generator", "upi-qr-code-generator", "online-seller-profit-calculator", "gstin-validator", "profit-margin-calculator", "reorder-point-calculator", "receipt-generator", "journal-entries-examples"] },
  { id: "developer", label: "Developer", icon: "Code", slugs: ["json-formatter", "regex-tester", "jwt-generator", "cron-expression-generator", "sql-cheat-sheet", "base64-encode-decode", "code-to-image", "css-cheat-sheet"] },
  { id: "creator", label: "Creator", icon: "Image", slugs: ["compress-image", "crop-image", "color-palette-generator", "fancy-text-generator", "youtube-earnings-calculator", "engagement-rate-calculator", "css-gradient-generator", "video-file-size-calculator"] },
];
