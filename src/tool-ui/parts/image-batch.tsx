"use client";

import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { extensionFor, type EncodedImage } from "@/engines/image/canvas";
import { baseName, downloadBlob, formatBytes } from "@/lib/files";
import { ErrorNote } from "./controls";
import { describeError } from "./errors";
import { Dropzone, FileList, type PickedFile } from "./files";

const ACCEPT = ["jpg", "jpeg", "png", "webp", "avif", "gif", "bmp"];

interface Row {
  key: string;
  source: File;
  output?: EncodedImage;
  name?: string;
  url?: string;
  error?: { message: string; hint?: string };
}

/** Shared flow for image tools: add files → options → run → download each or all. */
export function ImageBatch({
  action,
  suffix,
  process,
  optionsKey,
  children,
}: {
  action: string;
  suffix: string;
  process: (file: File) => Promise<EncodedImage>;
  /** Changes whenever an option changes, so old results are cleared. */
  optionsKey: string;
  children: React.ReactNode;
}) {
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [seenOptions, setSeenOptions] = useState(optionsKey);

  if (seenOptions !== optionsKey) {
    setSeenOptions(optionsKey);
    setRows([]);
  }

  // Free a preview URL only once its row is gone: rows grow one by one while a batch runs.
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const current = new Set(rows.flatMap((r) => (r.url ? [r.url] : [])));
    urls.current.forEach((url) => !current.has(url) && URL.revokeObjectURL(url));
    urls.current = current;
  }, [rows]);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  async function run() {
    setBusy(true);
    setRows([]);
    const done: Row[] = [];
    // One at a time: decoding many large photos at once can exhaust a phone's memory.
    for (const { key, file } of files) {
      try {
        const output = await process(file);
        done.push({
          key,
          source: file,
          output,
          name: `${baseName(file.name)}${suffix ? `-${suffix}` : ""}.${extensionFor(output.blob.type)}`,
          url: URL.createObjectURL(output.blob),
        });
      } catch (e) {
        done.push({ key, source: file, error: describeError(e) });
      }
      setRows([...done]);
    }
    setBusy(false);
  }

  const ready = rows.filter((r) => r.output);

  return (
    <div className="space-y-4">
      {/* Files and options are locked while a batch runs, so results always match them. */}
      <div className="space-y-4" inert={busy}>
        <Dropzone
          accept={ACCEPT}
          maxSizeMB={50}
          label="Choose images"
          onFiles={(f) => {
            setFiles([...files, ...f]);
            setRows([]);
          }}
        />
        <FileList
          files={files}
          disabled={busy}
          onChange={(f) => {
            setFiles(f);
            setRows([]);
          }}
        />
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="lg" onClick={run} disabled={busy || !files.length}>
          {action}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {busy ? `Working on ${rows.length + 1} of ${files.length}…` : ""}
        </p>
      </div>
      {rows.length > 0 && (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.key} className="flex flex-wrap items-center gap-3 rounded-lg border p-2">
              {r.output && r.url ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL */}
                  <img src={r.url} alt="" className="size-14 rounded-md border object-cover" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-medium">{r.name}</p>
                    <p className="text-muted-foreground tabular">
                      {formatBytes(r.source.size)} → {formatBytes(r.output.blob.size)} · {r.output.width}×
                      {r.output.height}
                    </p>
                    {r.output.note && <p className="text-warning">{r.output.note}</p>}
                    {r.output.fellBackFrom && (
                      <p className="text-warning">
                        This browser cannot save {r.output.fellBackFrom}; another format was used.
                      </p>
                    )}
                  </div>
                  <Button variant="outline" onClick={() => downloadBlob(r.output!.blob, r.name!)}>
                    <Download aria-hidden="true" />
                    Download
                  </Button>
                </>
              ) : (
                <ErrorNote message={r.error?.message} hint={r.error?.hint} />
              )}
            </li>
          ))}
        </ul>
      )}
      {!busy && ready.length > 1 && (
        <Button onClick={() => ready.forEach((r) => downloadBlob(r.output!.blob, r.name!))}>Download all</Button>
      )}
    </div>
  );
}
