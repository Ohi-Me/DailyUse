import type { FieldDef, Values } from "../parts/fields";

/** A file the tool produced. */
export interface FileOut {
  name: string;
  blob: Blob;
}

export interface FileToolResult {
  files?: FileOut[];
  /** Plain text output, shown with Copy and Download buttons. */
  text?: string;
  textName?: string;
  /** Small facts about the input or output, such as page counts. */
  stats?: { label: string; value: string }[];
  /** A self-contained HTML document; the tool offers "Save as PDF" through the browser's print dialog. */
  printHtml?: string;
  note?: string;
}

export interface RunContext {
  signal: AbortSignal;
  progress: (label: string) => void;
}

export interface FileToolConfig {
  /** Accepted extensions, lower case without dots. Empty for tools that only take typed input. */
  accept: string[];
  /** Allow several files. */
  multiple?: boolean;
  /** Fewest files needed to run (default 1, or 0 when accept is empty). */
  minFiles?: number;
  maxSizeMB?: number;
  /** Let the user reorder the file list (merge-style tools). */
  reorder?: boolean;
  fields?: FieldDef[];
  /** Button label, such as "Split PDF". */
  action: string;
  /** Dropzone label. */
  inputLabel?: string;
  /** Run once per file and collect the results, instead of once for all files. */
  perFile?: boolean;
  /** Short help shown under the options. */
  hint?: string;
  run: (files: File[], values: Values, ctx: RunContext) => Promise<FileToolResult>;
}
