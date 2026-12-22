"use client";

import { Download } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/files";
import { CALC_CONFIGS } from "../configs/calculators";
import { CopyButton, ErrorNote, Segmented } from "../parts/controls";
import { FieldsForm, useFieldValues } from "../parts/fields";
import type { ToolProps } from "../params";
import type { CalcStat, Fmt } from "./calc-types";

type Grouping = "en-IN" | "en-US";
const noop = () => () => {};
const GROUPING_KEY = "du-grouping";
const SPLIT_COLORS = ["bg-brand", "bg-chart-2", "bg-chart-3", "bg-chart-4"];

export function formatValue(value: number | string, fmt: Fmt = "number", grouping: Grouping = "en-IN", decimals = 4): string {
  if (typeof value === "string") return value;
  if (!Number.isFinite(value)) return "—";
  switch (fmt) {
    case "int":
      return Math.round(value).toLocaleString(grouping);
    case "percent":
      return `${value.toLocaleString(grouping, { maximumFractionDigits: 2 })}%`;
    case "money":
      return value.toLocaleString(grouping, { maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2 });
    case "text":
      return String(value);
    default:
      return value.toLocaleString(grouping, { maximumFractionDigits: decimals });
  }
}

function toCsv(head: string[], rows: string[][]): string {
  const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\n");
}

