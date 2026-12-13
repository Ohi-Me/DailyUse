/** Everyday, home and electrical maths. Pure functions; units are stated on each one. */

/** Price per unit for each pack, and which pack is cheapest per unit. */
export function unitPrices(items: { price: number; qty: number }[]) {
  const per = items.map((i) => i.price / i.qty);
  const best = per.indexOf(Math.min(...per));
  return { per, best, savingPct: per.map((p) => ((p - per[best]) / p) * 100) };
}

export function tripCost(o: { km: number; kmPerL: number; pricePerL: number; people: number; roundTrip: boolean }) {
  const km = o.km * (o.roundTrip ? 2 : 1);
  const litres = km / o.kmPerL;
  const cost = litres * o.pricePerL;
  return { km, litres, cost, perPerson: cost / Math.max(1, o.people), perKm: cost / km };
}

export interface Slab {
  /** Units this slab covers (Infinity for "everything above"). */
  units: number;
  rate: number;
}

/**
 * Slabs as lines of "units: rate", read in order; the last line can be "*: rate" or "above: rate".
 * "100: 3.5" then "100: 5" means the first 100 units at 3.5 and the next 100 at 5.
 */
export function parseSlabs(text: string): { slabs: Slab[]; bad: string[] } {
  const slabs: Slab[] = [];
  const bad: string[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const m = /^(\*|above|rest|\d+(?:\.\d+)?)\s*[:=@-]\s*(\d+(?:\.\d+)?)$/i.exec(line);
    if (m) slabs.push({ units: /^\d/.test(m[1]) ? Number(m[1]) : Infinity, rate: Number(m[2]) });
    else bad.push(line);
  }
  return { slabs, bad };
}

/** Energy charge for units used across slabs; units beyond the last slab use its rate. */
export function slabCharge(units: number, slabs: Slab[]) {
  const rows: { from: number; to: number; units: number; rate: number; amount: number }[] = [];
  let left = units;
  let from = 0;
  for (let k = 0; k < slabs.length && left > 0; k++) {
    const s = slabs[k];
    const take = k === slabs.length - 1 ? left : Math.min(left, s.units);
    rows.push({ from: from + 1, to: from + take, units: take, rate: s.rate, amount: take * s.rate });
    left -= take;
    from += take;
  }
  return { rows, energy: rows.reduce((s, r) => s + r.amount, 0) };
}

const SQFT_PER_SQM = 10.763910416709722;
export const DOOR_SQM = 0.9 * 2.1;
export const WINDOW_SQM = 1.2 * 1.2;

/** Paint for a room's walls (and optionally ceiling). Lengths in metres; coverage in m² per litre per coat. */
export function paint(o: { length: number; width: number; height: number; doors: number; windows: number; ceiling: boolean; coats: number; coverage: number }) {
  const walls = 2 * (o.length + o.width) * o.height;
  const area = Math.max(0, walls - o.doors * DOOR_SQM - o.windows * WINDOW_SQM + (o.ceiling ? o.length * o.width : 0));
  const litres = (area * o.coats) / o.coverage;
  return { area, areaSqft: area * SQFT_PER_SQM, litres };
}

/** Tiles for a floor. Room in square metres, tile sides in centimetres. */
export function tiles(o: { areaSqm: number; tileW: number; tileH: number; wastePct: number; perBox: number }) {
  const tileSqm = (o.tileW * o.tileH) / 10_000;
  const exact = o.areaSqm / tileSqm;
  const count = Math.ceil(exact * (1 + o.wastePct / 100) - 1e-9);
  return { tileSqm, exact, count, boxes: o.perBox > 0 ? Math.ceil(count / o.perBox) : null };
}

export const AC_SIZES = [0.75, 1, 1.5, 2, 2.5, 3];

/**
 * Indian rule of thumb: about 1 ton per 150 sq ft of a 10 ft room, plus 15% for a sunny
 * room and 15% for a top floor, 0.1 ton per extra person beyond two and 0.3 ton for a kitchen.
 */
export function acTonnage(o: { areaSqft: number; heightFt: number; people: number; sunny: boolean; topFloor: boolean; kitchen: boolean }) {
  let tons = (o.areaSqft * (o.heightFt / 10)) / 150;
  if (o.sunny) tons *= 1.15;
  if (o.topFloor) tons *= 1.15;
  tons += 0.1 * Math.max(0, o.people - 2) + (o.kitchen ? 0.3 : 0);
  const pick = AC_SIZES.find((s) => s >= tons * 0.95) ?? null;
  return { tons, btu: tons * 12_000, pick };
}

