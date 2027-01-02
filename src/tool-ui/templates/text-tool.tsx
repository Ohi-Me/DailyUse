"use client";

import { Download, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TEXT_CONFIGS } from "../configs/text";
import { CopyButton } from "../parts/controls";
import { FieldsForm, useFieldValues } from "../parts/fields";
import type { ToolProps } from "../params";
import type { TextResult } from "./text-types";

const METER = ["bg-red-500", "bg-orange-500", "bg-amber-500", "bg-lime-500", "bg-emerald-600"];

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function TextTool({ params, toolId }: ToolProps) {
  const config = TEXT_CONFIGS[toolId];
  const [values, set] = useFieldValues(config?.fields ?? [], params);
  const [text, setText] = useState(params.text ?? "");
  const [second, setSecond] = useState("");
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState<TextResult | null>(null);
  const [busy, setBusy] = useState(false);

  // Runs after mount (and on every change), so random output never differs between server and client HTML.
  useEffect(() => {
    if (!config) return;
    if (config.manual && nonce === 0) return;
    let live = true;
    const timer = setTimeout(
      () => {
        setBusy(true);
        Promise.resolve()
          .then(() => config.run(text, values, second))
          .then(
            (r) => live && setResult(r),
            (e: unknown) => live && setResult({ error: e instanceof Error ? e.message : String(e) }),
          )
          .finally(() => live && setBusy(false));
      },
      text.length > 50_000 ? 250 : 0,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // A manual tool re-runs only on its button (nonce), not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, config?.manual ? [nonce] : [text, second, values, nonce, config]);

  if (!config) return <p role="alert">This tool is not configured.</p>;
  const name = toolId.split(".")[1];
  const empty = config.input && !text && !config.manual;

  return (
    <div className="space-y-4">
      {config.fields?.length ? <FieldsForm fields={config.fields} values={values} onChange={set} /> : null}

      {config.input && (
        <div className={cn("grid gap-3", config.second && "md:grid-cols-2")}>
          <label className="block min-w-0 space-y-1.5">
            <span className="flex items-center justify-between gap-3 text-sm font-medium">
              {config.input.label}
              {config.input.sample && !text && (
                <button type="button" className="shrink-0 py-1 text-sm font-normal text-brand-ink underline underline-offset-4" onClick={() => setText(config.input!.sample!)}>
                  Try an example
                </button>
              )}
            </span>
            <Textarea
              className={cn("min-h-48", config.input.mono && "font-mono text-[13px]")}
              placeholder={config.input.placeholder ?? "Paste or type here"}
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
            />
          </label>
          {config.second && (
            <label className="block min-w-0 space-y-1.5">
              <span className="flex items-center justify-between gap-3 text-sm font-medium">
                {config.second.label}
                {config.second.sample && !second && (
                  <button type="button" className="shrink-0 py-1 text-sm font-normal text-brand-ink underline underline-offset-4" onClick={() => setSecond(config.second!.sample!)}>
                    Try an example
                  </button>
                )}
              </span>
              <Textarea className="min-h-48" placeholder={config.second.placeholder} value={second} onChange={(e) => setSecond(e.target.value)} spellCheck={false} />
            </label>
          )}
        </div>
      )}

      {(config.regenerate || config.manual) && (
        <Button type="button" onClick={() => setNonce((n) => n + 1)} disabled={busy}>
          <RefreshCw className={cn("size-4", busy && "animate-spin")} aria-hidden />
          {config.manual ?? (result ? "Generate again" : "Generate")}
        </Button>
      )}

      <div aria-live="polite" className="space-y-4">
        {result?.error && !empty ? (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {result.error}
          </p>
        ) : result && !empty ? (
          <Output result={result} config={{ label: config.outputLabel, mono: config.mono }} file={`${name}.${result.extension ?? config.extension ?? "txt"}`} />
        ) : null}
      </div>
    </div>
  );
}

/** A single value of many thousand characters freezes the page while it is laid out in its small box. */
const clip = (value: string) => (value.length > 2000 ? `${value.slice(0, 2000)}…` : value);

function Output({ result, config, file }: { result: TextResult; config: { label?: string; mono?: boolean }; file: string }) {
  return (
    <>
      {result.meter && (
        <div className="space-y-1.5">
          <div className="flex gap-1" aria-hidden>
            {METER.map((c, i) => (
              <span key={c} className={cn("h-2 flex-1 rounded-full", i <= result.meter!.score ? METER[result.meter!.score] : "bg-muted")} />
            ))}
          </div>
          <p className="text-sm font-medium">{result.meter.label}</p>
        </div>
      )}
      {result.stats?.length ? (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {result.stats.map((s) => (
            <div key={s.label} className="min-w-0 rounded-lg border bg-card px-3 py-2">
              <dt className="text-xs text-muted-foreground">{s.label}</dt>
              <dd className="mt-0.5 font-semibold tabular-nums wrap-anywhere">{typeof s.value === "number" ? s.value.toLocaleString("en-IN") : clip(s.value)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {result.output !== undefined && (
        <div className="space-y-1.5">
          <span className="text-sm font-medium">{config.label ?? "Result"}</span>
          <Textarea readOnly value={result.output} aria-label={config.label ?? "Result"} className={cn("min-h-40", config.mono && "font-mono text-[13px]")} />
          <div className="flex flex-wrap gap-2">
            <CopyButton text={result.output} label="Copy" />
            <Button type="button" variant="outline" size="sm" onClick={() => download(result.output!, file)} disabled={!result.output}>
              <Download className="size-4" aria-hidden /> Download
            </Button>
          </div>
        </div>
      )}
      {result.diff && (
        <pre className="max-h-[32rem] overflow-auto rounded-lg border bg-card p-3 font-mono text-[13px] leading-relaxed">
          {result.diff.map((d, i) => (
            <div
              key={i}
              className={cn(
                "whitespace-pre-wrap",
                d.kind === "add" && "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
                d.kind === "del" && "bg-red-500/15 text-red-800 line-through decoration-red-400/60 dark:text-red-300",
              )}
            >
              <span className="mr-2 select-none text-muted-foreground">{d.kind === "add" ? "+" : d.kind === "del" ? "−" : " "}</span>
              {d.text || " "}
            </div>
          ))}
        </pre>
      )}
      {result.table && (
        <div className="max-h-[28rem] overflow-auto rounded-lg border">
          <table className="w-full text-sm">
            {result.table.caption && <caption className="px-3 py-2 text-left text-xs text-muted-foreground">{result.table.caption}</caption>}
            <thead className="sticky top-0 bg-muted">
              <tr>
                {result.table.head.map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 text-left font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.table.rows.map((r, i) => (
                <tr key={i} className="border-t">
                  {r.map((c, j) => (
                    <td key={j} className="px-3 py-1.5 align-top tabular-nums wrap-anywhere">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result.note && <p className="text-sm text-muted-foreground">{result.note}</p>}
    </>
  );
}
