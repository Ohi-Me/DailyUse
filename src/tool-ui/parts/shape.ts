/**
 * Fits data read from browser storage to the shape a tool expects, so an old, edited or damaged value can never crash
 * the page. `like` is the tool's starting value: matching parts are kept, everything else falls back to it.
 */
export function sameShape<T>(data: unknown, like: T): T {
  return fit(data, like, 0) as T;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

function fit(data: unknown, like: unknown, depth: number): unknown {
  if (like === null || like === undefined || depth > 6) return data === undefined ? like : data;
  if (Array.isArray(like)) {
    if (!Array.isArray(data)) return like;
    const kinds = new Set(like.map((x) => (Array.isArray(x) ? "array" : typeof x)));
    if (kinds.size !== 1) return data.filter((x) => x !== null && x !== undefined);
    return data
      .filter((x) => x !== null && (Array.isArray(x) ? "array" : typeof x) === [...kinds][0])
      .map((x) => fit(x, isObj(x) ? shared(like.filter(isObj)) : like[0], depth + 1));
  }
  if (isObj(like)) {
    if (!isObj(data)) return like;
    const keys = Object.keys(like);
    // An empty object is a lookup table that grows, so any entry is allowed in it.
    if (!keys.length) return Object.fromEntries(Object.entries(data).filter(([k]) => k !== "__proto__"));
    const out: Record<string, unknown> = Object.fromEntries(Object.entries(data).filter(([k]) => k !== "__proto__"));
    for (const k of keys) out[k] = Object.hasOwn(data, k) ? fit(data[k], like[k], depth + 1) : like[k];
    return out;
  }
  if (typeof data !== typeof like || (typeof data === "number" && !Number.isFinite(data))) return like;
  return data;
}

/** Only the fields every sample item has: optional ones must not be invented for stored items. */
function shared(items: Record<string, unknown>[]): Record<string, unknown> {
  return Object.fromEntries(Object.entries(items[0] ?? {}).filter(([k]) => items.every((i) => Object.hasOwn(i, k))));
}

const NO = Symbol("does not fit");
type Test = (x: unknown) => boolean;

/** A resume from storage or a backup file. */
export const RESUME_SHAPE = {
  name: "", title: "", email: "", phone: "", location: "", links: "", summary: "", skills: "", certifications: "", achievements: "", languages: "",
  experience: [{ role: "", org: "", place: (x: unknown) => maybe("string")(x), start: "", end: "", bullets: "" }],
  education: [{ degree: "", school: "", year: "", score: (x: unknown) => maybe("string")(x) }],
  projects: [{ name: "", link: (x: unknown) => maybe("string")(x), bullets: "" }],
  order: (x: unknown) => maybeTexts(x),
};

/** Checks for fields that need more than a type, used inside a sample. */
export const isDay: Test = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x));
export const maybe = (type: "string" | "number" | "boolean"): Test => (x) => x === undefined || x === null || typeof x === type;
export const maybeTexts: Test = (x) => x === undefined || (Array.isArray(x) && x.every((s) => typeof s === "string"));
export const oneOf = (...all: string[]): Test => (x) => typeof x === "string" && all.includes(x);

/**
 * For stores that start empty: `sample` describes one good value. List entries that don't fit are left out, and a value
 * that doesn't fit at all becomes `start`.
 */
export function keepGood<T>(data: unknown, sample: unknown, start: T): T {
  const out = accept(isObj(start) ? fit(data, start, 0) : data, sample);
  return out === NO ? start : (out as T);
}

function accept(data: unknown, sample: unknown): unknown {
  if (typeof sample === "function") return (sample as Test)(data) ? data : NO;
  if (Array.isArray(sample)) return Array.isArray(data) ? data.map((x) => accept(x, sample[0])).filter((x) => x !== NO) : NO;
  if (isObj(sample)) {
    if (!isObj(data)) return NO;
    const out: Record<string, unknown> = Object.fromEntries(Object.entries(data).filter(([k]) => k !== "__proto__"));
    for (const [k, s] of Object.entries(sample)) {
      const v = accept(Object.hasOwn(data, k) ? data[k] : undefined, s);
      if (v === NO) return NO;
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return typeof data === typeof sample && (typeof data !== "number" || Number.isFinite(data)) ? data : NO;
}
