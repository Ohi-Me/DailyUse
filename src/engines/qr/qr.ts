import QRCode from "qrcode";
import { ToolError } from "../types";

export type QrEcc = "L" | "M" | "Q" | "H";

export interface QrOptions {
  ecc: QrEcc;
  /** Quiet zone in modules (the spec recommends 4). */
  margin: number;
  dark: string;
  light: string;
  /** Output width in pixels for PNG. */
  size: number;
}

export const DEFAULT_QR: QrOptions = { ecc: "M", margin: 4, dark: "#111111", light: "#ffffff", size: 512 };

function toToolError(e: unknown): never {
  const msg = e instanceof Error ? e.message : String(e);
  if (/too big|amount of data/i.test(msg)) {
    throw new ToolError("This text is too long for a QR code", "Shorten it, or lower the error correction level.");
  }
  throw new ToolError("Could not create the QR code");
}

export async function qrSvg(text: string, o: QrOptions): Promise<string> {
  if (!text) throw new ToolError("Enter a link or some text");
  try {
    return await QRCode.toString(text, {
      type: "svg",
      errorCorrectionLevel: o.ecc,
      margin: o.margin,
      color: { dark: o.dark, light: o.light },
    });
  } catch (e) {
    return toToolError(e);
  }
}

export async function qrPngDataUrl(text: string, o: QrOptions): Promise<string> {
  if (!text) throw new ToolError("Enter a link or some text");
  try {
    return await QRCode.toDataURL(text, {
      errorCorrectionLevel: o.ecc,
      margin: o.margin,
      width: o.size,
      color: { dark: o.dark, light: o.light },
    });
  } catch (e) {
    return toToolError(e);
  }
}

/** Contrast check: scanners need dark modules on a light background. */
export function qrContrastWarning(dark: string, light: string): string | undefined {
  const lum = (hex: string) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return undefined;
    const n = Number.parseInt(m[1], 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const d = lum(dark);
  const l = lum(light);
  if (d === undefined || l === undefined) return undefined;
  if (d > l) return "Use a darker colour for the code than for the background, or many scanners will fail.";
  const ratio = (l + 0.05) / (d + 0.05);
  if (ratio < 4) return "The colours are too similar. Increase the contrast so phones can scan the code.";
  return undefined;
}
