import type { FieldDef, Values } from "../parts/fields";

export interface TextStat {
  label: string;
  value: string | number;
}

export interface TextResult {
  /** Main text output (shown in a read-only box with copy and download). */
  output?: string;
  stats?: TextStat[];
  table?: { caption?: string; head: string[]; rows: (string | number)[][] };
  /** Line-level diff, rendered with colours. */
  diff?: { kind: "same" | "add" | "del"; text: string }[];
  /** Coloured bar for scores, 0–4. */
  meter?: { score: number; label: string };
  error?: string;
  note?: string;
  /** Overrides the config's download extension for this result (e.g. the chosen subtitle format). */
  extension?: string;
}

export interface TextConfig {
  fields?: readonly FieldDef[];
  /** null: a generator with no text input. */
  input: { label: string; placeholder?: string; sample?: string; mono?: boolean } | null;
  second?: { label: string; placeholder?: string; sample?: string };
  /** Output box label; a .txt (or given extension) download uses the tool name. */
  outputLabel?: string;
  extension?: string;
  mono?: boolean;
  run: (text: string, v: Values, second: string) => TextResult | Promise<TextResult>;
  /** Show a "Generate again" button (randomised output). */
  regenerate?: boolean;
  /** Re-run only when asked (slow work such as key derivation). */
  manual?: string;
}
