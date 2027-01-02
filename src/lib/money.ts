import { COFFEE_IDS, type CoffeeId } from "./site";

/**
 * What a coffee costs in each currency. These are round prices, not exchange rates, in whole units of the currency:
 * four cups in the order of the menu, then the least and the most for an amount of one's own.
 */
const PRICES = {
  INR: { name: "Indian rupee", cups: [49, 99, 199, 499], least: 49, most: 50_000 },
  USD: { name: "US dollar", cups: [2, 3, 5, 12], least: 1, most: 500 },
  EUR: { name: "Euro", cups: [2, 3, 5, 12], least: 1, most: 500 },
  GBP: { name: "British pound", cups: [2, 3, 5, 10], least: 1, most: 400 },
  AED: { name: "UAE dirham", cups: [8, 12, 20, 45], least: 5, most: 1_800 },
  AUD: { name: "Australian dollar", cups: [3, 5, 8, 18], least: 2, most: 750 },
  BRL: { name: "Brazilian real", cups: [8, 15, 25, 60], least: 5, most: 2_500 },
  CAD: { name: "Canadian dollar", cups: [3, 4, 7, 16], least: 2, most: 700 },
  CHF: { name: "Swiss franc", cups: [2, 3, 5, 12], least: 1, most: 450 },
  JPY: { name: "Japanese yen", cups: [300, 500, 800, 1_800], least: 150, most: 75_000 },
  MYR: { name: "Malaysian ringgit", cups: [8, 12, 20, 50], least: 5, most: 2_200 },
  NZD: { name: "New Zealand dollar", cups: [3, 5, 8, 20], least: 2, most: 800 },
  PHP: { name: "Philippine peso", cups: [100, 150, 280, 650], least: 60, most: 28_000 },
  SAR: { name: "Saudi riyal", cups: [8, 12, 20, 45], least: 5, most: 1_800 },
  SGD: { name: "Singapore dollar", cups: [3, 4, 7, 16], least: 2, most: 650 },
  ZAR: { name: "South African rand", cups: [35, 50, 90, 200], least: 20, most: 9_000 },
} as const satisfies Record<string, { name: string; cups: readonly [number, number, number, number]; least: number; most: number }>;

export type Currency = keyof typeof PRICES;
export const CURRENCIES = Object.keys(PRICES) as Currency[];
export const isCurrency = (x: unknown): x is Currency => typeof x === "string" && Object.hasOwn(PRICES, x);
export const currencyName = (c: Currency) => PRICES[c].name;
export const limits = (c: Currency) => ({ least: PRICES[c].least, most: PRICES[c].most });
export const priceOf = (id: CoffeeId, c: Currency) => PRICES[c].cups[COFFEE_IDS.indexOf(id)];

/** Yen have no smaller part; the others have a hundredth. Stripe counts in the smallest part. */
const parts = (c: Currency) => (c === "JPY" ? 1 : 100);
export const toParts = (amount: number, c: Currency) => Math.round(amount * parts(c));

export function money(amount: number, c: Currency): string {
  const digits = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat("en", { style: "currency", currency: c, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount);
}

/** Reads an amount that somebody typed: "250", "1,500", "4.50" or "4,50". Null when it is no amount, too small or too big. */
export function readAmount(text: unknown, c: Currency): number | null {
  if (typeof text !== "string") return null;
  let t = text.trim();
  // A comma before one or two last digits is a decimal comma, as in Europe. Otherwise commas only group thousands or lakhs.
  if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(",", ".");
  else if (/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/.test(t)) t = t.replaceAll(",", "");
  if (!(c === "JPY" ? /^\d{1,7}$/ : /^\d{1,7}(\.\d{1,2})?$/).test(t)) return null;
  const n = Number(t), { least, most } = PRICES[c];
  return n >= least && n <= most ? n : null;
}

const BY_COUNTRY: Record<string, Currency> = { IN: "INR", US: "USD", GB: "GBP", AE: "AED", AU: "AUD", BR: "BRL", CA: "CAD", CH: "CHF", LI: "CHF", JP: "JPY", MY: "MYR", NZ: "NZD", PH: "PHP", SA: "SAR", SG: "SGD", ZA: "ZAR" };
for (const euro of ["AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK"]) BY_COUNTRY[euro] = "EUR";
const BY_ZONE: [RegExp, Currency][] = [
  [/^Asia\/(Kolkata|Calcutta)$/, "INR"],
  [/^Asia\/Dubai$/, "AED"],
  [/^Asia\/Riyadh$/, "SAR"],
  [/^Asia\/(Singapore)$/, "SGD"],
  [/^Asia\/(Kuala_Lumpur|Kuching)$/, "MYR"],
  [/^Asia\/Manila$/, "PHP"],
  [/^(Asia\/Tokyo|Japan)$/, "JPY"],
  [/^Africa\/Johannesburg$/, "ZAR"],
  [/^Australia\//, "AUD"],
  [/^Pacific\/(Auckland|Chatham)$/, "NZD"],
  [/^Europe\/(London|Belfast)$/, "GBP"],
  [/^Europe\/(Zurich|Vaduz)$/, "CHF"],
  [/^Europe\/(Vienna|Brussels|Berlin|Busingen|Tallinn|Madrid|Helsinki|Mariehamn|Paris|Athens|Zagreb|Dublin|Rome|Vilnius|Luxembourg|Riga|Malta|Amsterdam|Lisbon|Ljubljana|Bratislava)$|^Asia\/(Nicosia|Famagusta)$|^Atlantic\/(Canary|Madeira|Azores)$/, "EUR"],
  [/^America\/(Toronto|Vancouver|Edmonton|Calgary|Winnipeg|Halifax|Regina|St_Johns|Moncton|Montreal|Whitehorse|Yellowknife|Iqaluit)$|^Canada\//, "CAD"],
  [/^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Manaus|Belem|Cuiaba|Campo_Grande|Porto_Velho|Rio_Branco|Maceio|Araguaina|Boa_Vista|Santarem|Noronha)$/, "BRL"],
];
/**
 * The currency where someone probably is, from the time zone and language that the browser already has. No location is
 * asked for and nothing is looked up. Everywhere else the answer is dollars.
 */
export function guessCurrency(zone: string, languages: readonly string[]): Currency {
  const here = BY_ZONE.find(([z]) => z.test(zone));
  if (here) return here[1];
  // A clock set to plain UTC says nothing about a place, so the language's country is used.
  if (/^(|UTC|GMT|Etc\/.*)$/.test(zone)) for (const l of languages) {
    const country = /[-_]([A-Z]{2})\b/.exec(l)?.[1];
    if (country && BY_COUNTRY[country]) return BY_COUNTRY[country];
  }
  return "USD";
}
