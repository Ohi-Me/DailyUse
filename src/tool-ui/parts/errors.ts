import { ToolError } from "@/engines/types";

export function describeError(e: unknown): { message: string; hint?: string } {
  if (e instanceof ToolError) return { message: e.message, hint: e.hint };
  return { message: "Something went wrong", hint: "Try again, or try a smaller file." };
}
