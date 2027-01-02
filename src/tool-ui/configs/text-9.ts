/** Chemistry references on the periodic-table engine: element lookup, electron configuration and atom
 * (protons, neutrons, electrons) calculator. Merged by ./text.ts. */
import { category, electronConfig, findElement, group, NAMES, period, STATE_AT_ROOM, SYMBOLS } from "@/engines/calc/elements";
import { ATOMIC_MASS } from "@/engines/calc/science";
import type { FieldDef } from "../parts/fields";
import type { TextConfig } from "../templates/text-types";

const textF = (id: string, label: string, def = "", placeholder?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder });
const numF = (id: string, label: string, def: string, min: number, max: number): FieldDef => ({ id, label, kind: "number", default: def, min, max, step: 1 });
const select = (id: string, label: string, options: [string, string][], def?: string): FieldDef => ({
  id, label, kind: "select", default: def ?? options[0][0], options: options.map(([value, l]) => ({ value, label: l })),
});
const CATS = ["Alkali metal", "Alkaline earth metal", "Transition metal", "Post-transition metal", "Metalloid", "Reactive nonmetal", "Halogen", "Noble gas", "Lanthanide", "Actinide"];
const sup = (s: string) => s.replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);
const NOT_FOUND = "Type a symbol (Fe), a name (Iron) or an atomic number (26).";

export const TEXT_CONFIGS_9: Record<string, TextConfig> = {
  "education.periodic-table": {
    input: null,
    fields: [textF("q", "Search (symbol, name, number or word)", "", "e.g. Fe, gold, 79, gas"), select("cat", "Show", [["", "All 118 elements"], ...CATS.map((c): [string, string] => [c, `${c}s`])]), select("sort", "Sort by", [["z", "Atomic number"], ["name", "Name"], ["mass", "Atomic mass"]])],
    run: (_t, v) => {
      const q = (v.q ?? "").trim().toLowerCase();
      let zs = Array.from({ length: 118 }, (_, i) => i + 1).filter((z) => !v.cat || category(z) === v.cat);
      if (q) { const exact = findElement(q); zs = zs.filter((z) => z === exact || NAMES[z - 1].toLowerCase().includes(q) || category(z).toLowerCase().includes(q) || STATE_AT_ROOM(z).toLowerCase() === q); }
      if (v.sort === "name") zs.sort((a, b) => NAMES[a - 1].localeCompare(NAMES[b - 1]));
      if (v.sort === "mass") zs.sort((a, b) => ATOMIC_MASS[SYMBOLS[a - 1]] - ATOMIC_MASS[SYMBOLS[b - 1]]);
      const one = zs.length === 1 ? zs[0] : 0;
      return {
        stats: one ? [{ label: "Element", value: `${NAMES[one - 1]} (${SYMBOLS[one - 1]})` }, { label: "Electron configuration", value: electronConfig(one).short }, { label: "Electrons per shell", value: electronConfig(one).shells.join(", ") }] : [{ label: "Elements", value: zs.length }],
        table: { head: ["Z", "Symbol", "Name", "Atomic mass", "Group", "Period", "Type", "At 25 °C"], rows: zs.map((z) => [z, SYMBOLS[z - 1], NAMES[z - 1], ATOMIC_MASS[SYMBOLS[z - 1]], group(z) ?? "f-block", period(z), category(z), STATE_AT_ROOM(z)]) },
        note: zs.length ? "Masses are IUPAC standard atomic weights; whole numbers are the mass number of the longest-lived isotope." : "Nothing matches. Try a symbol, a name or a word like 'metal' or 'gas'.",
      };
    },
  },
  "calculators.electron-configuration": {
    input: null,
    fields: [textF("el", "Element (symbol, name or number)", "Fe")],
    outputLabel: "Electron configuration",
    run: (_t, v) => {
      const z = findElement(v.el ?? "");
      if (!z) return { note: NOT_FOUND };
      const c = electronConfig(z);
      return {
        output: `${c.full}\n\nShort form: ${c.short}`,
        stats: [{ label: "Element", value: `${NAMES[z - 1]} (${SYMBOLS[z - 1]}), Z = ${z}` }, { label: "Short form", value: c.short }, { label: "Electrons per shell", value: c.shells.join(", ") }, { label: "Outer-shell electrons", value: c.valence }, { label: "Unpaired electrons", value: c.unpaired }, { label: "Magnetism", value: c.unpaired ? "Paramagnetic" : "Diamagnetic" }],
        note: [24, 29, 41, 42, 44, 45, 46, 47, 57, 58, 64, 78, 79, 89, 90, 91, 92, 93, 96, 103].includes(z) ? "This element is an exception to the usual filling order (aufbau); the configuration shown is the measured ground state." : "Filled in the aufbau (Madelung) order: 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d …",
      };
    },
  },
  "calculators.atom-calculator": {
    input: null,
    fields: [textF("el", "Element (symbol, name or number)", "Cl"), numF("a", "Mass number (protons + neutrons; blank = most common)", "37", 1, 300), numF("q", "Charge (e.g. -1 for Cl⁻, 2 for Ca²⁺)", "-1", -10, 10)],
    outputLabel: "Notation",
    run: (_t, v) => {
      const z = findElement(v.el ?? "");
      if (!z) return { note: NOT_FOUND };
      const sym = SYMBOLS[z - 1];
      const a = Number(v.a) || Math.round(ATOMIC_MASS[sym]);
      const q = Math.round(Number(v.q) || 0);
      if (a < z) return { error: `The mass number can't be less than the number of protons (${z}).` };
      const e = z - q;
      if (e < 0) return { error: "That charge removes more electrons than the atom has." };
      const chargeText = q ? `${Math.abs(q) === 1 ? "" : Math.abs(q)}${q > 0 ? "+" : "−"}` : "";
      return {
        output: `${sup(String(a))}${sym}${chargeText ? sup(chargeText.replace("−", "-")).replace(/-/g, "⁻").replace(/\+/g, "⁺") : ""}  (${NAMES[z - 1]}-${a})`,
        stats: [{ label: "Protons", value: z }, { label: "Neutrons", value: a - z }, { label: "Electrons", value: e }, { label: "Type", value: q === 0 ? "Neutral atom" : q > 0 ? `Cation (lost ${q})` : `Anion (gained ${-q})` }, { label: "Isotope name", value: `${NAMES[z - 1]}-${a}` }],
        note: `Protons = atomic number (${z}); neutrons = mass number − protons; electrons = protons − charge. Average atomic mass of ${sym}: ${ATOMIC_MASS[sym]}.`,
      };
    },
  },
};
