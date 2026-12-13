import { defineTool } from "../define";
import type { ToolInput } from "../schema";

/** Wave 3 identifier validators (configs in src/tool-ui/configs/identifiers.ts). */
type Input = Omit<Parameters<typeof defineTool>[0], "template" | "category" | "group">;
const id = (t: Input) => defineTool({ ...t, template: "calculator", category: "calculators", group: "Codes & IDs" });

export const identifierTools: ToolInput[] = [
  id({
    id: "calculators.iban-validator", slug: "iban-validator", name: "IBAN Validator",
    summary: "Check an IBAN's length and check digits for 75+ countries, and see its parts and print format.",
    tags: ["iban", "bank account", "validator", "sepa", "international transfer"], aliases: ["iban checker", "validate iban", "iban format", "iban check digits"],
    faq: [["Does a valid IBAN mean the account exists?", "No. It means the number is well formed and has no typos; only the bank can confirm the account."]],
    related: ["calculators.luhn-validator"], icon: "Landmark", popularity: 34,
  }),
  id({
    id: "calculators.isbn-validator", slug: "isbn-validator", name: "ISBN Validator & Converter",
    summary: "Validate ISBN-10 and ISBN-13, convert between them, and calculate a missing check digit.",
    tags: ["isbn", "book", "validator", "isbn-10", "isbn-13"], aliases: ["isbn 10 to 13", "isbn checker", "isbn check digit", "convert isbn"],
    faq: [["Why do ISBN-13s start with 978?", "978 and 979 are the GS1 'Bookland' prefixes that turned book numbers into EAN-13 barcodes."]],
    related: ["calculators.barcode-check-digit"], icon: "BookOpen", popularity: 28,
  }),
  id({
    id: "calculators.vin-decoder", slug: "vin-decoder", name: "VIN Decoder & Check Digit",
    summary: "Check a vehicle identification number's check digit and read its region, maker, model year and serial.",
    tags: ["vin", "vehicle", "car", "chassis number", "decoder"], aliases: ["vin check", "chassis number decoder", "vehicle identification number", "vin year"],
    faq: [["Why are I, O and Q never used?", "They're too easy to confuse with 1 and 0."]],
    related: ["calculators.luhn-validator"], icon: "Car", popularity: 30,
  }),
  id({
    id: "calculators.luhn-validator", slug: "luhn-validator", name: "Luhn Check & Card Number Validator",
    summary: "Run the Luhn check on card numbers, IMEIs and IDs, detect the card network and get the check digit.",
    tags: ["luhn", "credit card validator", "imei", "check digit", "mod 10"], aliases: ["credit card number checker", "luhn algorithm", "imei checker", "mod 10 check"],
    faq: [["Is it safe to type my card number?", "The check runs in your browser and nothing is sent anywhere, but test numbers like 4111 1111 1111 1111 work just as well."]],
    related: ["calculators.iban-validator", "calculators.barcode-check-digit"], icon: "CreditCard", popularity: 32,
  }),
  id({
    id: "calculators.barcode-check-digit", slug: "barcode-check-digit-calculator", name: "Barcode Check Digit Calculator (EAN/UPC)",
    summary: "Validate or complete EAN-13, EAN-8, UPC-A and GTIN-14 numbers, and see which GS1 office issued them.",
    tags: ["barcode", "ean-13", "upc", "gtin", "check digit"], aliases: ["ean check digit", "upc check digit", "gtin calculator", "barcode validator"],
    faq: [["Does 890 mean made in India?", "It means the number was issued by GS1 India. The product could be made anywhere."]],
    related: ["calculators.isbn-validator"], icon: "Barcode", popularity: 28,
  }),
  id({
    id: "calculators.gstin-validator", slug: "gstin-validator", name: "GSTIN Validator",
    summary: "Check a GST number's format, state code, embedded PAN and check character.",
    tags: ["gstin", "gst number", "india", "tax", "validator"], aliases: ["gst number check", "gstin format", "verify gst number format", "gstin checksum"],
    faq: [["Does this confirm the business is registered?", "No. It checks the number's structure and check character. Use the official GST portal to confirm registration status."]],
    related: ["calculators.pan-validator", "finance.gst"], icon: "Receipt", popularity: 32,
  }),
  id({
    id: "calculators.pan-validator", slug: "pan-card-validator", name: "PAN Format Checker",
    summary: "Check an Indian PAN's format and read the holder type and name initial it encodes.",
    tags: ["pan", "pan card", "india", "income tax", "validator"], aliases: ["pan number format", "pan card check", "pan 4th character meaning"],
    faq: [["What does the 4th character mean?", "The holder type: P for an individual, C company, H HUF, F firm, T trust and so on."]],
    related: ["calculators.gstin-validator", "calculators.aadhaar-validator"], icon: "IdCard", popularity: 28,
  }),
  id({
    id: "calculators.aadhaar-validator", slug: "aadhaar-number-validator", name: "Aadhaar Number Validator (Verhoeff)",
    summary: "Check an Aadhaar number's format and Verhoeff checksum on your device, or calculate the 12th digit.",
    tags: ["aadhaar", "verhoeff", "uidai", "india", "checksum"], aliases: ["aadhaar checksum", "verhoeff algorithm", "aadhaar format check"],
    faq: [["Does it look the number up?", "No. It only checks the maths of the last digit, on your device. UIDAI's own site is the only way to verify an Aadhaar."]],
    related: ["calculators.pan-validator"], icon: "Fingerprint", popularity: 28,
  }),
];