export default function Calculator({ params, toolId }: ToolProps) {
  const config = CALC_CONFIGS[toolId];
  const [values, set] = useFieldValues(config.fields, params);
  const [grouping, setGrouping] = useState<Grouping>("en-IN");

  useEffect(() => {
    const saved = localStorage.getItem(GROUPING_KEY);
    // Restores a saved preference once; the server always renders the default.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved === "en-US" || saved === "en-IN") setGrouping(saved);
  }, []);

  // Results depend on the browser (today's date, local time zone), so they render after hydration.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const result = useMemo(() => {
    if (!mounted) return null;
    try {
      return config.compute(values);
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Could not calculate" };
    }
  }, [config, values, mounted]);

  // Four decimals suit maths and science; for money and health they only suggest false precision.
  const decimals = /^(health|finance|business)\./.test(toolId) ? 2 : 4;
  const fmt = (s: CalcStat) => `${formatValue(s.value, s.fmt, grouping, decimals)}${s.unit ? ` ${s.unit}` : ""}`;
  const big = result?.stats?.filter((s) => s.big) ?? [];
  const small = result?.stats?.filter((s) => !s.big) ?? [];
  const splitTotal = result?.split?.reduce((a, b) => a + Math.max(0, b.value), 0) ?? 0;

  return (
    <div className="space-y-6">
      <FieldsForm fields={config.fields} values={values} onChange={set} />

      {config.money && (
        <Segmented
          label="Digit grouping"
          value={grouping}
          onChange={(g) => {
            setGrouping(g);
            localStorage.setItem(GROUPING_KEY, g);
          }}
          options={[
            { value: "en-IN", label: "12,34,567" },
            { value: "en-US", label: "1,234,567" },
          ]}
        />
      )}

      {result?.error && <ErrorNote message={result.error} />}

      {result && !result.error && (
        <div className="space-y-4" aria-live="polite">
          {big.length > 0 && (
            <dl className="grid gap-3 sm:grid-cols-2">
              {big.map((s, i) => (
                <div key={`${s.label}-${i}`} className="min-w-0 rounded-xl border bg-brand-soft/40 p-4">
                  <dt className="text-sm text-muted-foreground">{s.label}</dt>
                  <dd
                    className={cn(
                      "mt-1 text-3xl font-semibold tabular wrap-anywhere",
                      s.tone === "good" && "text-success",
                      s.tone === "bad" && "text-danger",
                      s.tone === "warn" && "text-warning",
                    )}
                  >
                    <span key={fmt(s)} className="value-pop">
                      {fmt(s)}
                    </span>
                  </dd>
                  {s.copy && (
                    <div className="mt-2">
                      <CopyButton text={fmt(s)} />
                    </div>
                  )}
                </div>
              ))}
            </dl>
          )}

          {result.split && splitTotal > 0 && (
            <div>
              <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                {result.split.map((p, i) => (
                  <div key={p.label} className={cn("transition-[width] duration-300 ease-out", SPLIT_COLORS[i % SPLIT_COLORS.length])} style={{ width: `${(Math.max(0, p.value) / splitTotal) * 100}%` }} />
                ))}
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {result.split.map((p, i) => (
                  <li key={p.label} className="flex items-center gap-1.5">
                    <span className={cn("size-2.5 rounded-full", SPLIT_COLORS[i % SPLIT_COLORS.length])} />
                    {p.label} · {Math.round((Math.max(0, p.value) / splitTotal) * 100)}%
                  </li>
                ))}
              </ul>
            </div>
          )}

          {small.length > 0 && (
            <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {small.map((s, i) => (
                <div key={`${s.label}-${i}`} className="flex min-w-0 items-start justify-between gap-2 rounded-lg border p-3">
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{s.label}</dt>
                    <dd
                      className={cn(
                        "text-lg font-semibold tabular wrap-anywhere",
                        s.tone === "good" && "text-success",
                        s.tone === "bad" && "text-danger",
                        s.tone === "warn" && "text-warning",
                      )}
                    >
                      {fmt(s)}
                    </dd>
                  </div>
                  {s.copy && <CopyButton text={fmt(s)} label="Copy" />}
                </div>
              ))}
            </dl>
          )}

          {result.swatches && (
            <div className="flex flex-wrap gap-3">
              {result.swatches.map((s) => (
                <div key={s.label} className="text-center text-xs text-muted-foreground">
                  <div className="mb-1 size-14 rounded-lg border" style={{ background: s.color }} />
                  {s.label}
                </div>
              ))}
            </div>
          )}

          {result.sample && (
            <div className="rounded-xl border p-5" style={{ color: result.sample.fg, background: result.sample.bg }}>
              <p className="text-2xl font-semibold">Large heading text</p>
              <p className="mt-1 text-sm">Normal body text at 14 pixels. The quick brown fox jumps over the lazy dog.</p>
            </div>
          )}

          {result.preview && (
            <div
              className={`grid place-items-center rounded-xl border ${result.preview.wide ? "p-2" : "min-h-56 p-8"}`}
              style={result.preview.backdrop === "colourful" ? { background: "linear-gradient(135deg, #f97316, #db2777 45%, #6366f1)" } : { background: result.preview.backdropColor ?? "var(--muted)" }}
              aria-label="Preview"
            >
              <div className={result.preview.wide ? "w-full" : "grid min-h-28 w-full max-w-64 place-items-center p-4 text-center text-sm font-medium"} style={result.preview.style} role={result.preview.wide ? "img" : undefined} aria-label={result.preview.wide ? result.preview.text : undefined}>
                {result.preview.wide ? null : (result.preview.text ?? "Preview")}
              </div>
            </div>
          )}

          {result.note && <p className="text-sm text-muted-foreground">{result.note}</p>}

          {result.table && result.table.rows.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium">{result.table.caption}</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const t = result.table!;
                    const rows = t.rows.map((r) => r.map((c) => (typeof c === "number" ? String(Math.round(c * 100) / 100) : c)));
                    downloadBlob(new Blob([toCsv(t.head, rows)], { type: "text/csv" }), `${toolId.split(".")[1]}.csv`);
                  }}
                >
                  <Download aria-hidden="true" />
                  CSV
                </Button>
              </div>
              <div className="max-h-96 overflow-auto rounded-lg border">
                <table className="w-full text-sm tabular">
                  <thead className="sticky top-0 bg-muted text-left">
                    <tr>
                      {result.table.head.map((h) => (
                        <th key={h} scope="col" className="px-3 py-2 font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.table.rows.map((r, i) => (
                      <tr key={i} className="border-t">
                        {r.map((c, j) => (
                          <td key={j} className="px-3 py-1.5">
                            {formatValue(c, result.table!.fmt?.[j], grouping)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
