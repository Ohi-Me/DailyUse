/** The periodic table: names, positions, categories and ground-state electron configurations (with the known
 * exceptions to the Madelung rule). Masses come from ATOMIC_MASS in ./science. */
import { ATOMIC_MASS } from "./science";

export const SYMBOLS = Object.keys(ATOMIC_MASS);
export const NAMES = "Hydrogen Helium Lithium Beryllium Boron Carbon Nitrogen Oxygen Fluorine Neon Sodium Magnesium Aluminium Silicon Phosphorus Sulfur Chlorine Argon Potassium Calcium Scandium Titanium Vanadium Chromium Manganese Iron Cobalt Nickel Copper Zinc Gallium Germanium Arsenic Selenium Bromine Krypton Rubidium Strontium Yttrium Zirconium Niobium Molybdenum Technetium Ruthenium Rhodium Palladium Silver Cadmium Indium Tin Antimony Tellurium Iodine Xenon Caesium Barium Lanthanum Cerium Praseodymium Neodymium Promethium Samarium Europium Gadolinium Terbium Dysprosium Holmium Erbium Thulium Ytterbium Lutetium Hafnium Tantalum Tungsten Rhenium Osmium Iridium Platinum Gold Mercury Thallium Lead Bismuth Polonium Astatine Radon Francium Radium Actinium Thorium Protactinium Uranium Neptunium Plutonium Americium Curium Berkelium Californium Einsteinium Fermium Mendelevium Nobelium Lawrencium Rutherfordium Dubnium Seaborgium Bohrium Hassium Meitnerium Darmstadtium Roentgenium Copernicium Nihonium Flerovium Moscovium Livermorium Tennessine Oganesson".split(" ");
const ALIASES: Record<string, number> = { aluminum: 13, cesium: 55, sulphur: 16 };

export function period(z: number): number { return z <= 2 ? 1 : z <= 10 ? 2 : z <= 18 ? 3 : z <= 36 ? 4 : z <= 54 ? 5 : z <= 86 ? 6 : 7; }
/** IUPAC group 1–18; null for lanthanides/actinides other than La and Ac... (shown as the f-block). */
export function group(z: number): number | null {
  if (z === 1) return 1; if (z === 2) return 18;
  if ((z >= 58 && z <= 71) || (z >= 90 && z <= 103)) return null;
  const starts = [3, 11, 19, 37, 55, 87], p = period(z), s = starts[p - 2];
  let i = z - s;
  if (p <= 3) return i < 2 ? i + 1 : i + 11;
  if (p >= 6 && i > 2) i -= 14;
  return i + 1;
}
export function category(z: number): string {
  if ((z >= 57 && z <= 71)) return "Lanthanide";
  if ((z >= 89 && z <= 103)) return "Actinide";
  if ([2, 10, 18, 36, 54, 86, 118].includes(z)) return "Noble gas";
  if ([9, 17, 35, 53, 85, 117].includes(z)) return "Halogen";
  if ([3, 11, 19, 37, 55, 87].includes(z)) return "Alkali metal";
  if ([4, 12, 20, 38, 56, 88].includes(z)) return "Alkaline earth metal";
  if ([5, 14, 32, 33, 51, 52].includes(z)) return "Metalloid";
  if ([1, 6, 7, 8, 15, 16, 34].includes(z)) return "Reactive nonmetal";
  const g = group(z);
  if (g !== null && g >= 3 && g <= 12) return "Transition metal";
  return "Post-transition metal";
}
export const STATE_AT_ROOM: (z: number) => string = (z) => ([1, 2, 7, 8, 9, 10, 17, 18, 36, 54, 86].includes(z) ? "Gas" : [35, 80].includes(z) ? "Liquid" : z > 103 ? "Unknown (synthetic)" : "Solid");

