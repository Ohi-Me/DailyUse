import type { ToolInput } from "../schema";

/** Calculators, finance and unit converters. */
export const numberTools: ToolInput[] = [
  {
    id: "calculators.percentage",
    slug: "percentage-calculator",
    name: "Percentage Calculator",
    summary: "Find X% of a number, what percent one number is of another, and % change.",
    description:
      "Three everyday percentage calculations in one place: a percentage of a number, what percentage one value is of another, and the percentage increase or decrease between two values, with the working shown.",
    category: "calculators",
    group: "Everyday",
    tags: ["percentage", "percent", "discount", "increase", "decrease", "marks"],
    aliases: ["percent calculator", "percentage change", "percentage increase", "what percent of", "marks percentage"],
    verbs: ["calculate", "find"],
    input: { kind: "form" },
    output: { kind: "value" },
    processing: "local",
    template: "calculator",
    howTo: [
      "Pick the question you want answered.",
      "Enter the two numbers.",
      "Read the answer and the working underneath.",
    ],
    faqs: [
      {
        q: "How do I calculate percentage change?",
        a: "Subtract the old value from the new value, divide by the old value, then multiply by 100. A negative result is a decrease.",
      },
      {
        q: "How do I find my marks percentage?",
        a: "Use 'X is what % of Y' with your marks as X and the maximum marks as Y. For 412 out of 500 the answer is 82.4%.",
      },
    ],
    related: ["finance.emi"],
    icon: "Percent",
    seo: {
      title: "Percentage Calculator – % of, % Change, Marks % | DailyUse",
      description:
        "Free percentage calculator: find X% of Y, what percent X is of Y, and percentage increase or decrease, with step-by-step working.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 86,
  },
  {
    id: "finance.emi",
    slug: "emi-calculator",
    name: "EMI Calculator",
    summary: "Monthly EMI, total interest and a full repayment schedule for any loan.",
    description:
      "Calculate the equated monthly instalment (EMI) for a home, car or personal loan from the amount, interest rate and tenure. See total interest, total payment and a year-by-year amortisation table.",
    category: "finance",
    group: "Loans",
    tags: ["emi", "loan", "home loan", "car loan", "personal loan", "interest", "amortization"],
    aliases: ["loan emi calculator", "home loan emi", "car loan emi", "loan calculator", "amortization schedule", "mortgage calculator"],
    verbs: ["calculate", "plan"],
    input: { kind: "form" },
    output: { kind: "value" },
    processing: "local",
    template: "calculator",
    howTo: [
      "Enter the loan amount.",
      "Enter the yearly interest rate and the tenure in years or months.",
      "Read the EMI, total interest and the repayment schedule.",
    ],
    faqs: [
      {
        q: "What formula is used?",
        a: "EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the loan amount, r is the monthly interest rate (annual rate ÷ 12 ÷ 100) and n is the number of months.",
      },
      {
        q: "Why is my bank's EMI slightly different?",
        a: "Banks may round each instalment, charge processing fees, or calculate interest daily. Use this result as a close estimate and confirm the final figure with your lender.",
      },
    ],
    notFor: ["Loans with changing (floating) rates over time", "Comparing prepayment scenarios (coming soon)"],
    related: ["calculators.percentage"],
    icon: "Landmark",
    seo: {
      title: "EMI Calculator – Home, Car & Personal Loan EMI | DailyUse",
      description:
        "Calculate monthly EMI, total interest and the full amortisation schedule for home, car or personal loans. Free, accurate, no sign-up.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 90,
  },
  {
    id: "converters.length",
    slug: "length-converter",
    name: "Length Converter",
    summary: "Convert between metres, feet, inches, centimetres, miles and more.",
    description:
      "Convert length and distance units instantly: millimetres, centimetres, metres, kilometres, inches, feet, yards, miles and nautical miles, using exact international definitions.",
    category: "converters",
    group: "Common",
    tags: ["length", "distance", "cm", "inch", "feet", "metre", "meter", "km", "mile"],
    aliases: ["cm to inches", "feet to meters", "inches to cm", "km to miles", "meter to feet", "height converter"],
    verbs: ["convert"],
    input: { kind: "form" },
    output: { kind: "value" },
    processing: "local",
    template: "converter",
    presets: [
      { id: "cm-to-in", label: "cm → inches", params: { from: "cm", to: "in" } },
      { id: "ft-to-m", label: "feet → metres", params: { from: "ft", to: "m" } },
      { id: "km-to-mi", label: "km → miles", params: { from: "km", to: "mi" } },
    ],
    howTo: [
      "Type a value in either box.",
      "Choose the units on each side.",
      "The other box updates instantly; use swap to reverse.",
    ],
    faqs: [
      {
        q: "How many centimetres are in an inch?",
        a: "Exactly 2.54 cm. The inch has been defined as 25.4 mm since 1959.",
      },
      {
        q: "Can I enter feet and inches together?",
        a: "Enter the value in one unit for now, for example 5.75 ft for 5 ft 9 in. A feet-and-inches height mode is planned.",
      },
    ],
    related: ["calculators.percentage"],
    icon: "Ruler",
    seo: {
      title: "Length Converter – cm, Inches, Feet, Metres, Miles | DailyUse",
      description:
        "Convert cm to inches, feet to metres, km to miles and more with exact factors. Free, instant unit conversion that works offline.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 78,
  },
];
