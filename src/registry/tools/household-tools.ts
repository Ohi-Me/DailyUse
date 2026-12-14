import { defineTool } from "../define";
import type { ToolInput } from "../schema";

const calc = (t: Omit<Parameters<typeof defineTool>[0], "template">) => defineTool({ ...t, template: "calculator", addedAt: "2026-12-14" });

export const householdTools: ToolInput[] = [
  calc({
    id: "finance.debt-payoff", slug: "debt-payoff-calculator", name: "Debt Payoff Calculator (Avalanche & Snowball)", category: "finance", group: "Loans",
    summary: "Plan paying off several debts with the avalanche or snowball method: debt-free date, interest and payoff order.",
    tags: ["debt", "payoff", "snowball", "avalanche", "credit card"], aliases: ["debt snowball calculator", "debt avalanche calculator", "pay off debt faster", "debt free date"],
    faq: [["Avalanche or snowball?", "Avalanche (highest interest first) costs the least. Snowball (smallest balance first) gives quick wins that help some people stick with it."]],
    related: ["finance.credit-card", "finance.loan-prepayment"], icon: "Banknote", popularity: 52,
  }),
  calc({
    id: "finance.loan-affordability", slug: "loan-affordability-calculator", name: "Loan Affordability Calculator", category: "finance", group: "Loans",
    summary: "How big a home or personal loan you can afford from your income, existing EMIs, rate and term.",
    tags: ["loan eligibility", "home loan", "affordability", "emi", "foir"], aliases: ["how much loan can i get", "home loan eligibility calculator", "how much house can i afford"],
    faq: [["What is FOIR?", "Fixed obligations to income ratio: the share of your monthly income that can go to all EMIs. Banks usually cap it at 40–60%."]],
    related: ["finance.emi", "finance.loan-prepayment"], icon: "House", popularity: 56,
  }),
  calc({
    id: "finance.savings-goal", slug: "savings-goal-calculator", name: "Savings Goal Calculator (Time to Goal)", category: "finance", group: "Savings",
    summary: "How many months until you reach a savings goal, from what you have, what you save and the interest you earn.",
    tags: ["savings goal", "time to save", "target", "deposit"], aliases: ["how long to save", "savings goal planner", "time to reach savings goal"],
    faq: [["How is interest added?", "Monthly, on the balance at the start of each month, with your saving added at the end of the month."]],
    related: ["finance.goal-sip", "finance.emergency-fund"], icon: "Target", popularity: 48,
  }),
  calc({
    id: "finance.subscription-cost", slug: "subscription-cost-calculator", name: "Subscription Cost Calculator", category: "finance", group: "Planning",
    summary: "Add up streaming, apps, gym and other subscriptions to see what they really cost per month, year and five years.",
    tags: ["subscriptions", "streaming", "monthly cost", "budget"], aliases: ["subscription tracker", "how much do my subscriptions cost", "yearly subscription cost"],
    faq: [["Is my list saved?", "No. Everything stays on this page while it's open; nothing is uploaded or stored."]],
    related: ["finance.budget-50-30-20"], icon: "CalendarRange", popularity: 40,
  }),
  calc({
    id: "finance.net-worth", slug: "net-worth-calculator", name: "Net Worth Calculator", category: "finance", group: "Planning",
    summary: "Total your assets and loans to see your net worth, debt-to-asset ratio and liquid assets.",
    tags: ["net worth", "assets", "liabilities", "wealth"], aliases: ["calculate net worth", "personal balance sheet", "how much am i worth"],
    faq: [["Should I include my home?", "Yes, at a realistic sale value, with its loan under liabilities. Liquid assets (cash and investments) show what you could use quickly."]],
    related: ["finance.emergency-fund", "finance.retirement"], icon: "Wallet", popularity: 44,
  }),
  calc({
    id: "finance.pay-converter", slug: "hourly-to-salary-calculator", name: "Hourly to Salary Converter", category: "finance", group: "Planning",
    summary: "Convert pay between hourly, daily, weekly, monthly and yearly, with your own hours and paid weeks.",
    tags: ["hourly", "salary", "wage", "annual", "monthly"], aliases: ["hourly to annual salary", "salary to hourly", "monthly to yearly salary", "wage converter"],
    faq: [["Is this before tax?", "Yes. It converts gross pay; use the salary calculator to estimate take-home pay."]],
    related: ["finance.salary", "business.freelance-rate"], icon: "Clock3", popularity: 50,
  }),
  calc({
    id: "finance.rule-of-72", slug: "rule-of-72-calculator", name: "Rule of 72 (Doubling Time)", category: "finance", group: "Savings",
    summary: "How long money takes to double (or triple) at a given return, exactly and by the rule of 72.",
    tags: ["rule of 72", "doubling", "compound", "return"], aliases: ["money doubling calculator", "how long to double money", "rule of 72"],
    faq: [["Why 72?", "72 divides neatly by many rates and gives a close estimate of ln(2) ÷ ln(1 + r) for everyday returns."]],
    related: ["finance.compound-interest", "finance.cagr"], icon: "TrendingUp", popularity: 38,
  }),
  calc({
    id: "business.break-even", slug: "break-even-calculator", name: "Break-Even Calculator", category: "business",
    summary: "Units and sales you need to cover fixed costs, contribution margin and profit at your expected sales.",
    tags: ["break even", "fixed costs", "contribution margin", "business"], aliases: ["break even point calculator", "break even analysis", "how many units to break even"],
    faq: [["What counts as a variable cost?", "Costs that rise with each sale: materials, packaging, payment fees, delivery. Rent and salaries are fixed."]],
    related: ["business.profit-margin", "business.markup"], icon: "Scale", popularity: 46,
  }),
  calc({
    id: "business.markup", slug: "markup-calculator", name: "Markup & Selling Price Calculator", category: "business",
    summary: "Selling price from cost with a markup or target margin, plus price with GST/VAT and the difference between the two.",
    tags: ["markup", "margin", "selling price", "pricing"], aliases: ["markup calculator", "selling price calculator", "cost plus pricing", "markup vs margin"],
    faq: [["Markup or margin?", "Markup is profit as a share of cost; margin is profit as a share of price. The same profit is always a bigger markup than margin."]],
    related: ["business.profit-margin", "calculators.discount"], icon: "Tag", popularity: 48,
  }),
  calc({
    id: "business.freelance-rate", slug: "freelance-rate-calculator", name: "Freelance Hourly Rate Calculator", category: "business",
    summary: "The hourly and day rate you need as a freelancer, from target income, costs, tax, time off and billable hours.",
    tags: ["freelance", "hourly rate", "consulting", "day rate"], aliases: ["freelance rate calculator", "how much to charge per hour", "consultant day rate"],
    faq: [["Why only bill part of my hours?", "Freelancers spend time on sales, admin and learning. 60–70% billable is typical."]],
    related: ["finance.pay-converter", "business.markup"], icon: "Briefcase", popularity: 42,
  }),
  calc({
    id: "business.customer-ltv", slug: "customer-lifetime-value-calculator", name: "Customer Lifetime Value (LTV) Calculator", category: "business",
    summary: "Lifetime value of a customer from order value, frequency, margin and retention, with LTV:CAC and payback time.",
    tags: ["ltv", "clv", "cac", "customers", "marketing"], aliases: ["clv calculator", "ltv cac ratio", "customer value calculator"],
    faq: [["What is a good LTV:CAC ratio?", "About 3:1 or more. Below 1:1 you lose money on every customer you acquire."]],
    related: ["business.break-even"], icon: "Users", popularity: 34,
  }),
  calc({
    id: "calculators.bill-splitter", slug: "bill-splitter", name: "Itemised Bill Splitter", category: "calculators", group: "Everyday",
    summary: "Split a restaurant or grocery bill by who had what, with tax, tip and delivery shared fairly.",
    tags: ["split bill", "restaurant", "share", "friends"], aliases: ["split the bill", "bill split calculator", "who owes what", "split restaurant bill"],
    faq: [["How are tax and tip shared?", "In proportion to each person's items, so someone who ordered more pays more of the tax and tip."]],
    related: ["calculators.tip", "calculators.rent-split"], icon: "Receipt", popularity: 54,
  }),
  calc({
    id: "calculators.recipe-scaler", slug: "recipe-scaler", name: "Recipe Scaler", category: "calculators", group: "Everyday",
    summary: "Scale a recipe's ingredients up or down for any number of servings, with kitchen-friendly fractions.",
    tags: ["recipe", "servings", "cooking", "ingredients", "scale"], aliases: ["recipe converter servings", "double a recipe", "halve a recipe", "scale recipe"],
    faq: [["Which amounts can it read?", "Whole numbers, decimals, fractions like 1 1/2 or ½, and ranges like 1–2 at the start of each line."]],
    related: ["converters.cooking"], icon: "Apple", popularity: 46,
  }),
  calc({
    id: "fun.pet-age", slug: "dog-age-calculator", name: "Dog & Cat Age in Human Years", category: "fun",
    summary: "Convert your dog's or cat's age into human years by size, with its life stage.",
    tags: ["dog age", "cat age", "pet", "human years"], aliases: ["dog years calculator", "cat age calculator", "dog age in human years"],
    faq: [["Is one dog year seven human years?", "No. Dogs and cats age fast in their first two years (about 24 human years) and more slowly after that; big dogs age faster."]],
    related: ["fun.random-picker"], icon: "Heart", popularity: 50,
  }),
];

