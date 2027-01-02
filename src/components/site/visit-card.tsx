"use client";

import { useEffect, useState } from "react";
import { call } from "@/lib/boards";
import type { Visits } from "@/server/visits";
import { COUNTED } from "./visit-count";

const say = (day: string, o: Intl.DateTimeFormatOptions) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en", { timeZone: "UTC", ...o });

/** The real number of visits this month, a bar for each day. Hidden while there is nothing to show. */
export function VisitCard() {
  const [v, setV] = useState<Visits>();
  useEffect(() => {
    const load = () => void call<Visits>("visits").then((r) => r.ok && setV(r.data));
    load();
    window.addEventListener(COUNTED, load);
    return () => window.removeEventListener(COUNTED, load);
  }, []);
  if (!v?.total) return null;

  const [y, m] = v.month.split("-").map(Number), of = new Map(v.days.map((d) => [d.day, d.n]));
  const days = Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => `${v.month}-${String(i + 1).padStart(2, "0")}`);
  const most = Math.max(...v.days.map((d) => d.n)), last = v.days.at(-1)!.day, earlier = v.months.filter((x) => x.month !== v.month).slice(0, 5);
  return (
    <section aria-labelledby="visits" className="mx-auto w-full max-w-content px-4">
      <div className="visits">
        <div className="visits-text">
          <h2 id="visits" className="text-2xl font-semibold sm:text-3xl">
            Visits in {say(`${v.month}-01`, { month: "long" })}
          </h2>
          <p className="visits-total tabular">{v.total.toLocaleString("en")}</p>
          <p className="max-w-sm">
            A real count, since {say(v.since, { day: "numeric", month: "long", year: "numeric" })}. We add one per browser per day, and save nothing about who it was.
          </p>
          {earlier.length > 0 && (
            <ul className="visits-months" aria-label="Earlier months">
              {earlier.map((x) => (
                <li key={x.month}>
                  {say(`${x.month}-01`, { month: "short", year: "numeric" })} <b className="tabular">{x.n.toLocaleString("en")}</b>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <ol className="visits-bars">
            {days.map((d) => {
              const n = of.get(d) ?? 0, label = `${say(d, { day: "numeric", month: "long" })}: ${n.toLocaleString("en")}`;
              return (
                <li key={d} title={label} data-last={d === last || undefined} style={{ "--n": n / most } as React.CSSProperties}>
                  <span className="sr-only">{label}</span>
                </li>
              );
            })}
          </ol>
          <p className="visits-axis" aria-hidden="true">
            <span>1</span>
            <span>{days.length}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
