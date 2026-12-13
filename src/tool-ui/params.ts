/** URL presets passed to every tool UI, e.g. { target: "50kb" }. */
export type ToolParams = Readonly<Record<string, string>>;
export interface ToolProps {
  params: ToolParams;
}
