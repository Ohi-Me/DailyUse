"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { generatePassword, passwordEntropyBits, strengthLabel, type PasswordOptions } from "@/engines/security/password";
import { CopyButton, Field, SwitchRow } from "../parts/controls";

const INITIAL: PasswordOptions = { length: 20, lower: true, upper: true, digits: true, symbols: true, avoidAmbiguous: false };

const TOGGLES = [
  ["lower", "a–z"],
  ["upper", "A–Z"],
  ["digits", "0–9"],
  ["symbols", "Symbols"],
  ["avoidAmbiguous", "Avoid look-alikes"],
] as const;

export default function PasswordGenerator() {
  const [options, setOptions] = useState(INITIAL);
  const [round, setRound] = useState(0);
  const [password, setPassword] = useState("");
  const anySet = options.lower || options.upper || options.digits || options.symbols;

  // Generated after mount, never during prerendering: a password must not be baked into static HTML.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- randomness must stay out of render
    setPassword(anySet ? generatePassword(options) : "");
  }, [options, round, anySet]);

  const bits = passwordEntropyBits(options);

  return (
    <div className="space-y-4">
      <output aria-label="Generated password" className="block min-h-14 rounded-lg border bg-muted px-3 py-3 font-mono text-lg break-all">
        {password}
      </output>
      <div className="flex flex-wrap items-center gap-2">
        <CopyButton text={password} />
        <Button variant="outline" onClick={() => setRound((r) => r + 1)} disabled={!anySet}>
          <RefreshCw aria-hidden="true" />
          Regenerate
        </Button>
        <p className="text-sm text-muted-foreground tabular">
          {anySet ? `${strengthLabel(bits)} · about ${Math.round(bits)} bits` : "Choose at least one character type."}
        </p>
      </div>
      <Field label={`Length: ${options.length}`} className="max-w-sm">
        {(id) => (
          <input id={id} type="range" min={8} max={64} value={options.length} onChange={(e) => setOptions({ ...options, length: Number(e.target.value) })} className="accent-primary" />
        )}
      </Field>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {TOGGLES.map(([key, label]) => (
          <SwitchRow key={key} label={label} checked={options[key]} onChange={(v) => setOptions({ ...options, [key]: v })} />
        ))}
      </div>
    </div>
  );
}
