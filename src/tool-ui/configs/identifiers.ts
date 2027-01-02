/**
 * Wave 3 identifier validators: IBAN, ISBN, VIN, Luhn/card numbers, GS1 barcodes, GSTIN, PAN and Aadhaar.
 * Everything is checked on the device. Merged into CALC_CONFIGS by ./calculators.ts.
 * Engine: src/engines/calc/identifiers.ts.
 */
import {
  analyseIsbn, cardNetwork, decodeVin, gs1Prefix, GTIN_KINDS, gtinCheck, luhnCheckDigit, luhnValid, PAN_HOLDER, PAN_RE, validateGstin, validateIban,
  verhoeffDigit, verhoeffValid,
} from "@/engines/calc/identifiers";
import type { FieldDef } from "../parts/fields";
import type { CalcConfig, CalcStat } from "../templates/calc-types";

const text = (id: string, label: string, def: string, placeholder?: string, hint?: string): FieldDef => ({ id, label, kind: "text", default: def, placeholder, mono: true, hint });
const t = (label: string, value: string, big = false, copy = false): CalcStat => ({ label, value, big, copy });
const verdict = (valid: boolean, yes = "Valid", no = "Not valid"): CalcStat => ({ label: "Result", value: valid ? yes : no, tone: valid ? "good" : "bad", big: true });
const digitsOnly = (s: string | undefined) => (s ?? "").replace(/[\s-]/g, "");
const PRIVATE = "Checked on your device; nothing is sent or stored.";
const notProof = `A correct check digit catches typos but doesn't prove the number was issued or is active. ${PRIVATE}`;

