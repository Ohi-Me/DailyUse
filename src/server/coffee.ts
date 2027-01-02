import { CURRENCIES, isCurrency, priceOf, readAmount, toParts, type Currency } from "@/lib/money";
import { hasLink, isRude, publicMessage, publicName } from "@/lib/public-name";
import { COFFEES, isCup } from "@/lib/site";
import type { Db } from "./db";
import { hex, hmacFits, isId, no, reply, textOf } from "./http";

const DAY = 86_400_000, NOTES_PER_MINUTE = 30;
type Env = Readonly<Record<string, string | undefined>>;
interface Order { ref: string; parts: number; currency: Currency; what: string; home: string; now: number }

/** The ways to be paid. Each has its own payment page, so card numbers never come near this site. */
export type Till = "Razorpay" | "Stripe";

const named = (list: string | undefined, all: readonly Currency[]) => {
  const some = (list ?? "").toUpperCase().split(/[\s,]+/).filter(isCurrency);
  return some.length ? CURRENCIES.filter((c) => some.includes(c)) : all;
};

/**
 * Who takes which currency. Razorpay comes first for its own list, which is rupees until it has allowed the account to
 * take money from other countries; Stripe takes the rest. With only one of them connected, that one does it all.
 */
export function tills(env: Env): Partial<Record<Currency, Till>> {
  const out: Partial<Record<Currency, Till>> = {};
  if (env.STRIPE_SECRET_KEY) for (const c of named(env.STRIPE_CURRENCIES, CURRENCIES)) out[c] = "Stripe";
  if (env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) for (const c of named(env.RAZORPAY_CURRENCIES, ["INR"])) out[c] = "Razorpay";
  return out;
}
export function menu(env: Env) {
  const by = tills(env), open = CURRENCIES.filter((c) => by[c]);
  return reply({ open: open.length > 0, currencies: open.length ? open : CURRENCIES, tills: by });
}

