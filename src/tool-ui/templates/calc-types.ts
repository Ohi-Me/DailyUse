import type { FieldDef, Values } from "../parts/fields";

/** How a number is shown: money/number use the chosen digit grouping (12,34,567 or 1,234,567). */
export type Fmt = "money" | "number" | "int" | "percent" | "text";

export interface CalcStat {
  label: string;
  value: number | string;
  fmt?: Fmt;
  unit?: string;
  /** Shown large at the top. */
  big?: boolean;
  /** Adds a copy button (codes, colours, timestamps). */
  copy?: boolean;
  tone?: "good" | "bad" | "warn";
}

export interface CalcResult {
  error?: string;
  stats?: CalcStat[];
  /** Stacked bar, e.g. invested vs returns. */
  split?: { label: string; value: number }[];
  table?: { caption: string; head: string[]; rows: (string | number)[][]; fmt?: Fmt[] };
  note?: string;
  swatches?: { label: string; color: string }[];
  sample?: { fg: string; bg: string };
  /** A live CSS preview: a box styled with `style` (camelCase keys) on a backdrop, for CSS generators. */
  preview?: { style: Record<string, string>; text?: string; backdrop?: "plain" | "colourful"; backdropColor?: string; wide?: boolean };
}

export interface CalcConfig {
  fields: FieldDef[];
  /** Returns null while the input is incomplete (nothing is shown, no error). */
  compute: (v: Values) => CalcResult | null;
  /** Shows the digit-grouping switch. */
  money?: boolean;
}
