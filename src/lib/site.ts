/** Site-wide constants. The public domain is not decided yet, so the URL comes from the environment. */
export const SITE_NAME = "DailyUse";
export const SITE_TAGLINE = "Everything you need. Every day.";
export const SITE_DESCRIPTION =
  "Free everyday tools for PDFs, images, text, code, money and more. Files stay on your device. No sign-up.";
export const REPO_URL = "https://github.com/Ohi-Me/DailyUse";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
