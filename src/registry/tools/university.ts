import { defineTool } from "../define";
import type { ToolInput } from "../schema";

/** Wave 3 university statistics and grading (configs in src/tool-ui/configs/university.ts). */
type Input = Omit<Parameters<typeof defineTool>[0], "template" | "category" | "group">;
const stat = (t: Input) => defineTool({ ...t, template: "calculator", category: "calculators", group: "Statistics" });
const edu = (t: Input) => defineTool({ ...t, template: "calculator", category: "education" });

export const universityTools: ToolInput[] = [
  stat({
    id: "calculators.t-test", slug: "t-test-calculator", name: "t-Test Calculator",
    summary: "One-sample, paired and two-sample (Welch or Student) t-tests from raw data, with p-values, CI and Cohen's d.",
    tags: ["t-test", "hypothesis test", "p-value", "statistics", "welch"], aliases: ["student t test", "paired t test calculator", "two sample t test", "welch t test", "p value calculator"],
    faq: [["Welch or Student?", "Welch's test doesn't assume equal variances and is the safer default; Student's pooled test is fine when the spreads are similar."], ["One- or two-tailed?", "Use two-tailed unless you decided the direction of the effect before collecting data."]],
    related: ["calculators.anova", "calculators.confidence-interval"], icon: "ChartBar", popularity: 42,
  }),
  stat({
    id: "calculators.chi-square", slug: "chi-square-calculator", name: "Chi-Square Test Calculator",
    summary: "Chi-square test of independence or goodness of fit, with p-value, expected counts and Cramér's V.",
    tags: ["chi-square", "contingency table", "goodness of fit", "independence", "statistics"], aliases: ["chi square test", "contingency table calculator", "goodness of fit test", "chi2 calculator"],
    faq: [["What if expected counts are small?", "The test is unreliable when expected counts fall below 5; the calculator warns you. Fisher's exact test suits small 2 × 2 tables."]],
    related: ["calculators.t-test", "calculators.probability"], icon: "Grid3x3", popularity: 36,
  }),
  stat({
    id: "calculators.anova", slug: "anova-calculator", name: "One-Way ANOVA Calculator",
    summary: "Compare the means of three or more groups: F statistic, p-value, full ANOVA table and η².",
    tags: ["anova", "f test", "analysis of variance", "compare means", "statistics"], aliases: ["one way anova", "f statistic calculator", "analysis of variance calculator"],
    faq: [["Why not several t-tests?", "Each extra t-test raises the chance of a false positive. ANOVA tests all groups at once."]],
    related: ["calculators.t-test"], icon: "ChartNoAxesCombined", popularity: 30,
  }),
  stat({
    id: "calculators.correlation", slug: "correlation-coefficient-calculator", name: "Correlation Coefficient Calculator",
    summary: "Pearson r, Spearman ρ, r², covariance and significance for two lists of numbers.",
    tags: ["correlation", "pearson", "spearman", "covariance", "statistics"], aliases: ["pearson correlation calculator", "spearman rank correlation", "r value calculator", "covariance calculator"],
    faq: [["Pearson or Spearman?", "Pearson for straight-line relationships between measurements; Spearman for ranks or any steadily rising or falling relationship."]],
    related: ["calculators.linear-regression"], icon: "ChartLine", popularity: 36,
  }),
  stat({
    id: "calculators.linear-regression", slug: "linear-regression-calculator", name: "Linear Regression Calculator",
    summary: "Least-squares line of best fit with slope, intercept, R², slope significance and predictions with intervals.",
    tags: ["regression", "line of best fit", "least squares", "trend line", "statistics"], aliases: ["line of best fit calculator", "least squares regression", "trendline calculator", "y = mx + c from data"],
    faq: [["What does R² mean?", "The share of the variation in Y explained by the line: 0.8 means 80%."]],
    related: ["calculators.correlation", "calculators.slope-distance"], icon: "TrendingUp", popularity: 38,
  }),
  stat({
    id: "calculators.confidence-interval", slug: "confidence-interval-calculator", name: "Confidence Interval Calculator",
    summary: "Confidence intervals for a mean (t-based) or a proportion (Wilson and Wald), with margin of error.",
    tags: ["confidence interval", "margin of error", "statistics", "survey", "proportion"], aliases: ["margin of error calculator", "95 confidence interval", "ci for proportion", "ci for mean"],
    faq: [["What does a 95% interval mean?", "If you repeated the study many times, about 95% of such intervals would contain the true value."]],
    related: ["calculators.sample-size", "calculators.t-test"], icon: "Target", popularity: 36,
  }),
  stat({
    id: "calculators.normal-distribution", slug: "normal-distribution-calculator", name: "Normal Distribution Calculator",
    summary: "Probabilities below, above or between values for any normal distribution, and the value at any percentile.",
    tags: ["normal distribution", "bell curve", "z table", "probability", "percentile"], aliases: ["bell curve calculator", "z table calculator", "normal probability", "gaussian distribution"],
    faq: [["What's the 68-95-99.7 rule?", "About 68% of values lie within 1 standard deviation of the mean, 95% within 2, and 99.7% within 3."]],
    related: ["calculators.z-score", "calculators.quartiles"], icon: "Activity", popularity: 38,
  }),
  stat({
    id: "calculators.binomial-distribution", slug: "binomial-distribution-calculator", name: "Binomial Distribution Calculator",
    summary: "Exactly, at most or at least k successes in n trials, with mean, variance and the full table.",
    tags: ["binomial distribution", "bernoulli", "probability", "trials", "class 12"], aliases: ["binomial probability calculator", "probability of k successes", "binomial pmf cdf"],
    faq: [["When is it binomial?", "A fixed number of independent trials, each a yes/no with the same chance of success."]],
    related: ["calculators.poisson-distribution", "calculators.probability"], icon: "ChartBar", popularity: 32,
  }),
  stat({
    id: "calculators.poisson-distribution", slug: "poisson-distribution-calculator", name: "Poisson Distribution Calculator",
    summary: "Probability of a number of events in an interval given the average rate λ.",
    tags: ["poisson", "events", "rate", "probability", "queue"], aliases: ["poisson probability calculator", "poisson pmf", "events per hour probability"],
    faq: [["When should I use Poisson?", "For counts of independent events over time or space at a steady average rate, like calls per hour or typos per page."]],
    related: ["calculators.binomial-distribution"], icon: "ChartBar", popularity: 26,
  }),
  stat({
    id: "calculators.quartiles", slug: "quartile-calculator", name: "Quartile, Percentile & IQR Calculator",
    summary: "Five-number summary, interquartile range, outliers, percentile rank of a value and the value at any percentile.",
    tags: ["quartile", "percentile", "iqr", "outliers", "box plot"], aliases: ["percentile calculator", "iqr calculator", "five number summary", "outlier calculator", "box plot calculator"],
    faq: [["How are outliers found?", "Values more than 1.5 × IQR below Q1 or above Q3."]],
    related: ["calculators.average", "calculators.normal-distribution"], icon: "ChartPie", popularity: 34,
  }),
  edu({
    id: "education.gpa-calculator", slug: "gpa-calculator", name: "GPA Calculator (4.0 scale)",
    summary: "Term and cumulative GPA on the US 4.0 scale from letter grades and credit hours.",
    tags: ["gpa", "4.0 scale", "college", "grades", "credits"], aliases: ["college gpa calculator", "cumulative gpa calculator", "semester gpa", "letter grade to gpa"],
    faq: [["How is GPA calculated?", "Multiply each course's grade points by its credits, add them up, and divide by total credits."]],
    related: ["education.sgpa-cgpa", "education.weighted-grade"], icon: "GraduationCap", popularity: 46,
  }),
  edu({
    id: "education.sgpa-cgpa", slug: "sgpa-cgpa-calculator", name: "SGPA & CGPA Calculator (10-point)",
    summary: "SGPA from subject grades and credits, and CGPA from semester SGPAs, on the Indian 10-point CBCS scale.",
    tags: ["sgpa", "cgpa", "cbcs", "university", "grade points"], aliases: ["sgpa calculator", "cgpa calculator", "aktu sgpa", "vtu sgpa calculator", "credit grade point"],
    faq: [["How is CGPA calculated?", "Each semester's SGPA is weighted by its credits: CGPA = Σ(SGPA × credits) ÷ Σcredits."]],
    related: ["education.cgpa", "education.gpa-calculator"], icon: "Award", popularity: 48,
  }),
  edu({
    id: "education.uk-degree-classification", slug: "uk-degree-classification-calculator", name: "UK Degree Classification Calculator",
    summary: "Your weighted average and degree class (First, 2:1, 2:2, Third), and what you need in the final year for the next class.",
    tags: ["degree classification", "first class", "2:1", "uk university", "honours"], aliases: ["uni grade calculator uk", "what degree will i get", "2:1 calculator", "first class degree calculator"],
    faq: [["How are years weighted?", "It varies: 1:2 (33:67) and 25:75 between second and final year are common. Check your course handbook."]],
    related: ["education.gpa-calculator", "education.german-grade"], icon: "School", popularity: 30,
  }),
  edu({
    id: "education.german-grade", slug: "german-grade-calculator", name: "German Grade Converter (Bavarian formula)",
    summary: "Convert a grade from any scale to the German 1.0–5.0 system using the modified Bavarian formula.",
    tags: ["german grade", "bavarian formula", "study in germany", "grade conversion", "uni-assist"], aliases: ["modified bavarian formula", "indian cgpa to german grade", "german gpa calculator"],
    faq: [["What is a good German grade?", "1.0–1.5 is very good and 4.0 is the lowest pass. Lower numbers are better."]],
    related: ["education.uk-degree-classification", "education.cgpa"], icon: "Award", popularity: 32,
  }),
];
