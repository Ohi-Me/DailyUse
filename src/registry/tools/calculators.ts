import { defineTool } from "../define";
import type { ToolInput } from "../schema";

const calc = (t: Omit<Parameters<typeof defineTool>[0], "template">) => defineTool({ ...t, template: "calculator" });

export const calculatorTools: ToolInput[] = [
  // ------------------------------------------------------------- finance
  calc({
    id: "finance.sip", slug: "sip-calculator", name: "SIP Calculator", category: "finance", group: "Savings",
    summary: "See what a monthly SIP grows to, with an optional yearly step-up and a year-by-year table.",
    tags: ["sip", "mutual fund", "investment", "returns", "step up sip"], aliases: ["mutual fund calculator", "sip return calculator", "step up sip calculator", "systematic investment plan"],
    faq: [["Are SIP returns guaranteed?", "No. Mutual fund returns vary with the market. The calculator assumes a steady yearly return so you can compare scenarios."]],
    related: ["finance.compound-interest", "finance.cagr", "finance.ppf"], icon: "TrendingUp", seoTitle: "Mutual Fund SIP Returns with Step-up", popularity: 84,
  }),
  calc({
    id: "finance.compound-interest", slug: "compound-interest-calculator", name: "Compound Interest Calculator", category: "finance", group: "Savings",
    summary: "Grow a lump sum with yearly, quarterly, monthly or daily compounding, with the effective annual rate.",
    tags: ["compound interest", "interest", "lumpsum", "savings", "investment"], aliases: ["compound interest", "lumpsum calculator", "ci calculator", "interest on interest"],
    faq: [["What is the compound interest formula?", "A = P × (1 + r/n)^(n × t), where P is the principal, r the yearly rate, n the compounding periods per year and t the years."]],
    related: ["finance.simple-interest", "finance.fd", "finance.sip"], icon: "ChartLine", seoTitle: "Daily, Monthly, Yearly Compounding", popularity: 74,
  }),
  calc({
    id: "finance.simple-interest", slug: "simple-interest-calculator", name: "Simple Interest Calculator", category: "finance", group: "Loans",
    summary: "Work out simple interest and the total amount from principal, rate and time in years or months.",
    tags: ["simple interest", "si", "interest", "principal"], aliases: ["si calculator", "simple interest formula", "interest calculator"],
    faq: [["What is the simple interest formula?", "Simple interest = Principal × Rate × Time ÷ 100, with the rate per year and the time in years."]],
    related: ["finance.compound-interest", "finance.emi"], icon: "Banknote", popularity: 62,
  }),
  calc({
    id: "finance.fd", slug: "fd-calculator", name: "FD Calculator", category: "finance", group: "Savings",
    summary: "Fixed deposit maturity amount and interest, with quarterly or monthly compounding.",
    tags: ["fd", "fixed deposit", "maturity", "bank", "interest"], aliases: ["fixed deposit calculator", "fd interest calculator", "fd maturity calculator"],
    faq: [["How do banks compound FD interest?", "Most Indian banks compound fixed deposits quarterly. Choose another option if your bank's terms differ."]],
    related: ["finance.rd", "finance.compound-interest", "finance.ppf"], icon: "PiggyBank", seoTitle: "Fixed Deposit Maturity & Interest", popularity: 76,
  }),
  calc({
    id: "finance.rd", slug: "rd-calculator", name: "RD Calculator", category: "finance", group: "Savings",
    summary: "Recurring deposit maturity value for a monthly deposit, calculated the way Indian banks do.",
    tags: ["rd", "recurring deposit", "post office rd", "maturity"], aliases: ["recurring deposit calculator", "post office rd calculator", "rd interest calculator"],
    faq: [["How is RD interest calculated?", "Each instalment earns interest compounded quarterly for the months it stays in the account. The maturity value is the sum of all instalments with their interest."]],
    related: ["finance.fd", "finance.sip"], icon: "Repeat", seoTitle: "Recurring Deposit Maturity Value", popularity: 64,
  }),
  calc({
    id: "finance.ppf", slug: "ppf-calculator", name: "PPF Calculator", category: "finance", group: "Savings",
    summary: "Public Provident Fund maturity value over 15 years or more, with a yearly breakdown.",
    tags: ["ppf", "public provident fund", "tax saving", "80c"], aliases: ["public provident fund calculator", "ppf interest calculator", "ppf maturity calculator"],
    faq: [["What is the PPF interest rate?", "The government sets it every quarter. It is 7.1% at the time of writing; change the rate field if it moves."]],
    related: ["finance.fd", "finance.sip"], icon: "Building2", seoTitle: "Public Provident Fund Maturity", popularity: 66,
  }),
  calc({
    id: "finance.cagr", slug: "cagr-calculator", name: "CAGR Calculator", category: "finance", group: "Savings",
    summary: "Compound annual growth rate between a starting and ending value over any number of years.",
    tags: ["cagr", "growth rate", "returns", "annualised"], aliases: ["compound annual growth rate", "annualized return calculator", "investment growth rate"],
    faq: [["How is CAGR different from absolute return?", "Absolute return is the total change. CAGR spreads it evenly over the years as a yearly compound rate, so periods of different lengths can be compared."]],
    related: ["finance.sip", "finance.inflation"], icon: "ChartNoAxesCombined", popularity: 58,
  }),
  calc({
    id: "finance.inflation", slug: "inflation-calculator", name: "Inflation Calculator", category: "finance", group: "Savings",
    summary: "Future cost of today's expenses, and what a future amount is worth in today's money.",
    tags: ["inflation", "purchasing power", "future value", "cost of living"], aliases: ["future value of money", "inflation adjusted value", "purchasing power calculator"],
    faq: [["What inflation rate should I use?", "India's long-run consumer inflation has been around 5–6% a year. Use a higher rate for education or healthcare costs."]],
    related: ["finance.cagr", "finance.sip"], icon: "Coins", popularity: 50,
  }),
  calc({
    id: "finance.gst", slug: "gst-calculator", name: "GST Calculator", category: "finance", group: "Tax",
    summary: "Add or remove GST at any rate, with the CGST and SGST or IGST split.",
    tags: ["gst", "tax", "cgst", "sgst", "igst", "invoice"], aliases: ["gst inclusive calculator", "reverse gst", "remove gst", "add gst", "gst amount"],
    faq: [["How do I remove GST from an inclusive price?", "Divide the price by (1 + rate ÷ 100). For ₹1,180 including 18% GST, the base price is ₹1,000 and the GST is ₹180."]],
    related: ["calculators.discount", "business.profit-margin"], icon: "Receipt", seoTitle: "Add or Remove GST, CGST/SGST", popularity: 85,
    presets: [{ id: "gst-18", label: "18%", params: { rate: "18" } }, { id: "gst-5", label: "5%", params: { rate: "5" } }],
  }),
  calc({
    id: "calculators.discount", slug: "discount-calculator", name: "Discount Calculator", category: "calculators", group: "Everyday",
    summary: "Final price and savings after a discount, including stacked offers like 20% + 10% off.",
    tags: ["discount", "sale", "offer", "price", "savings"], aliases: ["sale price calculator", "percent off calculator", "discount price"],
    faq: [["Is 20% + 10% off the same as 30% off?", "No. The second discount applies to the reduced price, so 20% + 10% is a 28% total discount."]],
    related: ["calculators.percentage", "finance.gst"], icon: "Tag", popularity: 70,
  }),
  calc({
    id: "calculators.tip", slug: "tip-calculator", name: "Tip & Split Bill Calculator", category: "calculators", group: "Everyday",
    summary: "Add a tip and split a restaurant bill between friends, with optional rounding up.",
    tags: ["tip", "split bill", "restaurant", "gratuity", "share"], aliases: ["split bill calculator", "bill splitter", "tip calculator"],
    faq: [["Should I tip on the amount before or after tax?", "Etiquette varies; many people tip on the pre-tax amount. Enter whichever amount you prefer to tip on."]],
    related: ["calculators.percentage", "calculators.discount"], icon: "HandCoins", popularity: 54,
  }),
  calc({
    id: "business.profit-margin", slug: "profit-margin-calculator", name: "Profit Margin Calculator", category: "business",
    summary: "Profit, margin and markup from cost and selling price, or the price needed for a target margin.",
    tags: ["profit", "margin", "markup", "pricing", "business"], aliases: ["markup calculator", "margin calculator", "selling price calculator", "profit percentage"],
    faq: [["What is the difference between margin and markup?", "Margin is profit divided by the selling price. Markup is profit divided by the cost. A 25% markup is a 20% margin."]],
    related: ["finance.gst", "calculators.discount"], icon: "BadgePercent", popularity: 60,
  }),

  // ------------------------------------------------------------- health
  calc({
    id: "health.bmi", slug: "bmi-calculator", name: "BMI Calculator", category: "health",
    summary: "Body mass index in kg/cm or lb/ft, with WHO or South Asian cut-offs and your healthy weight range.",
    tags: ["bmi", "body mass index", "weight", "obesity", "health"], aliases: ["body mass index calculator", "bmi chart", "healthy weight", "bmi for asian"],
    faq: [["Why are there South Asian cut-offs?", "Health risks start at a lower BMI for South Asian adults, so experts in India suggest overweight from 23 and obese from 27.5."]],
    related: ["health.calories", "health.ideal-weight", "health.body-fat"], icon: "Scale", seoTitle: "Body Mass Index with Healthy Range", popularity: 82,
  }),
  calc({
    id: "health.calories", slug: "calorie-calculator", name: "Calorie Calculator (BMR & TDEE)", category: "health",
    summary: "Daily calories to maintain, lose or gain weight, from your BMR and activity level.",
    tags: ["calories", "bmr", "tdee", "diet", "weight loss", "maintenance"], aliases: ["bmr calculator", "tdee calculator", "maintenance calories", "calorie deficit calculator"],
    faq: [["What is the difference between BMR and TDEE?", "BMR is what your body burns at complete rest. TDEE adds your daily activity, so it is the calories you need to keep your weight steady."]],
    related: ["health.bmi", "health.body-fat"], icon: "Flame", seoTitle: "BMR, TDEE & Daily Calories", popularity: 72,
  }),
  calc({
    id: "health.body-fat", slug: "body-fat-calculator", name: "Body Fat Calculator", category: "health",
    summary: "Estimate body fat percentage from a tape measure using the US Navy method.",
    tags: ["body fat", "fat percentage", "navy method", "fitness"], aliases: ["body fat percentage", "navy body fat calculator", "fat calculator"],
    faq: [["How accurate is the tape method?", "It is usually within 3–4 percentage points of lab methods such as DEXA, if you measure carefully and consistently."]],
    related: ["health.bmi", "health.calories"], icon: "Dumbbell", popularity: 52,
  }),
  calc({
    id: "health.ideal-weight", slug: "ideal-weight-calculator", name: "Ideal Weight Calculator", category: "health",
    summary: "Ideal body weight for your height from four classic formulas and the healthy BMI range.",
    tags: ["ideal weight", "healthy weight", "height weight", "ibw"], aliases: ["ideal body weight", "height to weight", "how much should i weigh"],
    faq: [["Which formula is best?", "None is perfect; they were made for drug dosing. The healthy BMI range is the most widely used guide."]],
    related: ["health.bmi", "health.calories"], icon: "HeartPulse", popularity: 50,
  }),
  calc({
    id: "health.due-date", slug: "pregnancy-due-date-calculator", name: "Pregnancy Due Date Calculator", category: "health",
    summary: "Estimated due date, current week of pregnancy and trimester from your last period.",
    tags: ["pregnancy", "due date", "edd", "trimester", "lmp"], aliases: ["due date calculator", "edd calculator", "pregnancy week calculator", "how many weeks pregnant"],
    faq: [["How is the due date worked out?", "It adds 280 days (40 weeks) to the first day of your last period (Naegele's rule), adjusted for your cycle length."]],
    related: ["date-time.age", "date-time.add-days"], icon: "Baby", seoTitle: "EDD, Week & Trimester", popularity: 60,
  }),

  // ------------------------------------------------------------- date & time
  calc({
    id: "date-time.age", slug: "age-calculator", name: "Age Calculator", category: "date-time",
    summary: "Exact age in years, months and days, total days lived and days to your next birthday.",
    tags: ["age", "birthday", "date of birth", "dob"], aliases: ["age calculator by date of birth", "how old am i", "dob calculator", "age in days"],
    faq: [["How is age calculated for someone born on 29 February?", "In years without 29 February, the birthday is taken as 28 February."]],
    related: ["date-time.date-difference", "date-time.add-days"], icon: "Cake", seoTitle: "Exact Age from Date of Birth", popularity: 88,
  }),
  calc({
    id: "date-time.date-difference", slug: "date-difference-calculator", name: "Date Difference Calculator", category: "date-time",
    summary: "Days, weeks, months and years between two dates, plus working days.",
    tags: ["date difference", "days between dates", "date duration", "countdown"], aliases: ["days between dates", "date duration calculator", "how many days until", "day counter"],
    faq: [["Should I include the end date?", "Switch it on to count both the first and last day, for example when counting days of leave."]],
    related: ["date-time.add-days", "date-time.working-days", "date-time.age"], icon: "CalendarRange", seoTitle: "Days Between Two Dates", popularity: 74,
  }),
  calc({
    id: "date-time.add-days", slug: "add-days-to-date", name: "Add or Subtract Days", category: "date-time",
    summary: "Add or subtract days, weeks, months, years or working days from any date.",
    tags: ["add days", "subtract days", "date calculator", "deadline", "due date"], aliases: ["date calculator", "add days to date", "90 days from today", "date after days"],
    faq: [["What happens when I add a month to 31 January?", "The date moves to the last day of February, because February has no 31st."]],
    related: ["date-time.date-difference", "date-time.working-days"], icon: "CalendarPlus", seoTitle: "Date Calculator, Free Online", popularity: 66,
  }),
  calc({
    id: "date-time.working-days", slug: "working-days-calculator", name: "Working Days Calculator", category: "date-time",
    summary: "Count business days between two dates, skipping weekends and your own holiday list.",
    tags: ["working days", "business days", "weekdays", "holidays"], aliases: ["business days calculator", "workdays between dates", "weekdays calculator"],
    faq: [["Can I use a six-day week?", "Yes. Choose 'Sunday only' as the weekend, or 'Friday and Saturday' for the Gulf work week."]],
    related: ["date-time.date-difference", "date-time.add-days"], icon: "CalendarCheck", popularity: 56,
  }),
  calc({
    id: "date-time.time-zone", slug: "time-zone-converter", name: "Time Zone Converter", category: "date-time",
    summary: "Convert a time between India, the US, the UK, the Gulf and other zones, with daylight saving.",
    tags: ["time zone", "ist", "est", "pst", "gmt", "utc", "meeting time"], aliases: ["ist to est", "ist to pst", "time difference", "world clock", "utc converter"],
    faq: [["Does it handle daylight saving time?", "Yes. It uses your browser's time-zone database, so the offset is correct for the exact date you pick."]],
    related: ["developer.unix-timestamp", "date-time.date-difference"], icon: "Earth", seoTitle: "IST to EST, PST, GMT & More", popularity: 70,
  }),
  calc({
    id: "developer.unix-timestamp", slug: "unix-timestamp-converter", name: "Unix Timestamp Converter", category: "developer", group: "Convert",
    secondaryCategories: ["date-time"],
    summary: "Convert Unix epoch seconds or milliseconds to a readable date, and a date back to a timestamp.",
    tags: ["unix", "timestamp", "epoch", "time", "iso 8601"], aliases: ["epoch converter", "timestamp to date", "date to timestamp", "epoch time"],
    faq: [["Seconds or milliseconds?", "Numbers with 11 or more digits are read as milliseconds, which is what JavaScript uses. Shorter ones are seconds."]],
    related: ["date-time.time-zone", "developer.json-formatter"], icon: "Hash", seoTitle: "Epoch to Date & Back", popularity: 64,
  }),

  // ------------------------------------------------------------- education & maths
  calc({
    id: "education.cgpa", slug: "cgpa-to-percentage", name: "CGPA to Percentage Converter", category: "education",
    summary: "Convert CGPA to percentage and back, with the CBSE 9.5 rule or your university's multiplier.",
    tags: ["cgpa", "percentage", "sgpa", "cbse", "grades"], aliases: ["cgpa to percentage calculator", "percentage to cgpa", "sgpa to percentage", "gpa converter"],
    faq: [["Why multiply by 9.5?", "CBSE found that 9.5 matched the average marks of students with a 10 CGPA. Many universities use their own factor, so check yours."]],
    related: ["education.attendance", "calculators.percentage"], icon: "GraduationCap", popularity: 70,
  }),
  calc({
    id: "education.attendance", slug: "attendance-calculator", name: "Attendance Calculator", category: "education",
    summary: "Your attendance percentage, classes needed to reach 75%, or classes you can still miss.",
    tags: ["attendance", "75 percent", "bunk", "classes", "college"], aliases: ["bunk calculator", "75 attendance calculator", "attendance percentage calculator"],
    faq: [["How are the classes needed worked out?", "It finds the fewest classes in a row you must attend so that attended ÷ held reaches the required percentage."]],
    related: ["education.cgpa", "calculators.percentage"], icon: "UserCheck", popularity: 62,
  }),
  calc({
    id: "calculators.average", slug: "average-calculator", name: "Average Calculator", category: "calculators", group: "Maths",
    summary: "Mean, median, mode, range and standard deviation of a list of numbers.",
    tags: ["average", "mean", "median", "mode", "standard deviation", "statistics"], aliases: ["mean calculator", "median calculator", "standard deviation calculator", "mean median mode"],
    faq: [["Sample or population standard deviation?", "Use the sample value when your numbers are a sample of a bigger group, and the population value when they are the whole group."]],
    related: ["calculators.percentage"], icon: "Sigma", popularity: 56,
  }),
  calc({
    id: "developer.number-base", slug: "number-base-converter", name: "Number Base Converter", category: "developer", group: "Convert",
    summary: "Convert between binary, octal, decimal, hexadecimal and any base up to 36, for numbers of any size.",
    tags: ["binary", "hex", "octal", "decimal", "base", "radix"], aliases: ["binary to decimal", "decimal to binary", "hex to decimal", "decimal to hex", "binary converter"],
    faq: [["Is there a size limit?", "No practical one. Numbers are handled as exact big integers, so long binary or hex values convert without rounding."]],
    related: ["developer.base64", "developer.unix-timestamp"], icon: "Binary", seoTitle: "Binary, Hex, Decimal, Octal", popularity: 62,
  }),

  // ------------------------------------------------------------- colour
  calc({
    id: "color-design.color-converter", slug: "color-converter", name: "Color Converter", category: "color-design",
    summary: "Convert colours between HEX, RGB, HSL, HSV, CMYK and OKLCH, with a colour picker.",
    tags: ["color", "colour", "hex", "rgb", "hsl", "cmyk", "oklch"], aliases: ["hex to rgb", "rgb to hex", "color picker", "hex to hsl", "colour converter"],
    faq: [["Why is CMYK marked approximate?", "Real print colours depend on the printer's colour profile. This is the standard formula without a profile."]],
    related: ["color-design.contrast-checker"], icon: "Pipette", seoTitle: "HEX, RGB, HSL, CMYK, OKLCH", popularity: 66,
  }),
  calc({
    id: "color-design.contrast-checker", slug: "contrast-checker", name: "Color Contrast Checker", category: "color-design",
    summary: "Check text and background colours against WCAG 2.2 AA and AAA contrast rules.",
    tags: ["contrast", "wcag", "accessibility", "a11y", "color"], aliases: ["wcag contrast checker", "color contrast ratio", "accessibility contrast"],
    faq: [["What ratio do I need?", "WCAG AA asks for 4.5:1 for normal text and 3:1 for large text and interface parts. AAA asks for 7:1 and 4.5:1."]],
    related: ["color-design.color-converter"], icon: "Contrast", seoTitle: "WCAG 2.2 AA & AAA Ratio", popularity: 54,
  }),
];