export function findElement(q: string): number | null {
  const s = q.trim();
  if (!s) return null;
  if (/^\d+$/.test(s)) { const z = Number(s); return z >= 1 && z <= 118 ? z : null; }
  const bySym = SYMBOLS.findIndex((x) => x.toLowerCase() === s.toLowerCase());
  if (bySym >= 0 && (s.length <= 2 || bySym < 0)) return bySym + 1;
  const byName = NAMES.findIndex((n) => n.toLowerCase() === s.toLowerCase());
  if (byName >= 0) return byName + 1;
  return ALIASES[s.toLowerCase()] ?? null;
}

const ORDER = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p", "6s", "4f", "5d", "6p", "7s", "5f", "6d", "7p"];
const CAP: Record<string, number> = { s: 2, p: 6, d: 10, f: 14 };
/** Known ground-state exceptions: electrons moved [from, to, count]. */
const EXCEPTIONS: Record<number, [string, string, number][]> = {
  24: [["4s", "3d", 1]], 29: [["4s", "3d", 1]], 41: [["5s", "4d", 1]], 42: [["5s", "4d", 1]], 44: [["5s", "4d", 1]], 45: [["5s", "4d", 1]], 46: [["5s", "4d", 2]], 47: [["5s", "4d", 1]],
  57: [["4f", "5d", 1]], 58: [["4f", "5d", 1]], 64: [["4f", "5d", 1]], 78: [["6s", "5d", 1]], 79: [["6s", "5d", 1]],
  89: [["5f", "6d", 1]], 90: [["5f", "6d", 2]], 91: [["5f", "6d", 1]], 92: [["5f", "6d", 1]], 93: [["5f", "6d", 1]], 96: [["5f", "6d", 1]], 103: [["6d", "7p", 1]],
};
export function electronConfig(z: number): { full: string; short: string; shells: number[]; unpaired: number; valence: number } {
  const occ = new Map<string, number>();
  let left = z;
  for (const o of ORDER) { if (!left) break; const n = Math.min(CAP[o[1]], left); occ.set(o, n); left -= n; }
  for (const [from, to, n] of EXCEPTIONS[z] ?? []) { occ.set(from, (occ.get(from) ?? 0) - n); occ.set(to, (occ.get(to) ?? 0) + n); }
  const sorted = [...occ.entries()].filter(([, n]) => n > 0).sort((a, b) => Number(a[0][0]) - Number(b[0][0]) || "spdf".indexOf(a[0][1]) - "spdf".indexOf(b[0][1]));
  const sup = (n: number) => String(n).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);
  const text = (list: [string, number][]) => list.map(([o, n]) => `${o}${sup(n)}`).join(" ");
  const nobles = [2, 10, 18, 36, 54, 86].filter((x) => x < z);
  const core = nobles[nobles.length - 1];
  let short = text(sorted);
  if (core) {
    const coreSet = new Set(electronConfigOrbitals(core));
    short = `[${SYMBOLS[core - 1]}] ${text(sorted.filter(([o, n]) => !(coreSet.has(o) && n === CAP[o[1]] && Number(o[0]) <= period(core))))}`;
  }
  const shells: number[] = [];
  for (const [o, n] of sorted) shells[Number(o[0]) - 1] = (shells[Number(o[0]) - 1] ?? 0) + n;
  // Hund's rule: unpaired electrons in each subshell.
  const unpaired = sorted.reduce((s, [o, n]) => { const orb = CAP[o[1]] / 2; return s + (n <= orb ? n : 2 * orb - n); }, 0);
  const outer = Math.max(...sorted.map(([o]) => Number(o[0])));
  const valence = sorted.filter(([o]) => Number(o[0]) === outer).reduce((s, [, n]) => s + n, 0);
  return { full: text(sorted), short, shells: Array.from(shells, (x) => x ?? 0), unpaired, valence };
}
function electronConfigOrbitals(z: number): string[] { const out: string[] = []; let left = z; for (const o of ORDER) { if (!left) break; out.push(o); left -= Math.min(CAP[o[1]], left); } return out; }
