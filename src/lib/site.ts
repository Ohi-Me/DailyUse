/** Site-wide constants. The public domain is not decided yet, so the URL comes from the environment. */
export const SITE_NAME = "DailyUse";
export const SITE_TAGLINE = "Everything you need. Every day.";
export const SITE_DESCRIPTION =
  "Free everyday tools for PDFs, images, text, code, money and more. Files stay on your device. No sign-up.";
/** Who makes the site, as shown on the About page. */
export const MAKER = "Ohi";
/** Public contact address, shown on the About and feedback pages. The environment can replace it. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "rohitkumar.build@gmail.com";
/** Where people can follow the work. Leave empty to take the link away, for example when the repository becomes private. */
export const GITHUB_URL = "https://github.com/Ohi-Me/DailyUse";

/** Only Stripe Payment Links are accepted: card details are only ever typed on Stripe's own page. */
const stripeLink = (url: string | undefined) => (/^https:\/\/(buy|donate)\.stripe\.com\/[\w-]+$/.test(url ?? "") ? url! : "");
export const COFFEE_IDS = ["chai", "filter", "cappuccino", "pot"] as const;
export type CoffeeId = (typeof COFFEE_IDS)[number];
/**
 * What is on the menu of the coffee page. Each one has its own Payment Link (docs/DEPLOY.md), and `price` is only a label:
 * keep it the same as the price in Stripe.
 */
export const COFFEES: readonly { id: CoffeeId; name: string; price: string; line: string; url: string }[] = [
  { id: "chai", name: "Cutting chai", price: "₹49", line: "Small, strong and gone in four sips.", url: stripeLink(process.env.NEXT_PUBLIC_COFFEE_CHAI) },
  { id: "filter", name: "Filter coffee", price: "₹99", line: "Poured from a height, as it should be.", url: stripeLink(process.env.NEXT_PUBLIC_COFFEE_FILTER) },
  { id: "cappuccino", name: "Cappuccino", price: "₹199", line: "With a proper hat of foam.", url: stripeLink(process.env.NEXT_PUBLIC_COFFEE_CAPPUCCINO) },
  { id: "pot", name: "A pot for the table", price: "₹499", line: "Enough for everyone who sits down.", url: stripeLink(process.env.NEXT_PUBLIC_COFFEE_POT) },
];
/** True once there is something to pay with. */
export const COFFEE_OPEN = COFFEES.some((c) => c.url);

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