export const businessTools: ToolInput[] = [
  calc({
    id: "business.ab-test-significance", slug: "ab-test-significance-calculator", name: "A/B Test Significance Calculator", category: "business",
    summary: "Check whether variant B really beats A: conversion rates, uplift, p-value and a clear verdict.",
    tags: ["ab test", "split test", "significance", "conversion", "p-value"], aliases: ["split test calculator", "ab test calculator", "statistical significance calculator"],
    faq: [["How many visitors do I need?", "Enough that each version gets at least a few hundred conversions for small uplifts; decide the size before you start."]],
    related: ["business.ad-metrics", "calculators.sample-size"], icon: "FlaskConical", popularity: 44,
  }),
  calc({
    id: "business.ad-metrics", slug: "cpm-cpc-ctr-calculator", name: "Ad Metrics Calculator (CPM, CPC, CTR, CPA, ROAS)", category: "business",
    summary: "Work out CPM, CTR, CPC, conversion rate, CPA and ROAS from your ad spend, views, clicks and sales.",
    tags: ["cpm", "cpc", "ctr", "roas", "ads"], aliases: ["roas calculator", "cpc calculator", "cpm calculator", "ctr calculator", "cpa calculator"],
    faq: [["What is a good ROAS?", "It depends on your margin: at a 40% margin you need at least 2.5× just to break even on the product cost."]],
    related: ["business.ab-test-significance", "business.customer-ltv"], icon: "Target", popularity: 48,
  }),
  calc({
    id: "business.runway", slug: "startup-runway-calculator", name: "Startup Runway Calculator", category: "business",
    summary: "How many months your cash lasts with your spending, revenue and growth, month by month.",
    tags: ["runway", "burn rate", "startup", "cash"], aliases: ["burn rate calculator", "cash runway", "how long will my money last business"],
    faq: [["What's the difference between gross and net burn?", "Gross burn is all spending; net burn is spending minus revenue, which is what actually drains the bank."]],
    related: ["business.break-even"], icon: "Rocket", popularity: 36,
  }),
  calc({
    id: "business.nps", slug: "net-promoter-score-calculator", name: "Net Promoter Score (NPS) Calculator", category: "business",
    summary: "Calculate your Net Promoter Score from promoters, passives and detractors, with the breakdown.",
    tags: ["nps", "net promoter score", "survey", "customers"], aliases: ["nps score calculator", "customer nps"],
    faq: [["How is NPS worked out?", "Percentage of promoters (9–10) minus percentage of detractors (0–6). Passives count only in the total."]],
    related: ["business.churn"], icon: "Award", popularity: 34,
  }),
  calc({
    id: "business.churn", slug: "churn-rate-calculator", name: "Churn & Retention Rate Calculator", category: "business",
    summary: "Customer churn and retention rates, net growth, average lifetime and the revenue lost.",
    tags: ["churn", "retention", "subscribers", "saas"], aliases: ["customer churn calculator", "retention rate calculator", "subscriber churn"],
    faq: [["What churn rate is normal?", "For monthly subscriptions, 3–7% is common; under 2% is excellent for business software."]],
    related: ["business.customer-ltv", "business.nps"], icon: "Users", popularity: 36,
  }),
  calc({
    id: "business.eoq", slug: "eoq-reorder-point-calculator", name: "EOQ & Reorder Point Calculator", category: "business",
    summary: "Economic order quantity and reorder point for stock: how much to order and when.",
    tags: ["eoq", "inventory", "reorder point", "stock"], aliases: ["economic order quantity", "reorder level calculator", "inventory calculator"],
    faq: [["What does EOQ balance?", "The cost of placing orders against the cost of holding stock; EOQ is where the two are lowest together."]],
    related: ["business.break-even"], icon: "Box", popularity: 30,
  }),
  calc({
    id: "business.meeting-cost", slug: "meeting-cost-calculator", name: "Meeting Cost Calculator", category: "business",
    summary: "What a meeting really costs in salary time, per minute and per year if it repeats.",
    tags: ["meeting", "cost", "productivity", "salary"], aliases: ["cost of a meeting", "meeting cost per hour"],
    faq: [["Is this exact?", "It's an estimate from average salary plus overhead, but it makes the cost of recurring meetings visible."]],
    related: ["finance.pay-converter"], icon: "Clock3", popularity: 34,
  }),
];
