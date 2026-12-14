"use client";

import { Download, FileArchive, Printer } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { isAbortError } from "@/engines/types";
import { downloadBlob, formatBytes } from "@/lib/files";
import { FILE_CONFIGS } from "../configs/files";
import { CopyButton, ErrorNote } from "../parts/controls";
import { describeError } from "../parts/errors";
import { FieldsForm, useFieldValues } from "../parts/fields";
import { Dropzone, FileList, type PickedFile } from "../parts/files";
import type { ToolProps } from "../params";
import type { FileOut, FileToolResult } from "./file-types";

/** Opens the browser's print dialog for an HTML document, where "Save as PDF" keeps real, selectable text. */
function printHtml(html: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  // No allow-scripts: a pasted or uploaded HTML file must never run code in this origin. allow-modals permits print().
  frame.setAttribute("sandbox", "allow-same-origin allow-modals");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  frame.srcdoc = html;
  frame.onload = () => {
    const w = frame.contentWindow;
    if (!w) return;
    w.focus();
    w.print();
    setTimeout(() => frame.remove(), 60_000);
  };
  document.body.appendChild(frame);
}

async function zipAll(files: FileOut[]) {
  const { zipSync } = await import("fflate");
  const used = new Set<string>();
  const entries: Record<string, Uint8Array> = {};
  for (const f of files) {
    let name = f.name;
    for (let i = 2; used.has(name); i++) name = f.name.replace(/(\.[^.]*)?$/, (ext) => `-${i}${ext}`);
    used.add(name);
    entries[name] = new Uint8Array(await f.blob.arrayBuffer());
  }
  return new Blob([zipSync(entries, { level: 0 }) as BlobPart], { type: "application/zip" });
}

