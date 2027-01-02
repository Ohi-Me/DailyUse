/** Colours for the portraits. Each has a shade for folds and shadow, and a light for highlights. */
export interface Tone {
  name: string;
  base: string;
  dark: string;
  light: string;
}
export interface SkinTone extends Tone {
  lip: string;
  blush: string;
}

export const SKINS: readonly SkinTone[] = [
  { name: "Porcelain", base: "#fde2d0", dark: "#f0bfa5", light: "#fff1e6", lip: "#d2616f", blush: "#ff9c8f" },
  { name: "Peach", base: "#f7cba8", dark: "#e2a57c", light: "#ffe0c6", lip: "#c4525f", blush: "#f58a76" },
  { name: "Honey", base: "#e6b086", dark: "#c98c5f", light: "#f6cba6", lip: "#b1434f", blush: "#e67a62" },
  { name: "Almond", base: "#c98d61", dark: "#a96f45", light: "#dfa97f", lip: "#94343f", blush: "#d0644a" },
  { name: "Chestnut", base: "#a0653f", dark: "#80492a", light: "#bb8059", lip: "#73222c", blush: "#bd5338" },
  { name: "Cocoa", base: "#734830", dark: "#573221", light: "#916046", lip: "#4f1520", blush: "#a4482f" },
];

export const HAIRS: readonly Tone[] = [
  { name: "Black", base: "#2e2937", dark: "#1e1a26", light: "#544c63" },
  { name: "Dark brown", base: "#4a322c", dark: "#35211d", light: "#70514a" },
  { name: "Brown", base: "#7c4d32", dark: "#5f3722", light: "#a4714f" },
  { name: "Auburn", base: "#a94d2e", dark: "#86371d", light: "#cf7650" },
  { name: "Golden", base: "#dda651", dark: "#bb8233", light: "#f3cc87" },
  { name: "Grey", base: "#a9adbb", dark: "#8a8fa0", light: "#d0d3dd" },
  { name: "White", base: "#f0edf0", dark: "#d2ced8", light: "#ffffff" },
  { name: "Plum", base: "#7c4ea6", dark: "#5e3686", light: "#a57cca" },
];

export const WEARS: readonly Tone[] = [
  { name: "Navy", base: "#37437f", dark: "#28315f", light: "#6472b3" },
  { name: "Coral", base: "#e36f5a", dark: "#c25341", light: "#f59f8c" },
  { name: "Marigold", base: "#eeb03a", dark: "#cb8d20", light: "#fad383" },
  { name: "Leaf", base: "#3f9a78", dark: "#2d785c", light: "#74bf9f" },
  { name: "Teal", base: "#2f8f9d", dark: "#206e7a", light: "#68b8c3" },
  { name: "Sky", base: "#6c93e2", dark: "#4d73c0", light: "#9ebaf3" },
  { name: "Plum", base: "#8b5fb8", dark: "#6b4496", light: "#b38fd6" },
  { name: "Rose", base: "#d96b91", dark: "#b64d73", light: "#f09cb8" },
];

/** What a visitor changed on their portrait. Anything left out keeps the colours the portrait was drawn with. */
export interface Look {
  skin?: number;
  hair?: number;
  wear?: number;
  glasses?: boolean;
}

/** Everything a portrait needs to be painted. */
export interface Paint {
  skin: SkinTone;
  hair: Tone;
  wear: Tone;
  glasses: boolean;
}

export type Stock = Required<Look>;

export function paintOf(stock: Stock, look: Look = {}): Paint {
  return {
    skin: SKINS[look.skin ?? stock.skin] ?? SKINS[stock.skin],
    hair: HAIRS[look.hair ?? stock.hair] ?? HAIRS[stock.hair],
    wear: WEARS[look.wear ?? stock.wear] ?? WEARS[stock.wear],
    glasses: look.glasses ?? stock.glasses,
  };
}

/** Reads a look from storage and drops anything that is not one of ours. */
export function parseLook(x: unknown): Look | undefined {
  if (typeof x !== "object" || x === null) return undefined;
  const l = x as Record<string, unknown>;
  const pick = (v: unknown, list: readonly unknown[]) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < list.length ? (v as number) : undefined);
  const look: Look = {
    skin: pick(l.skin, SKINS),
    hair: pick(l.hair, HAIRS),
    wear: pick(l.wear, WEARS),
    glasses: typeof l.glasses === "boolean" ? l.glasses : undefined,
  };
  return Object.values(look).some((v) => v !== undefined) ? look : undefined;
}
