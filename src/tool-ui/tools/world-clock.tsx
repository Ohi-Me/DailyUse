"use client";

import { Moon, Plus, Sun, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "../parts/controls";
import { useMounted, useNow, useStoredState } from "../parts/live";

const DEFAULT_ZONES = ["UTC", "America/New_York", "Europe/London", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney"];

/** Browsers may report legacy names (Asia/Calcutta); use the current ones so a city isn't listed twice. */
const ALIASES: Record<string, string> = { "Asia/Calcutta": "Asia/Kolkata", "Asia/Saigon": "Asia/Ho_Chi_Minh", "Asia/Katmandu": "Asia/Kathmandu", "Asia/Rangoon": "Asia/Yangon", "Europe/Kiev": "Europe/Kyiv", "America/Buenos_Aires": "America/Argentina/Buenos_Aires", "Asia/Dacca": "Asia/Dhaka", "Asia/Thimbu": "Asia/Thimphu", "Pacific/Truk": "Pacific/Chuuk", "Atlantic/Faeroe": "Atlantic/Faroe" };
const canonical = (tz: string) => ALIASES[tz] ?? tz;
const city = (tz: string) => tz.split("/").pop()!.replace(/_/g, " ");
/** Minutes east of UTC for a zone at an instant. */
function offsetMin(tz: string, at: number): number {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(at);
  const n = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return Math.round((Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second")) - Math.floor(at / 1000) * 1000) / 60000);
}
const fmtOffset = (m: number) => `UTC${m >= 0 ? "+" : "−"}${Math.floor(Math.abs(m) / 60)}${Math.abs(m) % 60 ? `:${String(Math.abs(m) % 60).padStart(2, "0")}` : ""}`;

const isZone = (z: unknown) => {
  try { return typeof z === "string" && !!new Intl.DateTimeFormat("en", { timeZone: z }); } catch { return false; }
};

/** Live clocks for the places you choose, with day/night and the difference from your own time. */
export default function WorldClock() {
  const mounted = useMounted();
  const now = useNow(1000);
  const [zones, setZones] = useStoredState<string[]>("world-clock", DEFAULT_ZONES, [isZone]);
  const [h24, setH24] = useStoredState<boolean>("world-clock-24h", false);
  const [adding, setAdding] = useState("");
  const all = useMemo(() => {
    try { return (Intl as unknown as { supportedValuesOf(k: string): string[] }).supportedValuesOf("timeZone"); } catch { return DEFAULT_ZONES; }
  }, []);
  if (!mounted || !now) return <p className="py-10 text-center text-sm text-muted-foreground">Loading clocks…</p>;
  const here = canonical(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const hereOff = offsetMin(here, now);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect aria-label="Add a city or time zone" value={adding} onChange={(e) => setAdding(e.target.value)} className="max-w-72">
          <option value="">Add a city or time zone…</option>
          {all.filter((z) => !zones.includes(z)).map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}
        </NativeSelect>
        <Button size="sm" onClick={() => { if (adding) { setZones([...zones, adding]); setAdding(""); } }} disabled={!adding}><Plus aria-hidden="true" /> Add</Button>
        <Button size="sm" variant="outline" className="ml-auto" onClick={() => setH24(!h24)} aria-pressed={h24}>{h24 ? "24-hour" : "12-hour"}</Button>
      </div>
      <p className="text-sm text-muted-foreground">Your time zone: <strong className="text-foreground">{here.replace(/_/g, " ")}</strong> ({fmtOffset(hereOff)})</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[here, ...zones.filter((z) => z !== here)].map((tz) => {
          const off = offsetMin(tz, now);
          const diff = off - hereOff;
          const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(now));
          const day = hour >= 6 && hour < 18;
          const time = new Intl.DateTimeFormat(undefined, { timeZone: tz, hour: "numeric", minute: "2-digit", second: "2-digit", hour12: !h24 }).format(now);
          const date = new Intl.DateTimeFormat(undefined, { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(now);
          return (
            <li key={tz} className={`relative rounded-xl border p-4 ${tz === here ? "border-primary" : ""}`}>
              <div className="flex items-center gap-2">
                {day ? <Sun aria-hidden="true" className="size-4 text-warning" /> : <Moon aria-hidden="true" className="size-4 text-info" />}
                <p className="font-medium">{city(tz)}{tz === here && <span className="text-muted-foreground"> · you</span>}</p>
                {tz !== here && <Button size="icon-xs" variant="ghost" className="ml-auto" aria-label={`Remove ${city(tz)}`} onClick={() => setZones(zones.filter((z) => z !== tz))}><X aria-hidden="true" /></Button>}
              </div>
              <p className="font-mono text-3xl font-semibold tabular">{time}</p>
              <p className="text-sm text-muted-foreground tabular">
                {date} · {fmtOffset(off)} · {day ? "Day" : "Night"}
                {tz !== here && <> · {diff === 0 ? "same as you" : `${Math.floor(Math.abs(diff) / 60)}h${Math.abs(diff) % 60 ? ` ${Math.abs(diff) % 60}m` : ""} ${diff > 0 ? "ahead" : "behind"}`}</>}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">Times use your browser&apos;s time-zone database, including daylight saving. Your chosen cities are saved on this device.</p>
    </div>
  );
}
