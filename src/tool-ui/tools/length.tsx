"use client";

import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clean } from "@/engines/calc/percentage";
import { convertLength, isLengthUnit, LENGTH_UNITS, type LengthUnitId } from "@/engines/convert/length";
import { NativeSelect } from "../parts/controls";
import type { ToolProps } from "../params";

const unit = (v: string | undefined, fallback: LengthUnitId) => (v && isLengthUnit(v) ? v : fallback);

export default function Length({ params }: ToolProps) {
  const [from, setFrom] = useState(unit(params.from, "cm"));
  const [to, setTo] = useState(unit(params.to, "in"));
  // The side the user last typed in is the source; the other side is calculated.
  const [source, setSource] = useState<{ side: "from" | "to"; text: string }>({ side: "from", text: "1" });

  function convert(a: LengthUnitId, b: LengthUnitId) {
    const n = Number(source.text);
    return source.text.trim() && Number.isFinite(n) ? String(clean(convertLength(n, a, b))) : "";
  }
  const fromText = source.side === "from" ? source.text : convert(to, from);
  const toText = source.side === "to" ? source.text : convert(from, to);

  function swap() {
    setFrom(to);
    setTo(from);
    setSource({ side: "from", text: fromText });
  }

  const side = (key: "from" | "to", label: string, text: string, current: LengthUnitId, set: (u: LengthUnitId) => void) => (
    <div className="flex flex-1 flex-col gap-2">
      <Input aria-label={`${label} value`} type="number" inputMode="decimal" className="h-11 text-lg tabular" value={text} onChange={(e) => setSource({ side: key, text: e.target.value })} />
      <NativeSelect aria-label={`${label} unit`} value={current} onChange={(e) => set(e.target.value as LengthUnitId)}>
        {LENGTH_UNITS.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name} ({u.symbol})
          </option>
        ))}
      </NativeSelect>
    </div>
  );

  return (
    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-start">
      {side("from", "From", fromText, from, setFrom)}
      <Button variant="outline" size="icon-lg" onClick={swap} aria-label="Swap units" className="mt-1 self-center sm:self-start">
        <ArrowLeftRight />
      </Button>
      {side("to", "To", toText, to, setTo)}
    </div>
  );
}
