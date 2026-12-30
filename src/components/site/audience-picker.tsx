"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import type { CharacterId } from "@/lib/cast";
import type { Look } from "@/lib/look";
import { saveAudience as save, useAudience } from "@/lib/space";
import { useGaze, useNear } from "@/lib/use-gaze";
import { Character } from "./characters";
import { LiteCard, type ToolLite } from "./tool-lite";

/** Who stands at each window, and the colour of the wall when they are chosen. */
const WINDOWS: Record<string, { hue: number; who: CharacterId; look?: Look }> = {
  popular: { hue: 60, who: "tiger" },
  student: { hue: 250, who: "girl-plaits" },
  exams: { hue: 300, who: "owl" },
  job: { hue: 200, who: "man-turban" },
  money: { hue: 155, who: "grandmother", look: { wear: 6 } },
  family: { hue: 5, who: "baby" },
  shop: { hue: 85, who: "man-moustache" },
  developer: { hue: 275, who: "woman-hijab", look: { glasses: true, wear: 4 } },
  creator: { hue: 340, who: "woman-artist" },
};
const hue = (id: string) => ({ "--tile-h": WINDOWS[id]?.hue ?? 60 }) as React.CSSProperties;

/**
 * The front of a house with a window for everyone who uses the site. The one a visitor picks leans out, and their
 * tools are shown below. Every list is in the HTML (links work without scripts); the choice is remembered.
 */
export function AudiencePicker({ groups }: { groups: { id: string; label: string; tools: ToolLite[] }[] }) {
  const saved = useAudience();
  const active = groups.some((g) => g.id === saved) ? saved : groups[0].id;
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({});
  const row = useRef<HTMLDivElement>(null);
  const near = useNear(row);
  useGaze(row);

  // On phones the row scrolls sideways: bring the remembered window into it without moving the page.
  useEffect(() => {
    const el = row.current, tab = tabs.current[active];
    if (el && tab) el.scrollTo({ left: tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2, behavior: near ? "smooth" : "auto" });
  }, [active, near]);

  function onKey(e: KeyboardEvent) {
    const i = groups.findIndex((g) => g.id === active);
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? groups.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const id = groups[(next + groups.length) % groups.length].id;
    save(id);
    tabs.current[id]?.focus({ preventScroll: true });
  }

  return (
    <div className="who" style={hue(active)}>
      <div ref={row} role="tablist" aria-labelledby="fits" onKeyDown={onKey} className="who-row">
        {groups.map((g, i) => (
          <button
            key={g.id}
            ref={(el) => {
              tabs.current[g.id] = el;
            }}
            type="button"
            role="tab"
            id={`aud-${g.id}`}
            aria-selected={g.id === active}
            aria-controls={`aud-panel-${g.id}`}
            tabIndex={g.id === active ? 0 : -1}
            onClick={() => save(g.id)}
            className="who-tab"
            style={{ ...hue(g.id), "--i": i } as React.CSSProperties}
          >
            <span className="window gaze" aria-hidden="true">
              <span className="window-in">{near && WINDOWS[g.id] && <Character id={WINDOWS[g.id].who} look={WINDOWS[g.id].look} />}</span>
            </span>
            {g.label}
          </button>
        ))}
      </div>
      {groups.map((g) => (
        <ul key={g.id} role="tabpanel" id={`aud-panel-${g.id}`} aria-labelledby={`aud-${g.id}`} hidden={g.id !== active} className="audience-panel who-panel">
          {g.tools.map((t, i) => (
            <li key={t.slug} style={{ "--i": i } as React.CSSProperties}>
              <LiteCard tool={t} />
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