export const CALC_CONFIGS_IDENTIFIERS: Record<string, CalcConfig> = {
  "calculators.iban-validator": {
    fields: [text("x", "IBAN", "GB82 WEST 1234 5698 7654 32", "e.g. DE89 3704 0044 0532 0130 00")],
    compute: (v) => {
      if (!(v.x ?? "").trim()) return null;
      const r = validateIban(v.x ?? "");
      return {
        stats: [verdict(r.valid), ...r.problems.map((p) => ({ label: "Problem", value: p, tone: "bad" }) as CalcStat), ...(r.country ? [t("Country", r.country)] : []), t("Printed format", r.printed, false, true), t("Electronic format", r.printed.replace(/\s/g, ""), false, true), t("BBAN (domestic account part)", r.bban), ...(r.expectedCheck ? [t("Correct check digits for this account", r.expectedCheck)] : [])],
        note: `ISO 13616: move the first four characters to the end, turn letters into numbers (A = 10 … Z = 35), and the result mod 97 must be 1. ${notProof}`,
      };
    },
  },
  "calculators.isbn-validator": {
    fields: [text("x", "ISBN", "978-0-306-40615-7", "10 or 13 digits; enter 9 or 12 to get the check digit")],
    compute: (v) => {
      if (!(v.x ?? "").trim()) return null;
      const r = analyseIsbn(v.x ?? "");
      if (!r) return { error: "Enter 10 or 13 digits (an ISBN-10 may end in X), or 9 or 12 digits to calculate the check digit" };
      const partial = r.kind.startsWith("partial");
      return {
        stats: [partial ? t("Check digit", r.expected, true) : verdict(r.valid), ...(!partial && !r.valid ? [t("Expected check digit", r.expected)] : []), ...("notBook" in r && r.notBook ? [{ label: "Note", value: "13-digit book numbers start with 978 or 979", tone: "warn" } as CalcStat] : []), t("ISBN-13", r.isbn13, false, true), t("ISBN-10", r.isbn10 ?? "None (979 prefix has no ISBN-10)", false, Boolean(r.isbn10))],
        note: `ISBN-10: weights 10 to 1, total divisible by 11 (X = 10). ISBN-13: the EAN-13 barcode rule, weights 1 and 3, total divisible by 10. ${PRIVATE}`,
      };
    },
  },
  "calculators.vin-decoder": {
    fields: [text("x", "VIN", "1M8GDM9AXKP042788", "17 characters")],
    compute: (v) => {
      if (!(v.x ?? "").trim()) return null;
      const r = decodeVin(v.x ?? "");
      if ("error" in r) return { error: r.error ?? "Invalid VIN" };
      return {
        stats: [{ label: "Check digit (position 9)", value: r.checkOk ? `${r.expected}: correct` : `Should be ${r.expected}`, tone: r.checkOk ? "good" : "warn", big: true }, t("Region", r.region ?? "Unknown", true), t("Manufacturer code (WMI)", r.maker ? `${r.wmi}: ${r.maker}` : r.wmi), t("Model year (position 10)", r.years.length ? `${r.likely} (or ${r.years.find((y) => y !== r.likely)})` : "Unknown code"), t("Vehicle descriptor (4–8)", r.vds), t("Plant code (position 11)", r.plant), t("Serial number", r.serial)],
        note: `The check digit is required on North American vehicles; many European and Asian VINs don't use one, so 'should be' isn't always an error there. Model-year codes repeat every 30 years. ${PRIVATE}`,
      };
    },
  },
  "calculators.luhn-validator": {
    fields: [text("x", "Number", "4111 1111 1111 1111", "card number, IMEI or any Luhn number", "Test numbers are fine. The number never leaves your device.")],
    compute: (v) => {
      const d = digitsOnly(v.x);
      if (!d) return null;
      if (!/^\d+$/.test(d)) return { error: "Use digits only (spaces and dashes are ignored)" };
      if (d.length < 2) return { error: "Enter at least 2 digits" };
      const valid = luhnValid(d);
      const net = cardNetwork(d);
      return {
        stats: [verdict(valid, "Passes the Luhn check", "Fails the Luhn check"), ...(d.length >= 12 && d.length <= 19 && net ? [t("Card network (by prefix)", net)] : []), ...(d.length === 15 && !net ? [t("If this is an IMEI, its TAC (model code)", d.slice(0, 8))] : []), t("Digits", String(d.length)), t("Check digit to append to this number", luhnCheckDigit(d)), ...(!valid ? [t("Correct last digit would be", luhnCheckDigit(d.slice(0, -1)))] : [])],
        note: `Luhn (ISO/IEC 7812): double every second digit from the right, subtract 9 from results over 9, and the total must end in 0. Used by payment cards, IMEIs and many ID numbers. ${notProof}`,
      };
    },
  },
  "calculators.barcode-check-digit": {
    fields: [{ id: "mode", label: "Mode", kind: "segmented", default: "check", options: [{ value: "check", label: "Validate a full code" }, { value: "calc", label: "Calculate the check digit" }] }, text("x", "Barcode number", "4006381333931", "EAN-13, EAN-8, UPC-A or GTIN-14")],
    compute: (v) => {
      const d = digitsOnly(v.x);
      if (!d) return null;
      if (!/^\d+$/.test(d)) return { error: "Use digits only" };
      const calc = v.mode === "calc";
      const full = GTIN_KINDS[d.length];
      if (!calc && !full) return { error: "A full barcode has 8, 12, 13 or 14 digits. To work out a check digit, switch to Calculate." };
      if (calc && !GTIN_KINDS[d.length + 1]) return { error: "Enter 7, 11, 12 or 13 digits (the code without its last digit)" };
      if (!calc) {
        const ok = gtinCheck(d.slice(0, -1)) === d.slice(-1);
        const as13 = d.length === 12 ? `0${d}` : d.length === 14 ? d.slice(1) : d;
        return { stats: [verdict(ok), t("Type", full), ...(!ok ? [t("Expected check digit", gtinCheck(d.slice(0, -1)))] : []), ...(d.length !== 8 ? [t("GS1 prefix issued by", gs1Prefix(as13) ?? "Unknown prefix")] : [])], note: `GS1 rule: from the right, multiply digits alternately by 3 and 1; the check digit brings the total to a multiple of 10. The prefix shows which GS1 office issued the number, not the country of manufacture. ${PRIVATE}` };
      }
      const check = gtinCheck(d);
      const fullCode = d + check;
      return { stats: [t("Check digit", check, true), t(`Full ${GTIN_KINDS[fullCode.length]}`, fullCode, true, true), ...(fullCode.length !== 8 ? [t("GS1 prefix issued by", gs1Prefix(fullCode.length === 12 ? `0${fullCode}` : fullCode.length === 14 ? fullCode.slice(1) : fullCode) ?? "Unknown prefix")] : [])], note: `${PRIVATE} Real product barcodes must be licensed from GS1.` };
    },
  },
  "calculators.gstin-validator": {
    fields: [text("x", "GSTIN", "27AAPFU0939F1ZV", "15 characters")],
    compute: (v) => {
      if (!(v.x ?? "").trim()) return null;
      const r = validateGstin(v.x ?? "");
      return {
        stats: [verdict(r.valid, "Valid format and check character"), ...r.problems.map((p) => ({ label: "Problem", value: p, tone: "bad" }) as CalcStat), ...(r.state ? [t("State", r.state)] : []), t("PAN inside", r.pan), ...(r.holder ? [t("PAN holder type", r.holder)] : []), t("Registration number under this PAN", r.entity ?? "")],
        note: `GSTIN layout: state code (2) + PAN (10) + entity number (1) + Z + check character (mod-36). To confirm a business is registered and active, search it on the official GST portal. ${PRIVATE}`,
      };
    },
  },
  "calculators.pan-validator": {
    fields: [text("x", "PAN", "ABCPE1234F", "10 characters")],
    compute: (v) => {
      const s = (v.x ?? "").replace(/\s/g, "").toUpperCase();
      if (!s) return null;
      const ok = PAN_RE.test(s);
      return {
        stats: [verdict(ok, "Valid format", "Not a valid PAN format"), ...(s.length === 10 ? [t("Holder type (4th character)", PAN_HOLDER[s[3]] ?? `Unknown code ${s[3]}`), t("5th character", ok ? (s[3] === "P" ? `${s[4]}: first letter of the surname` : `${s[4]}: first letter of the entity's name`) : s[4]), t("Sequence number", s.slice(5, 9))] : [t("Length", `${s.length} of 10 characters`)])],
        note: `PAN format: 5 letters, 4 digits, 1 letter; the last letter is a check character the Income Tax Department doesn't publish, so only the format can be checked here. ${PRIVATE}`,
      };
    },
  },
  "calculators.aadhaar-validator": {
    fields: [text("x", "Aadhaar number", "2345 6789 0124", "12 digits", "Use a sample or your own number; it never leaves this page.")],
    compute: (v) => {
      const d = digitsOnly(v.x);
      if (!d) return null;
      if (!/^\d+$/.test(d)) return { error: "Use digits only" };
      if (d.length === 11) return { stats: [t("Verhoeff check digit", verhoeffDigit(d), true), t("Full number", `${d}${verhoeffDigit(d)}`.replace(/(\d{4})(?=\d)/g, "$1 "))], note: PRIVATE };
      if (d.length !== 12) return { error: `An Aadhaar number has 12 digits; this has ${d.length}` };
      const startOk = /^[2-9]/.test(d);
      const sumOk = verhoeffValid(d);
      return {
        stats: [verdict(startOk && sumOk, "Valid format and checksum"), ...(!startOk ? [{ label: "Problem", value: "Aadhaar numbers don't start with 0 or 1", tone: "bad" } as CalcStat] : []), ...(!sumOk ? [{ label: "Problem", value: `Checksum fails; the last digit would be ${verhoeffDigit(d.slice(0, 11))}`, tone: "bad" } as CalcStat] : []), t("Masked", `XXXX XXXX ${d.slice(8)}`)],
        note: `The 12th digit is a Verhoeff checksum, which catches every single-digit typo and every swap of neighbouring digits. Only UIDAI can confirm a number exists (on its official verify page). ${PRIVATE}`,
      };
    },
  },
};
