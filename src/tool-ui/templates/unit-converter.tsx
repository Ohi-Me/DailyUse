"use client";

import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { convertUnit, findUnit, tidy } from "@/engines/convert/units";
import { UNIT_TOOLS } from "../configs/units";
import { NativeSelect } from "../parts/controls";
import type { ToolProps } from "../params";

export default function UnitConverter({ params, toolId }: ToolProps) {
  const table = UNIT_TOOLS[toolId];
  const pick = (v: string | undefined, fallback: string) => (v && findUnit(table, v) ? v : fallback);
  const [from, setFrom] = useState(pick(params.from, table.from));
  const [to, setTo] = useState(pick(params.to, table.to));
  const [source, setSource] = useState<{ side: "from" | "to"; text: string }>({
    side: "from",
    text: params.value ?? String(table.start),
  });

  const n = Number(source.text);
  const valid = source.text.trim() !== "" && Number.isFinite(n);
  const convert = (a: string, b: string) => (valid ? tidy(convertUnit(table, n, a, b)) : "");
  const fromText = source.side === "from" ? source.text : convert(to, from);
  const toText = source.side === "to" ? source.text : convert(from, to);
  const fromValue = Number(fromText);
  const showAll = fromText.trim() !== "" && Number.isFinite(fromValue);

  function swap() {
    setFrom(to);
    setTo(from);
    setSource({ side: "from", text: toText });
  }

  const side = (key: "from" | "to", label: string, text: string, current: string, set: (u: string) => void) => (
    <div className="flex flex-1 flex-col gap-2">
      <Input
        aria-label={`${label} value`}
        type="number"
        inputMode="decimal"
        className="h-12 text-xl tabular"
        value={text}
        onChange={(e) => setSource({ side: key, text: e.target.value })}
      />
      <NativeSelect aria-label={`${label} unit`} className="h-9" value={current} onChange={(e) => set(e.target.value)}>
        {table.units.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name} ({x.symbol})
          </option>
        ))}
      </NativeSelect>
    </div>
  );

  const f = findUnit(table, from)!;
  const t = findUnit(table, to)!;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-start">
        {side("from", "From", fromText, from, setFrom)}
        <Button variant="outline" size="icon-lg" onClick={swap} aria-label="Swap units" className="mt-1.5 self-center sm:self-start">
          <ArrowLeftRight />
        </Button>
        {side("to", "To", toText, to, setTo)}
      </div>

      {showAll && toText && (
        <p className="rounded-lg bg-muted px-3 py-2 text-sm tabular" aria-live="polite">
          <span className="font-semibold">
            {fromText} {f.symbol}
          </span>{" "}
          ={" "}
          <span className="font-semibold">
            {toText} {t.symbol}
          </span>
        </p>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Common conversions">
        {table.common.map(([a, b]) => {
          const ua = findUnit(table, a)!;
          const ub = findUnit(table, b)!;
          const active = a === from && b === to;
          return (
            <button
              key={`${a}-${b}`}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setFrom(a);
                setTo(b);
                setSource({ side: "from", text: fromText || "1" });
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                active ? "border-brand bg-brand-soft font-medium" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {ua.symbol} → {ub.symbol}
            </button>
          );
        })}
      </div>

      {showAll && (
        <div>
          <h3 className="mb-2 text-sm font-medium">
            {fromText} {f.symbol} in every unit
          </h3>
          <ul className="grid gap-1 sm:grid-cols-2">
            {table.units
              .filter((x) => x.id !== from)
              .map((x) => (
                <li key={x.id}>
                  <button
                    type="button"
                    onClick={() => setTo(x.id)}
                    className={cn(
                      "flex w-full items-baseline justify-between gap-3 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      x.id === to && "bg-muted",
                    )}
                  >
                    <span className="text-muted-foreground">{x.name}</span>
                    <span className="font-medium tabular break-all">
                      {tidy(convertUnit(table, fromValue, from, x.id))} {x.symbol}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      )}
      {table.note && <p className="text-xs text-muted-foreground">{table.note}</p>}
    </div>
  );
}
