"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { call, type Supporter } from "@/lib/boards";
import { burst } from "@/lib/burst";
import { hasLink, isRude, MESSAGE_MAX, NAME_MAX, publicMessage, publicName } from "@/lib/public-name";
import { COFFEE_IDS, COFFEES, type CoffeeId } from "@/lib/site";
import { useProfile } from "@/lib/space";
import { Cup } from "./cups";

/** The menu, and a note to go with it. Paying happens on Stripe's page; the note waits here until Stripe says it was paid. */
export function CoffeeCounter() {
  const profile = useProfile();
  const [id, setId] = useState<CoffeeId>("filter");
  const [name, setName] = useState<string>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const coffee = COFFEES.find((c) => c.id === id)!, shown = name ?? profile?.name.slice(0, NAME_MAX) ?? "";

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!coffee.url) return;
    const text = publicMessage(message);
    if (shown.trim() && !publicName(shown)) return setError("Please use a name with letters. Everyone can see it.");
    if (hasLink(text) || isRude(text)) return setError("Please leave out links and rude words. Everyone can see it.");
    setBusy(true);
    const r = await call<{ ref: string }>("supporters/note", { coffee: id, name: shown, message: text });
    if (!r.ok && r.status !== 0 && r.status !== 503) {
      setBusy(false);
      return setError(r.error);
    }
    // Without the shelf the coffee can still be bought, just without the note.
    location.assign(r.ok ? `${coffee.url}?client_reference_id=${r.data.ref}` : coffee.url);
  }

  return (
    <form onSubmit={pay} className="counter-top">
      <fieldset className="menu">
        <legend className="mb-4 font-heading text-3xl font-semibold sm:text-4xl">What are you having?</legend>
        {COFFEES.map((c) => (
          <label key={c.id} className="menu-item">
            <input
              type="radio"
              name="coffee"
              value={c.id}
              checked={c.id === id}
              onChange={(e) => {
                setId(c.id);
                const cup = e.target.closest("label")?.querySelector("svg");
                if (cup) burst(cup, 9, 0.45);
              }}
              className="sr-only"
            />
            <Cup kind={c.id} />
            <span className="font-heading text-xl font-semibold">{c.name}</span>
            <span className="text-sm">{c.line}</span>
            <span className="menu-price tabular">{c.price}</span>
          </label>
        ))}
      </fieldset>
      <div className="note">
        <div className="note-form">
          <h3 className="font-heading text-2xl font-semibold">Leave a note with it</h3>
          <p>It goes on the shelf below, for everyone to read. You can leave both empty.</p>
          <input value={shown} onChange={(e) => (setName(e.target.value), setError(""))} maxLength={40} autoComplete="nickname" placeholder="Name to show" aria-label="Name to show" className="space-input" />
          <textarea value={message} onChange={(e) => (setMessage(e.target.value), setError(""))} maxLength={MESSAGE_MAX} rows={3} placeholder="Which tool helped you? What should come next?" aria-label="Your message" className="space-input py-3" />
          {error && (
            <p role="alert" className="font-medium text-danger">
              {error}
            </p>
          )}
          {coffee.url ? (
            <button type="submit" className="room-button h-13 px-6 text-lg" disabled={busy}>
              {busy ? "One moment…" : `Buy the ${coffee.name.replace(/^A /, "").toLowerCase()}, ${coffee.price}`}
            </button>
          ) : (
            <p className="font-medium" role="note">
              The till opens soon. Until then, <Link href="/feedback" className="underline underline-offset-4">telling us what to build</Link> or telling a friend helps just as much.
            </p>
          )}
          {coffee.url && <p className="text-sm">You pay on Stripe’s secure page. DailyUse never sees your card.</p>}
        </div>
        <div className="note-look" aria-hidden="true">
          <Saucer key={id} coffee={id} name={shown.trim() || "Someone kind"} message={publicMessage(message) || "Your note will hang here."} />
        </div>
      </div>
    </form>
  );
}

/** One coffee on the shelf, with its note hanging from the board. */
function Saucer({ coffee, name, message, when }: { coffee: CoffeeId; name: string; message: string; when?: string }) {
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

/** Everyone who left a coffee. Only real, paid ones are ever shown; before the first there are empty places. */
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
            <Saucer coffee={(COFFEE_IDS as readonly string[]).includes(s.coffee) ? (s.coffee as CoffeeId) : "filter"} name={s.name} message={s.message} when={ago(s.at, state!.now)} />
          </li>
        ))}
      </ul>
    );
  return (
    <div className="shelf shelf-empty" aria-busy={!state}>
      {COFFEE_IDS.map((c) => (
        <Cup key={c} kind={c} />
      ))}
      <p>The shelf is still empty. The first cup, and the first name, will stand here.</p>
    </div>
  );
}
