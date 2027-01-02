import { PER_DAY } from "./day";
import { countOf, dice, make, shuffled, TYPES, type Puzzle, type TypeId } from "./make";

export * from "./day";

const orders = new Map<TypeId, number[]>();
function placeOf(type: TypeId, day: number) {
  let o = orders.get(type);
  if (!o) orders.set(type, (o = shuffled(Array.from({ length: countOf(type) }, (_, i) => i), dice(`order ${type}`))));
  return o[day % o.length];
}

/** Ten puzzles of ten different types. The date alone decides, so everyone gets the same ones in the same order. */
export function dailySet(day: string): Puzzle[] {
  const n = Date.parse(`${day}T00:00:00Z`) / 86_400_000;
  return shuffled(TYPES, dice(`day ${day}`)).slice(0, PER_DAY).map((t) => make(t.id, placeOf(t.id, n)));
}
export const dailyTypes = (day: string) => shuffled(TYPES, dice(`day ${day}`)).slice(0, PER_DAY);
