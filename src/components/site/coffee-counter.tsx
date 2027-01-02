"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { call, type Supporter } from "@/lib/boards";
import { burst } from "@/lib/burst";
import { CURRENCIES, currencyName, guessCurrency, isCurrency, limits, money, priceOf, readAmount, type Currency } from "@/lib/money";
import { hasLink, isRude, MESSAGE_MAX, NAME_MAX, publicMessage, publicName } from "@/lib/public-name";
import { COFFEE_IDS, COFFEES, isCup, type CupId } from "@/lib/site";
import { saveCurrency, useCurrencyChoice, useProfile } from "@/lib/space";
import { Cup } from "./cups";

const THANKS = "du-thanks", PAY_PAGES = ["https://checkout.stripe.com/", "https://rzp.io/"];
interface Till { open: boolean; currencies: Currency[]; tills: Partial<Record<Currency, string>> }

/** The menu, a note to go with it, and the bill. Paying happens on Razorpay's or Stripe's page; the note waits here until they say that it was paid. */
export function CoffeeCounter() {
  const profile = useProfile(), choice = useCurrencyChoice();
  const [till, setTill] = useState<Till>();
  const [id, setId] = useState<CupId>("filter");
  const [own, setOwn] = useState("");
  const [name, setName] = useState<string>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState(false);
  const ownBox = useRef<HTMLInputElement>(null), thanks = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void call<Till>("coffee").then((r) => setTill(r.ok ? { ...r.data, currencies: r.data.currencies.filter(isCurrency) } : { open: false, currencies: CURRENCIES, tills: {} }));
    // The payment page sends people back to /coffee?paid. The address is tidied, so that a reload doesn't thank them again.
    if (new URLSearchParams(location.search).has("paid")) {
      history.replaceState(null, "", location.pathname);
      try {
        // Thanked only when this tab went to pay, not for anyone who opens such a link.
        if (!sessionStorage.getItem(THANKS)) return;
        sessionStorage.removeItem(THANKS);
      } catch {
        return;
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPaid(true);
    }
    const back = (e: PageTransitionEvent) => e.persisted && setBusy(false);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);
  useEffect(() => {
    if (paid && thanks.current) {
      thanks.current.focus();
      burst(thanks.current, 34);
    }
  }, [paid]);

  // Unknown until the browser has said where it is, so that nobody sees a price jump from one currency to another.
  const list = till?.currencies.length ? till.currencies : CURRENCIES;
  const wish = choice === undefined ? undefined : isCurrency(choice) ? choice : guessCurrency(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "", navigator.languages ?? []);
  const cur = wish && till ? (list.includes(wish) ? wish : list.includes("USD") ? "USD" : list[0]) : undefined;
  const amount = !cur ? null : id === "own" ? readAmount(own, cur) : priceOf(id, cur);
  const what = COFFEES.find((c) => c.id === id)?.name ?? "Your own amount", shown = name ?? profile?.name.slice(0, NAME_MAX) ?? "";
  const range = cur && limits(cur), who = (cur && till?.tills[cur]) || "the payment";

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!till?.open || !cur || !range) return;
    if (amount === null) {
      ownBox.current?.focus();
      return setError(`Type an amount from ${money(range.least, cur)} to ${money(range.most, cur)}.`);
    }
    const text = publicMessage(message);
    if (shown.trim() && !publicName(shown)) return setError("Please use a name with letters. Everyone can see it.");
    if (hasLink(text) || isRude(text)) return setError("Please leave out links and rude words. Everyone can see it.");
    setBusy(true);
    const r = await call<{ url: string }>("coffee/pay", { coffee: id, currency: cur, amount: own, name: shown, message: text });
    if (r.ok && PAY_PAGES.some((p) => r.data.url.startsWith(p))) {
      try {
        sessionStorage.setItem(THANKS, "1");
      } catch {
        // Then there is just no thank-you on the way back.
      }
      return location.assign(r.data.url);
    }
    setBusy(false);
    setError(r.ok ? "The payment page didn’t open. Try again in a moment." : r.status ? r.error : "The payment page can’t be reached. Check your internet and try again.");
  }
  function pick(next: CupId, from?: Element | null) {
    setId(next);
    setError("");
    if (from) burst(from, 9, 0.45);
  }

  return (
    <form onSubmit={pay} className="counter-top" noValidate>
      {paid && (
        <div ref={thanks} tabIndex={-1} role="status" className="thanks">
          <p className="font-heading text-3xl font-bold sm:text-4xl">Thank you! That made my day.</p>
          <p>Your note shows up below as soon as the payment is confirmed. That usually takes a few seconds.</p>
        </div>
      )}
      <div className="counter-head">
        <h2 className="font-heading text-3xl font-semibold sm:text-4xl">Choose a coffee</h2>
        <label className="counter-money">
          <span>Pay in</span>
          <select value={cur ?? ""} disabled={!cur} onChange={(e) => (saveCurrency(e.target.value), setError(""))}>
            {!cur && <option value="">…</option>}
            {list.map((c) => (
              <option key={c} value={c}>
                {currencyName(c)} ({c})
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="menu">
        <legend className="sr-only">What would you like to buy?</legend>
        {COFFEES.map((c) => (
          <label key={c.id} className="menu-item">
            <input type="radio" name="coffee" value={c.id} checked={c.id === id} onChange={(e) => pick(c.id, e.target.closest("label")?.querySelector("svg"))} className="sr-only" />
            <Cup kind={c.id} />
            <span className="font-heading text-xl font-semibold">{c.name}</span>
            <span className="text-sm">{c.line}</span>
            <span className="menu-price tabular">{cur ? money(priceOf(c.id, cur), cur) : "\u00a0"}</span>
          </label>
        ))}
        <div className="menu-item menu-own">
          <label className="menu-own-pick">
            <input type="radio" name="coffee" value="own" checked={id === "own"} onChange={() => (pick("own"), ownBox.current?.focus())} className="sr-only" />
            <Cup kind="own" />
            <span>
              <span className="block font-heading text-xl font-semibold">Your own amount</span>
              <span className="block text-sm">{cur && range ? `Anything from ${money(range.least, cur)} to ${money(range.most, cur)}.` : "\u00a0"}</span>
            </span>
          </label>
          <span className="menu-amount">
            <span aria-hidden="true">{cur ?? "…"}</span>
            <input
              ref={ownBox}
              value={own}
              onFocus={() => id !== "own" && pick("own")}
              onChange={(e) => (setOwn(e.target.value.replace(/[^\d.,]/g, "")), setError(""))}
              inputMode="decimal"
              maxLength={10}
              autoComplete="off"
              placeholder="Amount"
              aria-label={`Your own amount${cur ? ` in ${currencyName(cur)}` : ""}`}
            />
          </span>
        </div>
      </fieldset>

      <div className="note">
        <div className="note-form">
          <h3 className="font-heading text-2xl font-semibold">Add a note, if you like</h3>
          <p>Everyone can read it on the shelf below. You can leave both empty.</p>
          <input value={shown} onChange={(e) => (setName(e.target.value), setError(""))} maxLength={40} autoComplete="nickname" placeholder="Name to show" aria-label="Name to show" className="space-input" />
          <textarea value={message} onChange={(e) => (setMessage(e.target.value), setError(""))} maxLength={MESSAGE_MAX} rows={3} placeholder="Which tool helped you? What should come next?" aria-label="Your message" className="space-input py-3" />
          <div className="note-look" aria-hidden="true">
            <Saucer key={id} coffee={id} name={shown.trim() || "Someone kind"} message={publicMessage(message) || "Your note will look like this."} />
          </div>
        </div>
        <div className="bill">
          <h3 className="font-heading text-2xl font-semibold">Payment</h3>
          <dl>
            <div>
              <dt>{what}</dt>
              <dd className="tabular">{cur && amount !== null ? money(amount, cur) : "–"}</dd>
            </div>
            <div className="bill-total">
              <dt>You pay</dt>
              <dd className="tabular">{cur && amount !== null ? money(amount, cur) : "–"}</dd>
            </div>
          </dl>
          {error && (
            <p role="alert" className="bill-error">
              {error}
            </p>
          )}
          {!till ? (
            <span className="h-14" aria-busy="true" />
          ) : (
            <>
              <button type="submit" className="bill-pay" disabled={busy || !till.open}>
                <Lock className="size-5" strokeWidth={2.5} aria-hidden="true" />
                {busy ? `Opening ${who}…` : cur && amount !== null ? `Pay ${money(amount, cur)}` : "Pay"}
              </button>
              {till.open ? (
                <p className="text-sm">
                  You pay once, on {who}’s secure page. It shows the ways to pay that work where you are. DailyUse never sees your card. Changed your mind?{" "}
                  <Link href="/refunds" className="underline underline-offset-4">
                    Get a refund
                  </Link>
                  .
                </p>
              ) : (
                <p role="note">
                  <b className="block">Payments open soon.</b> Until then, <Link href="/feedback" className="underline underline-offset-4">tell us what to build</Link> or tell a friend. That helps just as much.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </form>
  );
}

/** One coffee on the shelf, with its note hanging from the board. */
function Saucer({ coffee, name, message, when }: { coffee: CupId; name: string; message: string; when?: string }) {
  return (
    <figure className="saucer">
      {message && <blockquote dir="auto">{message}</blockquote>}
      <Cup kind={coffee} />
      <figcaption>
        <b dir="auto">{name}</b>
        {when && <span>{when}</span>}
      </figcaption>
    </figure>
  );
}

function ago(at: number, now: number) {
  const days = Math.floor((now - at) / 86_400_000), f = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  return days < 1 ? "today" : days < 14 ? f.format(-days, "day") : days < 60 ? f.format(-Math.floor(days / 7), "week") : f.format(-Math.floor(days / 30), "month");
}

/** Everyone who bought a coffee. Only real, paid ones are ever shown; before the first there are empty places. */
export function SupporterShelf() {
  const [state, setState] = useState<{ list: Supporter[]; now: number }>();
  useEffect(() => {
    void call<{ supporters: Supporter[] }>("supporters").then((r) => setState({ list: r.ok ? r.data.supporters : [], now: Date.now() }));
  }, []);
  const list = state?.list ?? [];
  if (list.length)
    return (
      <ul className="shelf">
        {list.map((s, i) => (
          <li key={i} style={{ "--i": i } as React.CSSProperties}>
            <Saucer coffee={isCup(s.coffee) ? s.coffee : "filter"} name={s.name} message={s.message} when={ago(s.at, state!.now)} />
          </li>
        ))}
      </ul>
    );
  return (
    <div className="shelf shelf-empty" aria-busy={!state}>
      {COFFEE_IDS.map((c) => (
        <Cup key={c} kind={c} />
      ))}
      <p>The shelf is still empty. The first name will stand here.</p>
    </div>
  );
}
