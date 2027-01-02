"use client";

import { Download } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { mergePdfs, type MergeResult } from "@/engines/pdf/merge";
import { isAbortError } from "@/engines/types";
import { downloadBlob, formatBytes } from "@/lib/files";
import { ErrorNote } from "../parts/controls";
import { describeError } from "../parts/errors";
import { Dropzone, FileList, type PickedFile } from "../parts/files";

export default function MergePdf() {
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [result, setResult] = useState<MergeResult>();
  const [error, setError] = useState<{ message: string; hint?: string }>();
  const [progress, setProgress] = useState<string>();
  const abort = useRef<AbortController>(null);
  const busy = progress !== undefined;

  function change(next: PickedFile[]) {
    setFiles(next);
    setResult(undefined);
    setError(undefined);
  }

  async function run() {
    const controller = new AbortController();
    abort.current = controller;
    setError(undefined);
    setResult(undefined);
    setProgress("Starting");
    try {
      const sources = await Promise.all(
        files.map(async ({ file }) => ({ name: file.name, bytes: await file.arrayBuffer() })),
      );
      setResult(
        await mergePdfs(sources, {
          signal: controller.signal,
          onProgress: (f, label) => setProgress(label ?? `${Math.round(f * 100)}%`),
        }),
      );
    } catch (e) {
      if (!isAbortError(e)) setError(describeError(e));
    } finally {
      setProgress(undefined);
    }
  }

  return (
    <div className="space-y-4">
      <div inert={busy}>
        <Dropzone accept={["pdf"]} maxSizeMB={500} label="Choose PDF files" onFiles={(f) => change([...files, ...f])} />
      </div>
      <FileList files={files} onChange={change} reorder disabled={busy} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="lg" onClick={run} disabled={busy || files.length < 2}>
          Merge PDF
        </Button>
        {busy && (
          <Button variant="outline" size="lg" onClick={() => abort.current?.abort()}>
            Cancel
          </Button>
        )}
        <p role="status" className="text-sm text-muted-foreground">
          {progress ?? (files.length === 1 ? "Add at least one more file." : "")}
        </p>
      </div>
      <ErrorNote {...error} />
      {result && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-success-soft px-3 py-3">
          <p className="text-sm font-medium text-success">
            Merged {result.pageCount} pages · {formatBytes(result.bytes.length)}
          </p>
          <Button
            onClick={() =>
              downloadBlob(new Blob([result.bytes as BlobPart], { type: "application/pdf" }), "merged.pdf")
            }
          >
            <Download aria-hidden="true" />
            Download
          </Button>
        </div>
      )}
    </div>
  );
}
