"use client";

import { useRef, type KeyboardEvent } from "react";
import { saveAudience as save, useAudience } from "@/lib/space";
import { Icon } from "./icon";
import { LiteCard, type ToolLite } from "./tool-lite";

/** Tools grouped by who uses them. Every list is in the HTML (links work without scripts); the choice is remembered. */
export function AudiencePicker({ groups }: { groups: { id: string; label: string; icon: string; tools: ToolLite[] }[] }) {
  const saved = useAudience();
  const active = groups.some((g) => g.id === saved) ? saved : groups[0].id;
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKey(e: KeyboardEvent) {
    const i = groups.findIndex((g) => g.id === active);
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? groups.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const id = groups[(next + groups.length) % groups.length].id;
    save(id);
    tabs.current[id]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label="Who the tools are for" onKeyDown={onKey} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] md:flex-wrap md:overflow-visible">
        {groups.map((g) => (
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
            className="audience-tab"
          >
            <Icon name={g.icon} className="size-4" />
            {g.label}
          </button>
        ))}
      </div>
      {groups.map((g) => (
        <ul
          key={g.id}
          role="tabpanel"
          id={`aud-panel-${g.id}`}
          aria-labelledby={`aud-${g.id}`}
          hidden={g.id !== active}
          className="audience-panel mt-2 gap-1 sm:grid-cols-2 lg:grid-cols-4 [&:not([hidden])]:grid"
        >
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
