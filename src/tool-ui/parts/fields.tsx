"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, NativeSelect, Segmented, SwitchRow } from "./controls";

/**
 * Declarative form fields shared by the calculator, text and file templates.
 * Every value is a string ("true"/"false" for toggles), so URL presets map straight onto fields.
 */
export type Values = Record<string, string>;
type Option = { value: string; label: string };

interface Base {
  id: string;
  label: string;
  hint?: string;
  /** "today" / "today+N" / "now" defaults are filled after mount, so server and client HTML match. */
  default?: string;
  show?: (v: Values) => boolean;
  /** Grid width: half (default) or a full row. */
  width?: "half" | "full";
}

export type FieldDef = Base &
  (
    | { kind: "number"; min?: number; max?: number; step?: number | "any"; prefix?: string; suffix?: string; placeholder?: string }
    | { kind: "text"; placeholder?: string; mono?: boolean }
    | { kind: "textarea"; placeholder?: string; rows?: number; mono?: boolean }
    | { kind: "select"; options: readonly Option[] }
    | { kind: "segmented"; options: readonly Option[] }
    | { kind: "toggle" }
    | { kind: "date" | "datetime" | "time" }
    | { kind: "color" }
  );

const pad = (n: number) => String(n).padStart(2, "0");
function localDate(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function dynamicDefault(value: string): string | undefined {
  const now = new Date();
  if (value === "today") return localDate(now);
  const plus = value.match(/^today\+(\d+)$/);
  if (plus) return localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + Number(plus[1])));
  if (value === "now") return `${localDate(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return undefined;
}

export function initialValues(fields: readonly FieldDef[], params: Readonly<Record<string, string>> = {}): Values {
  const v: Values = {};
  for (const f of fields) {
    const d =
      f.default ??
      (f.kind === "toggle" ? "false" : f.kind === "select" || f.kind === "segmented" ? f.options[0].value : "");
    v[f.id] = params[f.id] ?? (d === "today" || d === "now" || d.startsWith("today+") ? "" : d);
  }
  return v;
}

/** Form state with URL presets applied and "today"/"now" filled in on the client. */
export function useFieldValues(fields: readonly FieldDef[], params: Readonly<Record<string, string>> = {}) {
  const [values, setValues] = useState<Values>(() => initialValues(fields, params));
  useEffect(() => {
    const filled: Values = {};
    for (const f of fields) {
      const d = f.default && dynamicDefault(f.default);
      if (d && !params[f.id]) filled[f.id] = d;
    }
    // A one-time sync with the clock, which the server cannot know.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Object.keys(filled).length) setValues((v) => ({ ...v, ...filled }));
  }, [fields, params]);
  const set = (id: string, value: string) => setValues((v) => ({ ...v, [id]: value }));
  return [values, set, setValues] as const;
}

export function FieldsForm({
  fields, values, onChange, className,
}: {
  fields: readonly FieldDef[];
  values: Values;
  onChange: (id: string, value: string) => void;
  className?: string;
}) {
  const visible = fields.filter((f) => !f.show || f.show(values));
  if (!visible.length) return null;
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {visible.map((f) => {
        const full = f.width === "full" || f.kind === "textarea" || f.kind === "segmented";
        return (
          <div key={f.id} className={cn("min-w-0", full && "sm:col-span-2 lg:col-span-3")}>
            <FieldControl field={f} value={values[f.id] ?? ""} onChange={(v) => onChange(f.id, v)} />
          </div>
        );
      })}
    </div>
  );
}

function FieldControl({ field: f, value, onChange }: { field: FieldDef; value: string; onChange: (v: string) => void }) {
  if (f.kind === "toggle") {
    return (
      <div className="flex h-full items-end pb-1.5">
        <SwitchRow label={f.label} checked={value === "true"} onChange={(c) => onChange(String(c))} />
      </div>
    );
  }
  if (f.kind === "segmented") {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{f.label}</span>
        <div>
          <Segmented label={f.label} value={value} options={f.options} onChange={onChange} />
        </div>
      </div>
    );
  }
  return (
    <Field label={f.label} hint={f.hint}>
      {(id) => <Control id={id} field={f} value={value} onChange={onChange} />}
    </Field>
  );
}

function Control({ id, field: f, value, onChange }: { id: string; field: FieldDef; value: string; onChange: (v: string) => void }) {
  switch (f.kind) {
    case "number":
      return (
        <div className="flex items-center rounded-lg border border-input bg-background focus-within:ring-3 focus-within:ring-ring/50">
          {f.prefix && <span className="pl-2.5 text-sm text-muted-foreground">{f.prefix}</span>}
          <Input
            id={id}
            type="number"
            inputMode="decimal"
            min={f.min}
            max={f.max}
            step={f.step ?? "any"}
            placeholder={f.placeholder}
            className="h-9 border-0 bg-transparent tabular shadow-none focus-visible:ring-0 dark:bg-transparent"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          {f.suffix && <span className="pr-2.5 text-sm whitespace-nowrap text-muted-foreground">{f.suffix}</span>}
        </div>
      );
    case "text":
      return (
        <Input id={id} placeholder={f.placeholder} className={cn("h-9", f.mono && "font-mono")} value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
      );
    case "textarea":
      return (
        <Textarea id={id} placeholder={f.placeholder} rows={f.rows ?? 5} className={cn("min-h-24", f.mono && "font-mono text-sm")} value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
      );
    case "select":
      return (
        <NativeSelect id={id} className="h-9 w-full" value={value} onChange={(e) => onChange(e.target.value)}>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </NativeSelect>
      );
    case "date":
      return <Input id={id} type="date" className="h-9" value={value} onChange={(e) => onChange(e.target.value)} />;
    case "datetime":
      return <Input id={id} type="datetime-local" className="h-9" value={value} onChange={(e) => onChange(e.target.value)} />;
    case "time":
      return <Input id={id} type="time" className="h-9" value={value} onChange={(e) => onChange(e.target.value)} />;
    case "color":
      return (
        <div className="flex items-center gap-2">
          <input
            aria-label={`${f.label} picker`}
            type="color"
            className="h-9 w-11 shrink-0 cursor-pointer rounded-md border bg-transparent p-0.5"
            value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
            onChange={(e) => onChange(e.target.value)}
          />
          <Input id={id} className="h-9 font-mono" value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
        </div>
      );
    default:
      return null;
  }
}

/** Parses a number field; empty or invalid gives NaN. Accepts "1,00,000" style separators. */
export function num(s: string | undefined): number {
  if (s === undefined) return Number.NaN;
  const t = s.replace(/[,\s_]/g, "");
  return t === "" ? Number.NaN : Number(t);
}
