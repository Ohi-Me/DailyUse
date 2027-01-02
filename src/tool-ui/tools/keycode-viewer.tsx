"use client";

import { useEffect, useRef, useState } from "react";
import { CopyButton, Stat } from "../parts/controls";

interface Hit { key: string; code: string; keyCode: number; location: string; mods: string }
const LOCATIONS = ["Standard", "Left", "Right", "Numpad"];

/** JavaScript condition that matches the pressed combination. */
export const keyCondition = (h: Pick<Hit, "code" | "mods">) =>
  [...h.mods.split(" + ").filter(Boolean).map((m) => `e.${m}Key`), `e.code === ${JSON.stringify(h.code)}`].join(" && ");

/** Press a key to see its event.key, event.code and keyCode. Listens only while the box is focused, so Tab and shortcuts keep working elsewhere. */
export default function KeycodeViewer() {
  const box = useRef<HTMLDivElement>(null);
  const [hits, setHits] = useState<Hit[]>([]);
  const [focused, setFocused] = useState(false);
  useEffect(() => box.current?.focus({ preventScroll: true }), []);
  const h = hits[0];

  return (
    <div className="space-y-5">
      <div
        ref={box} tabIndex={0} role="application" aria-label="Key capture area. Press any key; press Tab to leave."
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key !== "Tab") e.preventDefault();
          if (e.repeat) return;
          const mods = (["ctrl", "alt", "shift", "meta"] as const).filter((m) => e[`${m}Key`] && !e.key.toLowerCase().startsWith(m === "ctrl" ? "control" : m)).join(" + ");
          const hit = { key: e.key, code: e.code, keyCode: e.keyCode, location: LOCATIONS[e.location] ?? "Standard", mods };
          setHits((x) => [hit, ...x].slice(0, 10));
        }}
        className="grid min-h-40 cursor-pointer place-items-center rounded-xl border-2 border-dashed p-6 text-center outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {h ? <div aria-live="polite"><div className="text-5xl font-semibold tabular-nums">{h.keyCode}</div><div className="mt-2 text-lg">{h.mods && `${h.mods} + `}{h.key === " " ? "Space" : h.key}</div></div>
          : <p className="text-muted-foreground">{focused ? "Press any key on your keyboard" : "Click here, then press any key"}</p>}
      </div>
      {h && (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat label="event.key" value={h.key === " " ? '" " (space)' : h.key} />
            <Stat label="event.code" value={h.code || "(none)"} />
            <Stat label="event.keyCode (old)" value={h.keyCode} />
            <Stat label="Location" value={h.location} />
          </div>
          <div className="flex flex-wrap items-center gap-2"><code className="rounded-md bg-muted px-2 py-1 text-sm break-all">{keyCondition(h)}</code><CopyButton text={keyCondition(h)} /></div>
          <table className="w-full text-sm">
            <caption className="pb-2 text-left font-medium">Last keys</caption>
            <thead><tr className="border-b text-left"><th scope="col" className="py-1">key</th><th scope="col">code</th><th scope="col">keyCode</th><th scope="col">Held</th></tr></thead>
            <tbody>{hits.map((x, i) => <tr key={i} className="border-b"><td className="py-1">{x.key === " " ? "Space" : x.key}</td><td>{x.code}</td><td>{x.keyCode}</td><td>{x.mods || "none"}</td></tr>)}</tbody>
          </table>
        </>
      )}
      <p className="text-xs text-muted-foreground">Use event.key for the character typed and event.code for the physical key (the same on every layout). keyCode is deprecated but still common in old code. Some system shortcuts never reach the page.</p>
    </div>
  );
}
