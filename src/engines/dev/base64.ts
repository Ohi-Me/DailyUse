import { ToolError } from "../types";

function bytesToBinary(bytes: Uint8Array): string {
  let out = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    out += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return out;
}

export function encodeBase64(text: string, options: { urlSafe?: boolean } = {}): string {
  const b64 = btoa(bytesToBinary(new TextEncoder().encode(text)));
  return options.urlSafe ? b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : b64;
}

export function decodeBase64(input: string): string {
  let s = input.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (s.startsWith("data:")) s = s.slice(s.indexOf(",") + 1);
  if (!s) return "";
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) {
    throw new ToolError("This is not valid Base64", "Base64 only contains A–Z, a–z, 0–9, + / (or - _) and = padding.");
  }
  s = s.replace(/=+$/, "");
  if (s.length % 4 === 1) throw new ToolError("This Base64 text is cut short or has an extra character");
  s += "=".repeat((4 - (s.length % 4)) % 4);
  const binary = atob(s);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new ToolError(
      "The decoded data is not readable text",
      "It is probably a binary file such as an image. A Base64-to-file tool is planned.",
    );
  }
}
