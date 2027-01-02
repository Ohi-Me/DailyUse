/**
 * Length units. Factors are integers in micrometres so conversions between metric and
 * imperial units stay exact (1 in = 25,400 µm by definition).
 */
export const LENGTH_UNITS = [
  { id: "mm", name: "Millimetres", symbol: "mm", um: 1_000, aliases: ["mm", "millimeter", "millimeters", "millimetre", "millimetres"] },
  { id: "cm", name: "Centimetres", symbol: "cm", um: 10_000, aliases: ["cm", "centimeter", "centimeters", "centimetre", "centimetres"] },
  { id: "m", name: "Metres", symbol: "m", um: 1_000_000, aliases: ["m", "meter", "meters", "metre", "metres", "mtr"] },
  { id: "km", name: "Kilometres", symbol: "km", um: 1_000_000_000, aliases: ["km", "kms", "kilometer", "kilometers", "kilometre", "kilometres"] },
  { id: "in", name: "Inches", symbol: "in", um: 25_400, aliases: ["in", "inch", "inches"] },
  { id: "ft", name: "Feet", symbol: "ft", um: 304_800, aliases: ["ft", "foot", "feet"] },
  { id: "yd", name: "Yards", symbol: "yd", um: 914_400, aliases: ["yd", "yds", "yard", "yards"] },
  { id: "mi", name: "Miles", symbol: "mi", um: 1_609_344_000, aliases: ["mi", "mile", "miles"] },
  { id: "nmi", name: "Nautical miles", symbol: "nmi", um: 1_852_000_000, aliases: ["nmi", "nautical mile", "nautical miles"] },
] as const;

export type LengthUnitId = (typeof LENGTH_UNITS)[number]["id"];

const byId = new Map<string, (typeof LENGTH_UNITS)[number]>(LENGTH_UNITS.map((u) => [u.id, u]));
const byAlias = new Map<string, LengthUnitId>();
for (const u of LENGTH_UNITS) for (const a of u.aliases) byAlias.set(a, u.id);

export function isLengthUnit(id: string): id is LengthUnitId {
  return byId.has(id);
}

export function lengthUnitFromAlias(word: string): LengthUnitId | undefined {
  return byAlias.get(word.toLowerCase());
}

export function convertLength(value: number, from: LengthUnitId, to: LengthUnitId): number {
  const f = byId.get(from);
  const t = byId.get(to);
  if (!f || !t) throw new Error(`Unknown unit ${from} or ${to}`);
  if (from === to) return value;
  // Multiply first, then divide, to keep integer factors exact where possible.
  return (value * f.um) / t.um;
}
