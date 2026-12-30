import type { ToolInput } from "./schema";

/**
 * Compact authoring for registry entries. Fills the parts that follow from the template and the
 * privacy model (processing, dates, how-to steps, a privacy FAQ, SEO text), so each entry only
 * states what is specific to that tool. The result is still validated by the strict Zod schema.
 */

type Template = ToolInput["template"];

export type CompactTool = Omit<
  ToolInput,
  "processing" | "status" | "addedAt" | "reviewedAt" | "seo" | "howTo" | "faqs" | "description" | "input" | "output"
> & {
  description?: string;
  input?: ToolInput["input"];
  output?: ToolInput["output"];
  /** Words after the dash in the page title, e.g. "kg to lbs, Grams, Ounces". */
  seoTitle?: string;
  seoDescription?: string;
  /** A picture in public/ for shared links to this tool. */
  shareImage?: string;
  howTo?: string[];
  /** Tool-specific questions; a privacy answer is always added. */
  faq: [q: string, a: string][];
  processing?: ToolInput["processing"];
  status?: ToolInput["status"];
  addedAt?: string;
};

export const BATCH_DATE = "2026-12-13";

const HOW_TO: Partial<Record<Template, string[]>> = {
  converter: [
    "Type a value in either box.",
    "Choose the units on each side.",
    "The other box updates instantly; every other unit is listed below.",
  ],
  calculator: ["Enter your numbers.", "Adjust the options if you need to.", "The result updates as you type."],
  "text-transform": ["Paste or type your text.", "Choose the options you need.", "Copy or download the result."],
  "text-analyze": ["Paste or type your text.", "Read the results as you type.", "Copy anything you need."],
  generator: ["Choose the options.", "Select Generate for a fresh result.", "Copy the result."],
  "file-transform": ["Add your file.", "Choose the options.", "Run it and download the result."],
};

const IO: Partial<Record<Template, Pick<ToolInput, "input" | "output">>> = {
  converter: { input: { kind: "form" }, output: { kind: "value" } },
  calculator: { input: { kind: "form" }, output: { kind: "value" } },
  "text-transform": { input: { kind: "text" }, output: { kind: "text" } },
  "text-analyze": { input: { kind: "text" }, output: { kind: "view" } },
  generator: { input: { kind: "none" }, output: { kind: "text" } },
  timer: { input: { kind: "none" }, output: { kind: "view" } },
  editor: { input: { kind: "text" }, output: { kind: "file" } },
};

function privacyFaq(t: CompactTool): { q: string; a: string } {
  return t.input?.kind === "files"
    ? { q: "Are my files uploaded?", a: "No. Files are processed on your device and never sent to a server." }
    : { q: "Is what I enter sent anywhere?", a: "No. This tool runs entirely in your browser; nothing you type leaves your device." };
}

function buildTitle(name: string, words: string | undefined): string {
  const options = [
    words && `${name} – ${words} | DailyUse`,
    `${name} – Free Online, No Sign-up | DailyUse`,
    `${name} – Free Online | DailyUse`,
    `${name} | DailyUse`,
  ];
  return options.find((o): o is string => !!o && o.length <= 70) ?? name;
}

export function defineTool(t: CompactTool): ToolInput {
  const { seoTitle, seoDescription, shareImage, faq, howTo, description, addedAt = BATCH_DATE, ...rest } = t;
  const io = IO[t.template];
  const howToSteps = howTo ?? HOW_TO[t.template];
  if (!howToSteps) throw new Error(`${t.id}: template "${t.template}" needs explicit howTo steps`);
  return {
    ...rest,
    input: t.input ?? io?.input ?? { kind: "form" },
    output: t.output ?? io?.output ?? { kind: "value" },
    description:
      description ?? `${t.summary} It runs entirely in your browser, so nothing you enter is uploaded or stored.`,
    processing: t.processing ?? "local",
    status: t.status ?? "live",
    addedAt,
    reviewedAt: addedAt,
    howTo: howToSteps,
    faqs: [...faq.map(([q, a]) => ({ q, a })), privacyFaq(t)],
    seo: {
      title: buildTitle(t.name, seoTitle),
      description: seoDescription ?? `${t.summary} Free, private and works in your browser.`.slice(0, 170),
      image: shareImage,
    },
  };
}
