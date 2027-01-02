"use client";

import { ArrowDown, ArrowUp, FileUp, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { formatBytes, hasExtension } from "@/lib/files";
import { readPendingFiles } from "@/lib/pending-files";

export interface PickedFile {
  key: string;
  file: File;
}

/** Click or drop. Files of the wrong type or over the size limit are reported and skipped. */
export function Dropzone({
  accept, maxSizeMB, onFiles, label,
}: {
  accept: readonly string[];
  maxSizeMB: number;
  onFiles: (files: PickedFile[]) => void;
  label: string;
}) {
  const [over, setOver] = useState(false);
  /** "*" accepts any file type. */
  const any = accept.includes("*");

  function take(list: ArrayLike<File> | null) {
    const ok: PickedFile[] = [];
    for (const file of Array.from(list ?? [])) {
      if (!any && !hasExtension(file, accept)) toast.error(`"${file.name}" is not a supported file type`);
      else if (file.size > maxSizeMB * 1024 * 1024) toast.error(`"${file.name}" is over ${maxSizeMB} MB`);
      else ok.push({ key: crypto.randomUUID(), file });
    }
    if (ok.length) onFiles(ok);
  }

  // Files dropped on the home page arrive here, once per mounted tool.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const waiting = readPendingFiles();
    if (waiting.length) take(waiting);
    // Runs on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files);
      }}
      className={cn(
        "dropzone group flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-10 text-center has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        over ? "is-over border-brand bg-brand-soft" : "hover:border-foreground/25",
      )}
    >
      <span className="dropzone-icon inline-flex size-12 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
        <FileUp className="size-6" aria-hidden="true" />
      </span>
      <span className="font-medium">{label}</span>
      <span className="text-xs text-muted-foreground">
        or drop them here · {any ? "Any file type" : accept.join(", ").toUpperCase()} · up to {maxSizeMB} MB each
      </span>
      <input
        type="file"
        multiple
        accept={any ? undefined : accept.map((a) => `.${a}`).join(",")}
        className="sr-only"
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );
}

export function FileList({
  files, onChange, reorder, disabled,
}: {
  files: PickedFile[];
  onChange: (files: PickedFile[]) => void;
  reorder?: boolean;
  disabled?: boolean;
}) {
  if (!files.length) return null;
  function move(i: number, by: number) {
    const next = [...files];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  }
  return (
    <ul className="divide-y rounded-lg border">
      {files.map(({ key, file }, i) => (
        <li key={key} className="flex items-center gap-2 px-3 py-2 text-sm">
          <span className="min-w-0 flex-1 truncate">{file.name}</span>
          <span className="text-xs text-muted-foreground tabular">{formatBytes(file.size)}</span>
          {reorder && (
            <>
              <Button variant="ghost" size="icon-sm" disabled={disabled || i === 0} onClick={() => move(i, -1)} aria-label={`Move ${file.name} up`}>
                <ArrowUp />
              </Button>
              <Button variant="ghost" size="icon-sm" disabled={disabled || i === files.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${file.name} down`}>
                <ArrowDown />
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon-sm" disabled={disabled} onClick={() => onChange(files.filter((f) => f.key !== key))} aria-label={`Remove ${file.name}`}>
            <X />
          </Button>
        </li>
      ))}
    </ul>
  );
}