/** Rooftop solar size for a monthly consumption. About 10 m² of roof per kW. */
export function solarSize(o: { monthlyKwh: number; sunHours: number; lossPct: number; panelW: number }) {
  const kw = o.monthlyKwh / 30 / o.sunHours / (1 - o.lossPct / 100);
  const panels = Math.ceil((kw * 1000) / o.panelW - 1e-9);
  const installedKw = (panels * o.panelW) / 1000;
  return { kw, panels, installedKw, roofSqm: installedKw * 10, yearlyKwh: installedKw * o.sunHours * 365 * (1 - o.lossPct / 100) };
}

/** Battery backup time: usable watt-hours ÷ load. */
export function inverterBackup(o: { ah: number; volts: number; batteries: number; loadW: number; efficiencyPct: number; dodPct: number }) {
  const wh = o.ah * o.volts * o.batteries;
  const usable = (wh * o.efficiencyPct * o.dodPct) / 10_000;
  return { wh, usable, hours: usable / o.loadW, inverterVa: o.loadW / 0.8 };
}

/** Splits rent: a shared part equally, the rest by room area. */
export function rentSplit(total: number, rooms: { name: string; area: number }[], sharedPct: number) {
  const shared = (total * sharedPct) / 100;
  const area = rooms.reduce((s, r) => s + r.area, 0);
  return rooms.map((r) => ({ ...r, amount: shared / rooms.length + ((total - shared) * r.area) / area }));
}

export function parseNamedNumbers(text: string): { rows: { name: string; area: number }[]; bad: string[] } {
  const rows: { name: string; area: number }[] = [];
  const bad: string[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const m = /^(.*?)[\s,:=-]+(\d+(?:\.\d+)?)$/.exec(line);
    if (m && Number(m[2]) > 0) rows.push({ name: m[1].trim() || `Room ${rows.length + 1}`, area: Number(m[2]) });
    else bad.push(line);
  }
  return { rows, bad };
}

/** Ohm's law and power from any two of voltage, current, resistance and power. */
export function ohm(known: Partial<Record<"v" | "i" | "r" | "p", number>>) {
  let { v, i, r, p } = known;
  if (v !== undefined && i !== undefined) { r = v / i; p = v * i; }
  else if (v !== undefined && r !== undefined) { i = v / r; p = (v * v) / r; }
  else if (v !== undefined && p !== undefined) { i = p / v; r = (v * v) / p; }
  else if (i !== undefined && r !== undefined) { v = i * r; p = i * i * r; }
  else if (i !== undefined && p !== undefined) { v = p / i; r = p / (i * i); }
  else if (r !== undefined && p !== undefined) { v = Math.sqrt(p * r); i = Math.sqrt(p / r); }
  else return null;
  return { v: v!, i: i!, r: r!, p: p! };
}

export function applianceEnergy(o: { watts: number; hours: number; days: number; qty: number; rate: number }) {
  const kwh = (o.watts * o.hours * o.days * o.qty) / 1000;
  return { kwh, cost: kwh * o.rate, perDayKwh: kwh / o.days };
}

/** Pixel density and physical size of a screen. */
export function screenPpi(wPx: number, hPx: number, diagonalIn: number) {
  const diagPx = Math.hypot(wPx, hPx);
  const ppi = diagPx / diagonalIn;
  return { ppi, dotPitchMm: 25.4 / ppi, widthIn: wPx / ppi, heightIn: hPx / ppi, megapixels: (wPx * hPx) / 1e6 };
}

/** Seconds to move `bytes` at `bitsPerSecond`, with a protocol overhead allowance. */
export function transferSeconds(bytes: number, bitsPerSecond: number, overheadPct = 0) {
  return (bytes * 8) / (bitsPerSecond * (1 - overheadPct / 100));
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return "—";
  if (seconds < 1) return `${(seconds * 1000).toFixed(0)} ms`;
  const s = Math.round(seconds);
  const parts: string[] = [];
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d) parts.push(`${d} d`);
  if (h) parts.push(`${h} h`);
  if (m) parts.push(`${m} min`);
  if (sec || !parts.length) parts.push(`${sec} s`);
  return parts.join(" ");
}