/** Asks for a payment page and returns its address, or undefined when that didn't work. */
const ASK: Record<Till, (o: Order, env: Env) => Promise<string | undefined>> = {
  async Stripe(o, env) {
    const form = new URLSearchParams({
      mode: "payment",
      client_reference_id: o.ref,
      success_url: `${o.home}/coffee?paid`,
      cancel_url: `${o.home}/coffee`,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": o.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(o.parts),
      "line_items[0][price_data][product_data][name]": o.what,
      "payment_intent_data[description]": `Support for the free DailyUse website: ${o.what}`,
      // Stripe accounts in India must send the buyer's name and address with a payment from another country.
      billing_address_collection: o.currency === "INR" ? "auto" : "required",
    });
    const answer = await post("Stripe", `${env.STRIPE_API ?? "https://api.stripe.com"}/v1/checkout/sessions`, form.toString(), {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": o.ref,
    });
    return pageOf(answer?.url, "https://checkout.stripe.com/");
  },
  async Razorpay(o, env) {
    const body = {
      amount: o.parts,
      currency: o.currency,
      reference_id: o.ref,
      description: `Support for the free DailyUse website: ${o.what}`,
      callback_url: `${o.home}/coffee?paid=1`,
      callback_method: "get",
      // After a day the page closes; the note that waits for it is forgotten a day later.
      expire_by: Math.floor((o.now + DAY) / 1000),
      reminder_enable: false,
    };
    const answer = await post("Razorpay", `${env.RAZORPAY_API ?? "https://api.razorpay.com"}/v1/payment_links`, JSON.stringify(body), {
      Authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`, "Content-Type": "application/json",
    });
    return pageOf(answer?.short_url, "https://rzp.io/");
  },
};
const pageOf = (url: unknown, start: string) => (typeof url === "string" && url.startsWith(start) ? url : undefined);

async function post(who: Till, url: string, body: string, headers: Record<string, string>): Promise<Record<string, unknown> | undefined> {
  try {
    const r = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(12_000) });
    const answer = (await r.json()) as Record<string, unknown> & { error?: { code?: unknown; type?: unknown } };
    if (r.ok) return answer;
    console.error(`${who} refused:`, r.status, answer.error?.type, answer.error?.code);
  } catch (e) {
    console.error(`${who} could not be reached:`, e instanceof Error ? e.name : "unknown");
  }
}

/**
 * Someone is about to pay. Their note is saved (and shown only once the payment is confirmed), and a payment page is
 * asked for. The price is worked out here, so a page that was tampered with can't change what a cup costs.
 */
export async function pay(req: Request, body: Record<string, unknown>, db: Db, now: number, env: Env): Promise<Response> {
  const by = tills(env), { coffee, currency } = body;
  if (!Object.keys(by).length) return no(503, "Payments are not open yet.");
  if (!isCup(coffee)) return no(400, "Pick a coffee first.");
  const till = isCurrency(currency) ? by[currency] : undefined;
  if (!isCurrency(currency) || !till) return no(400, "Pick another currency.");
  const amount = coffee === "own" ? readAmount(body.amount, currency) : priceOf(coffee, currency);
  if (amount === null) return no(400, "That amount can’t be used. Try another one.");
  const wanted = typeof body.name === "string" ? body.name.trim() : "", name = wanted ? publicName(wanted) : "Someone kind";
  if (!name) return no(400, "That name can’t be shown. Use letters, and up to 20 of them.");
  const message = publicMessage(body.message);
  if (isRude(message) || hasLink(message)) return no(400, "Please leave out links and rude words.");
  const [busy] = await db.all<{ n: number }>("SELECT COUNT(*) AS n FROM supporters WHERE paid = 0 AND at > ?", now - 60_000);
  if (busy.n >= NOTES_PER_MINUTE) return no(429, "It is busy at the counter. Try again in a minute.");
  await db.run("DELETE FROM supporters WHERE paid = 0 AND at < ?", now - 2 * DAY);
  const ref = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  await db.run("INSERT INTO supporters (id, name, message, coffee, at) VALUES (?, ?, ?, ?, ?)", ref, name, message, coffee, now);

  const home = req.headers.get("origin") ?? new URL(req.url).origin, what = COFFEES.find((c) => c.id === coffee)?.name ?? "A coffee of your own size";
  const url = await ASK[till]({ ref, parts: toParts(amount, currency), currency, what, home, now }, env);
  if (url) return reply({ url });
  await db.run("DELETE FROM supporters WHERE id = ? AND paid = 0", ref);
  return no(502, "The payment page didn’t open, and nothing was charged. Try again in a moment.");
}

/** Checks Stripe's signature: an HMAC over the time and the exact text, not older than five minutes. */
export async function signedByStripe(text: string, header: string, secret: string, now: number): Promise<boolean> {
  const parts = header.split(",").map((p) => p.trim().split("=")), t = parts.find(([k]) => k === "t")?.[1] ?? "";
  if (!/^\d{1,12}$/.test(t) || Math.abs(now / 1000 - Number(t)) > 300) return false;
  for (const [k, v] of parts) if (k === "v1" && (await hmacFits(`${t}.${text}`, v ?? "", secret))) return true;
  return false;
}

/** Stripe or Razorpay says that something was paid. Only a message with the right signature is believed; the same one twice does no harm. */
export async function confirm(till: Till, req: Request, db: Db, now: number, env: Env): Promise<Response> {
  const secret = (till === "Stripe" ? env.STRIPE_WEBHOOK_SECRET : env.RAZORPAY_WEBHOOK_SECRET) ?? "";
  if (!secret) return no(503, "Payments are not connected.");
  const text = await textOf(req, 200_000), head = (name: string) => req.headers.get(name) ?? "";
  if (text === null || !(till === "Stripe" ? await signedByStripe(text, head("stripe-signature"), secret, now) : await hmacFits(text, head("x-razorpay-signature"), secret))) return no(400, `Not signed by ${till}.`);
  let ref: unknown;
  try {
    ref = till === "Stripe" ? paidAtStripe(JSON.parse(text)) : paidAtRazorpay(JSON.parse(text));
  } catch {
    return no(400, "Not readable.");
  }
  if (isId(ref)) await db.run("UPDATE supporters SET paid = 1, at = ? WHERE id = ? AND paid = 0", now, ref);
  return reply({ received: true });
}
function paidAtStripe(e: { type?: unknown; data?: { object?: { payment_status?: unknown; client_reference_id?: unknown } } } | null) {
  const s = e?.data?.object;
  return (e?.type === "checkout.session.completed" || e?.type === "checkout.session.async_payment_succeeded") && s?.payment_status === "paid" ? s.client_reference_id : undefined;
}
function paidAtRazorpay(e: { event?: unknown; payload?: { payment_link?: { entity?: { status?: unknown; reference_id?: unknown } } } } | null) {
  const link = e?.payload?.payment_link?.entity;
  return e?.event === "payment_link.paid" && link?.status === "paid" ? link.reference_id : undefined;
}
