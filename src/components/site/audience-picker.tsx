"use client";

import { useRef, useSyncExternalStore, type KeyboardEvent } from "react";
import { Icon } from "./icon";
import { LiteCard, type ToolLite } from "./tool-lite";

const KEY = "du-audience";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
function save(id: string) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Storage blocked: the choice lasts until the next click only.
  }
  listeners.forEach((l) => l());
}

/** Tools grouped by who uses them. Every list is in the HTML (links work without scripts); the choice is remembered. */
export function AudiencePicker({ groups }: { groups: { id: string; label: string; icon: string; tools: ToolLite[] }[] }) {
  const saved = useSyncExternalStore(subscribe, read, () => "");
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
          {g.tools.map((t) => (
            <li key={t.slug}>
              <LiteCard tool={t} />
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
