/** Site-wide constants. The public domain is not decided yet, so the URL comes from the environment. */
export const SITE_NAME = "DailyUse";
export const SITE_TAGLINE = "Everything you need. Every day.";
export const SITE_DESCRIPTION =
  "Free everyday tools for PDFs, images, text, code, money and more. Files stay on your device. No sign-up.";
/** Who makes the site, as shown on the About page. */
export const MAKER = "Ohi";
/** Public contact address, shown on the About and feedback pages. The environment can replace it. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "rohitkumar.build@gmail.com";
/** What is on the menu of the coffee page. The prices, in every currency, are in src/lib/money.ts. */
export const COFFEE_IDS = ["chai", "filter", "cappuccino", "pot"] as const;
export type CoffeeId = (typeof COFFEE_IDS)[number];
export const COFFEES: readonly { id: CoffeeId; name: string; line: string }[] = [
  { id: "chai", name: "Cutting chai", line: "Small, strong and gone in four sips." },
  { id: "filter", name: "Filter coffee", line: "Poured from a height, as it should be." },
  { id: "cappuccino", name: "Cappuccino", line: "With a proper hat of foam." },
  { id: "pot", name: "A pot for the table", line: "Enough for everyone who sits down." },
];
/** A menu item, or an amount that somebody chose. */
export type CupId = CoffeeId | "own";
export const isCup = (x: unknown): x is CupId => x === "own" || (COFFEE_IDS as readonly unknown[]).includes(x);

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
