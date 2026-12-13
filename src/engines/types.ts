/** Engine contract (plan §9.5). Engines are pure and UI-agnostic. */
export interface EngineContext {
  signal?: AbortSignal;
  onProgress?: (fraction: number, label?: string) => void;
}

/** A user-facing error: the message is safe and helpful to show as-is. */
export class ToolError extends Error {
  constructor(
    message: string,
    readonly hint?: string,
  ) {
    super(message);
    this.name = "ToolError";
  }
}

export function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
}

export function isAbortError(e: unknown): boolean {
  return e instanceof DOMException && e.name === "AbortError";
}
