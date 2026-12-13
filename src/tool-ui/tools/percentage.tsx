"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { calcPercentage, type PercentageMode } from "@/engines/calc/percentage";
import { Field, Segmented } from "../parts/controls";

const MODES = {
  "percent-of": { tab: "X% of Y", a: "Percentage (X)", b: "Of number (Y)", unit: "" },
  "what-percent": { tab: "X is what % of Y", a: "Value (X)", b: "Total (Y)", unit: "%" },
  change: { tab: "% change", a: "Old value", b: "New value", unit: "%" },
} as const;

const OPTIONS = (Object.keys(MODES) as PercentageMode[]).map((m) => ({ value: m, label: MODES[m].tab }));
const parse = (v: string) => (v.trim() ? Number(v) : Number.NaN);

export default function Percentage() {
  const [mode, setMode] = useState<PercentageMode>("percent-of");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const labels = MODES[mode];
  const result = a.trim() && b.trim() ? calcPercentage(mode, parse(a), parse(b)) : undefined;

  return (
    <div className="space-y-4">
      <Segmented label="Question" value={mode} options={OPTIONS} onChange={setMode} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={labels.a}>{(id) => <Input id={id} type="number" inputMode="decimal" value={a} onChange={(e) => setA(e.target.value)} />}</Field>
        <Field label={labels.b}>{(id) => <Input id={id} type="number" inputMode="decimal" value={b} onChange={(e) => setB(e.target.value)} />}</Field>
      </div>
      <div role="status" className="rounded-lg border p-4">
        {!result ? (
          <p className="text-sm text-muted-foreground">Enter both numbers to see the answer.</p>
        ) : "error" in result ? (
          <p className="text-sm text-danger">{result.error}</p>
        ) : (
          <>
            <p className="text-3xl font-semibold tabular break-words">
              {result.value}
              {labels.unit}
            </p>
            {result.steps.map((s) => (
              <p key={s} className="mt-1 font-mono text-xs text-muted-foreground">
                {s}
              </p>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
