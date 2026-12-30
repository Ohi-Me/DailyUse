/** Site-wide constants. The public domain is not decided yet, so the URL comes from the environment. */
export const SITE_NAME = "DailyUse";
export const SITE_TAGLINE = "Everything you need. Every day.";
export const SITE_DESCRIPTION =
  "Free everyday tools for PDFs, images, text, code, money and more. Files stay on your device. No sign-up.";
/** Who makes the site, as shown on the About page. */
export const MAKER = "Ohi";
/** Public contact address, shown on the About and feedback pages. The environment can replace it. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "rohitkumar.build@gmail.com";
/** A Stripe Payment Link; card details are only ever typed on Stripe's own page. */
export const COFFEE_URL = /^https:\/\/(buy|donate)\.stripe\.com\//.test(process.env.NEXT_PUBLIC_COFFEE_URL ?? "") ? process.env.NEXT_PUBLIC_COFFEE_URL! : "";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