function Preview({ file }: { file: FileOut }) {
  const url = useMemo(() => (file.blob.type.startsWith("image/") ? URL.createObjectURL(file.blob) : undefined), [file]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className="size-12 shrink-0 rounded border bg-[repeating-conic-gradient(#0000000d_0_25%,transparent_0_50%)] bg-[length:12px_12px] object-contain" />;
}

export default function FileTool({ toolId, params = {} }: ToolProps) {
  const config = FILE_CONFIGS[toolId];
  const [values, set] = useFieldValues(config?.fields ?? [], params);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [result, setResult] = useState<FileToolResult>();
  const [error, setError] = useState<{ message: string; hint?: string }>();
  const [progress, setProgress] = useState<string>();
  const abort = useRef<AbortController>(null);
  const optionsKey = JSON.stringify(values);
  const [seen, setSeen] = useState(optionsKey);
  if (seen !== optionsKey) {
    setSeen(optionsKey);
    setResult(undefined);
  }
  if (!config) return <p role="alert">This tool is not configured.</p>;

  const busy = progress !== undefined;
  const needsFiles = config.accept.length > 0;
  const min = config.minFiles ?? (needsFiles ? 1 : 0);

  function change(next: PickedFile[]) {
    setFiles(next);
    setResult(undefined);
    setError(undefined);
  }

  async function run() {
    if (!config) return;
    const controller = new AbortController();
    abort.current = controller;
    setError(undefined);
    setResult(undefined);
    setProgress("Starting…");
    const ctx = { signal: controller.signal, progress: (label: string) => setProgress(label) };
    try {
      const list = files.map((f) => f.file);
      if (config.perFile && list.length > 1) {
        const merged: FileToolResult = { files: [], stats: [] };
        const texts: string[] = [];
        for (const [i, file] of list.entries()) {
          ctx.progress(`File ${i + 1} of ${list.length}: ${file.name}`);
          const r = await config.run([file], values, ctx);
          merged.files!.push(...(r.files ?? []));
          if (r.text) texts.push(`===== ${file.name} =====\n${r.text}`);
          merged.note ??= r.note;
        }
        if (texts.length) merged.text = texts.join("\n\n");
        merged.stats = [{ label: "Files processed", value: String(list.length) }];
        setResult(merged);
      } else {
        setResult(await config.run(list, values, ctx));
      }
    } catch (e) {
      if (!isAbortError(e)) setError(describeError(e));
    } finally {
      setProgress(undefined);
    }
  }

  const outFiles = result?.files ?? [];
  const total = outFiles.reduce((a, f) => a + f.blob.size, 0);

  return (
    <div className="space-y-5">
      {needsFiles && (
        <>
          <div inert={busy}>
            <Dropzone
              accept={config.accept}
              maxSizeMB={config.maxSizeMB ?? 200}
              label={config.inputLabel ?? (config.multiple ? "Choose files" : "Choose a file")}
              onFiles={(f) => change(config.multiple ? [...files, ...f] : f.slice(0, 1))}
            />
          </div>
          <FileList files={files} onChange={change} reorder={config.reorder} disabled={busy} />
        </>
      )}

      {config.fields && config.fields.length > 0 && <FieldsForm fields={config.fields} values={values} onChange={set} />}
      {config.hint && <p className="text-sm text-muted-foreground">{config.hint}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <Button size="lg" onClick={run} disabled={busy || files.length < min}>
          {config.action}
        </Button>
        {busy && (
          <Button variant="outline" size="lg" onClick={() => abort.current?.abort()}>
            Cancel
          </Button>
        )}
        <p role="status" className="text-sm text-muted-foreground">
          {progress ?? (needsFiles && files.length < min ? (min > 1 ? `Add at least ${min} files.` : "Add a file to start.") : "")}
        </p>
      </div>

      <ErrorNote {...error} />

      {result && (
        <div className="space-y-4" aria-live="polite">
          {result.stats && result.stats.length > 0 && (
            <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {result.stats.map((s, i) => (
                <div key={`${s.label}-${i}`} className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                  <dd className="font-medium tabular break-words">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {outFiles.length > 0 && (
            <div className="space-y-2 rounded-xl border bg-success-soft/40 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="mr-auto text-sm font-medium text-success">
                  {outFiles.length === 1 ? "Ready" : `${outFiles.length} files ready`} · {formatBytes(total)}
                </p>
                {outFiles.length > 1 && (
                  <Button size="sm" onClick={async () => downloadBlob(await zipAll(outFiles), "dailyuse-files.zip")}>
                    <FileArchive aria-hidden="true" /> Download all (ZIP)
                  </Button>
                )}
              </div>
              <ul className="max-h-96 space-y-1.5 overflow-auto">
                {outFiles.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-lg bg-background px-3 py-2">
                    <Preview file={f} />
                    <span className="min-w-0 flex-1 truncate text-sm">{f.name}</span>
                    <span className="text-xs text-muted-foreground tabular">{formatBytes(f.blob.size)}</span>
                    <Button size="sm" variant={outFiles.length === 1 ? "default" : "outline"} onClick={() => downloadBlob(f.blob, f.name)}>
                      <Download aria-hidden="true" /> Download
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.printHtml && (
            <iframe
              title="Document preview"
              sandbox=""
              srcDoc={result.printHtml}
              className="h-[28rem] w-full rounded-xl border bg-white"
            />
          )}

          {result.printHtml && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-success-soft/40 p-3">
              <p className="mr-auto text-sm text-success">Ready. In the print dialog, choose “Save as PDF” as the destination.</p>
              <Button onClick={() => printHtml(result.printHtml!)}>
                <Printer aria-hidden="true" /> Save as PDF
              </Button>
              <Button variant="outline" onClick={() => downloadBlob(new Blob([result.printHtml!], { type: "text/html" }), "document.html")}>
                <Download aria-hidden="true" /> HTML
              </Button>
            </div>
          )}

          {result.text !== undefined && (
            <div className="space-y-2">
              <textarea readOnly value={result.text} rows={12} className="w-full rounded-lg border bg-muted/30 p-3 font-mono text-sm" aria-label="Output" />
              <div className="flex gap-2">
                <CopyButton text={result.text} />
                <Button size="sm" variant="outline" onClick={() => downloadBlob(new Blob([result.text!], { type: "text/plain;charset=utf-8" }), result.textName ?? "output.txt")}>
                  <Download aria-hidden="true" /> Download
                </Button>
              </div>
            </div>
          )}

          {result.note && <p className="text-sm text-muted-foreground">{result.note}</p>}
        </div>
      )}
    </div>
  );
}
