/**
 * Unit tables for the generic converter. Linear units carry a factor to the table's base unit;
 * non-linear ones (temperature, fuel economy) carry toBase/fromBase functions.
 * Factors use exact definitions where one exists (e.g. 1 lb = 0.45359237 kg).
 */

export interface UnitDef {
  id: string;
  name: string;
  symbol: string;
  factor?: number;
  toBase?: (v: number) => number;
  fromBase?: (v: number) => number;
  /** Extra words people type in searches ("kgs", "pounds"). */
  aliases?: string[];
}

export interface UnitTable {
  id: string;
  /** The value the converter starts with. */
  start: number;
  from: string;
  to: string;
  units: UnitDef[];
  /** Shown under the result: conversions people look up most. */
  common: [from: string, to: string][];
  note?: string;
}

const u = (id: string, name: string, symbol: string, factor: number, aliases?: string[]): UnitDef => ({ id, name, symbol, factor, aliases });

export const UNIT_TABLES = {
  weight: {
    id: "weight", start: 1, from: "kg", to: "lb",
    common: [["kg", "lb"], ["lb", "kg"], ["g", "oz"], ["oz", "g"], ["st", "kg"], ["tola", "g"]],
    units: [
      u("mg", "Milligrams", "mg", 1e-6), u("g", "Grams", "g", 1e-3, ["gram", "grams", "gm"]),
      u("kg", "Kilograms", "kg", 1, ["kgs", "kilo", "kilogram", "kilograms"]), u("t", "Tonnes (metric)", "t", 1000, ["tonne", "ton"]),
      u("q", "Quintals", "q", 100, ["quintal"]), u("oz", "Ounces", "oz", 0.028349523125, ["ounce", "ounces"]),
      u("lb", "Pounds", "lb", 0.45359237, ["lbs", "pound", "pounds"]), u("st", "Stones", "st", 6.35029318, ["stone"]),
      u("ust", "US tons (short)", "ton (US)", 907.18474), u("ukt", "UK tons (long)", "ton (UK)", 1016.0469088),
      u("ct", "Carats", "ct", 0.0002, ["carat"]), u("tola", "Tola", "tola", 0.0116638038, ["tolas"]),
    ],
  },
  temperature: {
    id: "temperature", start: 37, from: "c", to: "f",
    common: [["c", "f"], ["f", "c"], ["c", "k"], ["k", "c"]],
    units: [
      { id: "c", name: "Celsius", symbol: "°C", toBase: (v) => v, fromBase: (v) => v, aliases: ["celsius", "centigrade"] },
      { id: "f", name: "Fahrenheit", symbol: "°F", toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32, aliases: ["fahrenheit"] },
      { id: "k", name: "Kelvin", symbol: "K", toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15, aliases: ["kelvin"] },
      { id: "r", name: "Rankine", symbol: "°R", toBase: (v) => ((v - 491.67) * 5) / 9, fromBase: (v) => ((v + 273.15) * 9) / 5 },
    ],
  },
  area: {
    id: "area", start: 1, from: "acre", to: "ft2",
    common: [["ft2", "m2"], ["m2", "ft2"], ["acre", "ha"], ["ha", "acre"], ["acre", "ft2"], ["yd2", "ft2"]],
    units: [
      u("mm2", "Square millimetres", "mm²", 1e-6), u("cm2", "Square centimetres", "cm²", 1e-4),
      u("m2", "Square metres", "m²", 1, ["sq m", "sqm", "square meter"]), u("ha", "Hectares", "ha", 1e4, ["hectare"]),
      u("km2", "Square kilometres", "km²", 1e6), u("in2", "Square inches", "in²", 0.00064516),
      u("ft2", "Square feet", "ft²", 0.09290304, ["sq ft", "sqft", "square foot"]),
      u("yd2", "Square yards (gaj)", "yd²", 0.83612736, ["sq yd", "gaj"]), u("acre", "Acres", "ac", 4046.8564224, ["acres"]),
      u("mi2", "Square miles", "mi²", 2589988.110336), u("cent", "Cents", "cent", 40.468564224),
      u("guntha", "Guntha", "guntha", 101.17141056),
    ],
  },
  volume: {
    id: "volume", start: 1, from: "l", to: "gal",
    common: [["l", "gal"], ["gal", "l"], ["ml", "floz"], ["cup", "ml"], ["tbsp", "ml"], ["m3", "l"]],
    units: [
      u("ml", "Millilitres", "mL", 1e-3, ["millilitre", "milliliter", "cc"]), u("l", "Litres", "L", 1, ["litre", "liter", "ltr"]),
      u("m3", "Cubic metres", "m³", 1000), u("tsp", "Teaspoons (US)", "tsp", 0.00492892159375),
      u("tbsp", "Tablespoons (US)", "tbsp", 0.01478676478125), u("floz", "Fluid ounces (US)", "fl oz", 0.0295735295625),
      u("cup", "Cups (US)", "cup", 0.2365882365), u("pt", "Pints (US)", "pt", 0.473176473), u("qt", "Quarts (US)", "qt", 0.946352946),
      u("gal", "Gallons (US)", "gal", 3.785411784, ["gallon", "gallons"]), u("ukgal", "Gallons (UK)", "gal (UK)", 4.54609),
      u("ukpt", "Pints (UK)", "pt (UK)", 0.56826125), u("in3", "Cubic inches", "in³", 0.016387064), u("ft3", "Cubic feet", "ft³", 28.316846592),
    ],
  },
  data: {
    id: "data", start: 1, from: "gb", to: "mb",
    note: "KB, MB, GB use powers of 1000 (SI). KiB, MiB, GiB use powers of 1024, which is what most operating systems show.",
    common: [["gb", "mb"], ["mb", "kb"], ["gib", "gb"], ["mbit", "mb"], ["tb", "gb"]],
    units: [
      u("bit", "Bits", "bit", 0.125), u("b", "Bytes", "B", 1, ["byte", "bytes"]), u("kb", "Kilobytes", "KB", 1e3), u("mb", "Megabytes", "MB", 1e6),
      u("gb", "Gigabytes", "GB", 1e9), u("tb", "Terabytes", "TB", 1e12), u("pb", "Petabytes", "PB", 1e15),
      u("kib", "Kibibytes", "KiB", 1024), u("mib", "Mebibytes", "MiB", 1024 ** 2), u("gib", "Gibibytes", "GiB", 1024 ** 3),
      u("tib", "Tebibytes", "TiB", 1024 ** 4), u("kbit", "Kilobits", "kbit", 125), u("mbit", "Megabits", "Mbit", 125_000),
      u("gbit", "Gigabits", "Gbit", 125_000_000),
    ],
  },
  speed: {
    id: "speed", start: 100, from: "kmh", to: "mph",
    common: [["kmh", "mph"], ["mph", "kmh"], ["ms", "kmh"], ["kn", "kmh"]],
    units: [
      u("ms", "Metres per second", "m/s", 1), u("kmh", "Kilometres per hour", "km/h", 1 / 3.6, ["kmph", "kph"]),
      u("mph", "Miles per hour", "mph", 0.44704), u("kn", "Knots", "kn", 1852 / 3600, ["knot", "knots"]), u("fts", "Feet per second", "ft/s", 0.3048),
    ],
  },
  time: {
    id: "time", start: 1, from: "h", to: "min",
    note: "A month is taken as 1/12 of an average Gregorian year (30.44 days), a year as 365.2425 days.",
    common: [["h", "min"], ["min", "s"], ["d", "h"], ["wk", "d"], ["y", "d"]],
    units: [
      u("ns", "Nanoseconds", "ns", 1e-9), u("us", "Microseconds", "µs", 1e-6), u("ms", "Milliseconds", "ms", 1e-3),
      u("s", "Seconds", "s", 1, ["sec", "seconds"]), u("min", "Minutes", "min", 60, ["minutes", "mins"]), u("h", "Hours", "h", 3600, ["hours", "hrs"]),
      u("d", "Days", "d", 86_400, ["days"]), u("wk", "Weeks", "wk", 604_800, ["weeks"]), u("mo", "Months (average)", "mo", 2_629_746),
      u("y", "Years (average)", "yr", 31_556_952, ["years"]), u("dec", "Decades", "dec", 315_569_520), u("cen", "Centuries", "c", 3_155_695_200),
    ],
  },
  pressure: {
    id: "pressure", start: 1, from: "bar", to: "psi",
    common: [["bar", "psi"], ["psi", "bar"], ["atm", "kpa"], ["mmhg", "kpa"]],
    units: [
      u("pa", "Pascals", "Pa", 1), u("kpa", "Kilopascals", "kPa", 1e3), u("mpa", "Megapascals", "MPa", 1e6), u("bar", "Bar", "bar", 1e5),
      u("mbar", "Millibar", "mbar", 100), u("atm", "Atmospheres", "atm", 101_325), u("psi", "Pounds per square inch", "psi", 6894.757293168361),
      u("mmhg", "Millimetres of mercury", "mmHg", 133.322387415), u("inhg", "Inches of mercury", "inHg", 3386.388640341), u("torr", "Torr", "Torr", 101_325 / 760),
    ],
  },
  energy: {
    id: "energy", start: 1, from: "kwh", to: "kcal",
    common: [["kcal", "kj"], ["kj", "kcal"], ["kwh", "mj"], ["btu", "kj"]],
    units: [
      u("j", "Joules", "J", 1), u("kj", "Kilojoules", "kJ", 1e3), u("mj", "Megajoules", "MJ", 1e6), u("cal", "Calories", "cal", 4.184),
      u("kcal", "Kilocalories (food Calories)", "kcal", 4184), u("wh", "Watt-hours", "Wh", 3600), u("kwh", "Kilowatt-hours (units)", "kWh", 3.6e6),
      u("ev", "Electronvolts", "eV", 1.602176634e-19), u("btu", "British thermal units", "BTU", 1055.05585262), u("ftlb", "Foot-pounds", "ft·lbf", 1.3558179483314004),
    ],
  },
  power: {
    id: "power", start: 1, from: "hp", to: "kw",
    common: [["hp", "kw"], ["kw", "hp"], ["tr", "kw"], ["btuh", "w"]],
    units: [
      u("w", "Watts", "W", 1), u("kw", "Kilowatts", "kW", 1e3), u("mw", "Megawatts", "MW", 1e6), u("hp", "Horsepower (mechanical)", "hp", 745.69987158227022),
      u("ps", "Metric horsepower", "PS", 735.49875), u("btuh", "BTU per hour", "BTU/h", 0.29307107017), u("tr", "Tons of refrigeration (AC tons)", "TR", 3516.8528420667),
    ],
  },
  angle: {
    id: "angle", start: 180, from: "deg", to: "rad",
    common: [["deg", "rad"], ["rad", "deg"], ["deg", "grad"]],
    units: [
      u("deg", "Degrees", "°", 1), u("rad", "Radians", "rad", 180 / Math.PI), u("grad", "Gradians", "gon", 0.9),
      u("arcmin", "Minutes of arc", "′", 1 / 60), u("arcsec", "Seconds of arc", "″", 1 / 3600), u("turn", "Turns", "turn", 360),
    ],
  },
  frequency: {
    id: "frequency", start: 1, from: "ghz", to: "mhz",
    common: [["ghz", "mhz"], ["mhz", "khz"], ["rpm", "hz"]],
    units: [
      u("hz", "Hertz", "Hz", 1), u("khz", "Kilohertz", "kHz", 1e3), u("mhz", "Megahertz", "MHz", 1e6), u("ghz", "Gigahertz", "GHz", 1e9),
      u("rpm", "Revolutions per minute", "rpm", 1 / 60),
    ],
  },
  fuel: {
    id: "fuel", start: 15, from: "kml", to: "mpg",
    note: "L/100 km is the inverse of km/L, so a smaller number means better economy.",
    common: [["kml", "mpg"], ["mpg", "kml"], ["kml", "l100"], ["l100", "mpg"]],
    units: [
      { id: "kml", name: "Kilometres per litre", symbol: "km/L", toBase: (v) => v, fromBase: (v) => v, aliases: ["kmpl", "mileage"] },
      { id: "l100", name: "Litres per 100 km", symbol: "L/100 km", toBase: (v) => 100 / v, fromBase: (v) => 100 / v },
      { id: "mpg", name: "Miles per gallon (US)", symbol: "mpg", toBase: (v) => (v * 1.609344) / 3.785411784, fromBase: (v) => (v * 3.785411784) / 1.609344 },
      { id: "mpguk", name: "Miles per gallon (UK)", symbol: "mpg (UK)", toBase: (v) => (v * 1.609344) / 4.54609, fromBase: (v) => (v * 4.54609) / 1.609344 },
    ],
  },
} satisfies Record<string, UnitTable>;

export type UnitTableId = keyof typeof UNIT_TABLES;

export function findUnit(table: UnitTable, id: string): UnitDef | undefined {
  return table.units.find((x) => x.id === id);
}

export function convertUnit(table: UnitTable, value: number, from: string, to: string): number {
  const f = findUnit(table, from);
  const t = findUnit(table, to);
  if (!f || !t) throw new Error(`Unknown unit ${from} or ${to} in ${table.id}`);
  if (from === to) return value;
  const base = f.toBase ? f.toBase(value) : value * f.factor!;
  return t.fromBase ? t.fromBase(base) : base / t.factor!;
}

/** Rounds away floating-point noise (12 significant digits) without hiding real precision. */
export function tidy(n: number): string {
  if (!Number.isFinite(n)) return "";
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e15 || abs < 1e-9) return n.toPrecision(10).replace(/\.?0+e/, "e");
  return String(Number.parseFloat(n.toPrecision(12)));
}
