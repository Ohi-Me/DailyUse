/**
 * Check-digit and format validation for common identifiers: IBAN (ISO 13616), ISBN, VIN (ISO 3779 / 49 CFR 565),
 * Luhn (ISO/IEC 7812) with card networks, GS1 barcodes (EAN/UPC/GTIN), Indian GSTIN, PAN and Aadhaar (Verhoeff).
 * Validation only: nothing here looks anything up online, and a valid check digit doesn't prove a number was issued.
 */

const clean = (s: string) => s.replace(/[\s-]/g, "").toUpperCase();

// ---------------------------------------------------------------- IBAN

/** IBAN lengths by country (SWIFT IBAN registry). */
export const IBAN_LENGTH: Record<string, [string, number]> = {
  AD: ["Andorra", 24], AE: ["United Arab Emirates", 23], AL: ["Albania", 28], AT: ["Austria", 20], AZ: ["Azerbaijan", 28], BA: ["Bosnia and Herzegovina", 20],
  BE: ["Belgium", 16], BG: ["Bulgaria", 22], BH: ["Bahrain", 22], BR: ["Brazil", 29], CH: ["Switzerland", 21], CR: ["Costa Rica", 22], CY: ["Cyprus", 28],
  CZ: ["Czechia", 24], DE: ["Germany", 22], DK: ["Denmark", 18], DO: ["Dominican Republic", 28], EE: ["Estonia", 20], EG: ["Egypt", 29], ES: ["Spain", 24],
  FI: ["Finland", 18], FO: ["Faroe Islands", 18], FR: ["France", 27], GB: ["United Kingdom", 22], GE: ["Georgia", 22], GI: ["Gibraltar", 23], GL: ["Greenland", 18],
  GR: ["Greece", 27], GT: ["Guatemala", 28], HR: ["Croatia", 21], HU: ["Hungary", 28], IE: ["Ireland", 22], IL: ["Israel", 23], IQ: ["Iraq", 23], IS: ["Iceland", 26],
  IT: ["Italy", 27], JO: ["Jordan", 30], KW: ["Kuwait", 30], KZ: ["Kazakhstan", 20], LB: ["Lebanon", 28], LC: ["Saint Lucia", 32], LI: ["Liechtenstein", 21],
  LT: ["Lithuania", 20], LU: ["Luxembourg", 20], LV: ["Latvia", 21], MC: ["Monaco", 27], MD: ["Moldova", 24], ME: ["Montenegro", 22], MK: ["North Macedonia", 19],
  MR: ["Mauritania", 27], MT: ["Malta", 31], MU: ["Mauritius", 30], NL: ["Netherlands", 18], NO: ["Norway", 15], PK: ["Pakistan", 24], PL: ["Poland", 28],
  PS: ["Palestine", 29], PT: ["Portugal", 25], QA: ["Qatar", 29], RO: ["Romania", 24], RS: ["Serbia", 22], SA: ["Saudi Arabia", 24], SC: ["Seychelles", 31],
  SE: ["Sweden", 24], SI: ["Slovenia", 19], SK: ["Slovakia", 24], SM: ["San Marino", 27], TL: ["Timor-Leste", 23], TN: ["Tunisia", 24], TR: ["Türkiye", 26],
  UA: ["Ukraine", 29], VA: ["Vatican City", 22], VG: ["British Virgin Islands", 24], XK: ["Kosovo", 20],
};
function mod97(digits: string) {
  let r = 0;
  for (let i = 0; i < digits.length; i += 7) r = Number(String(r) + digits.slice(i, i + 7)) % 97;
  return r;
}
const lettersToDigits = (s: string) => [...s].map((c) => (/[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c)).join("");
export function validateIban(input: string) {
  const s = clean(input);
  const country = s.slice(0, 2);
  const info = IBAN_LENGTH[country];
  const problems: string[] = [];
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(s)) problems.push("An IBAN is 2 letters, 2 check digits, then letters and digits");
  if (!info) problems.push(`${country || "That"} isn't a country that uses IBAN`);
  else if (s.length !== info[1]) problems.push(`${info[0]} IBANs have ${info[1]} characters; this has ${s.length}`);
  const checksumOk = /^[A-Z0-9]+$/.test(s) && s.length > 4 && mod97(lettersToDigits(s.slice(4) + s.slice(0, 4))) === 1;
  if (problems.length === 0 && !checksumOk) problems.push("The check digits don't match (likely a typo)");
  const expectedCheck = /^[A-Z0-9]+$/.test(s) && s.length > 4 ? String(98 - mod97(lettersToDigits(s.slice(4) + country + "00"))).padStart(2, "0") : "";
  return { valid: problems.length === 0, problems, country: info?.[0], bban: s.slice(4), printed: s.replace(/(.{4})/g, "$1 ").trim(), expectedCheck };
}

// ---------------------------------------------------------------- ISBN

export function isbn10Check(nine: string) {
  const sum = [...nine].reduce((a, d, i) => a + Number(d) * (10 - i), 0);
  const c = (11 - (sum % 11)) % 11;
  return c === 10 ? "X" : String(c);
}
export function gtinCheck(body: string) {
  // GS1: weights 3,1,3… from the rightmost body digit
  const sum = [...body].reverse().reduce((a, d, i) => a + Number(d) * (i % 2 === 0 ? 3 : 1), 0);
  return String((10 - (sum % 10)) % 10);
}
export function analyseIsbn(input: string) {
  const s = clean(input);
  if (/^\d{9}[\dX]$/.test(s)) {
    const valid = isbn10Check(s.slice(0, 9)) === s[9];
    const isbn13 = "978" + s.slice(0, 9);
    return { kind: "ISBN-10" as const, valid, expected: isbn10Check(s.slice(0, 9)), isbn10: s, isbn13: isbn13 + gtinCheck(isbn13) };
  }
  if (/^\d{13}$/.test(s)) {
    const valid = gtinCheck(s.slice(0, 12)) === s[12] && (s.startsWith("978") || s.startsWith("979"));
    const isbn10 = s.startsWith("978") ? s.slice(3, 12) + isbn10Check(s.slice(3, 12)) : undefined;
    return { kind: "ISBN-13" as const, valid, expected: gtinCheck(s.slice(0, 12)), isbn10, isbn13: s, notBook: !(s.startsWith("978") || s.startsWith("979")) };
  }
  if (/^\d{9}$/.test(s)) return { kind: "partial-10" as const, valid: false, expected: isbn10Check(s), isbn10: s + isbn10Check(s), isbn13: "978" + s + gtinCheck("978" + s) };
  if (/^\d{12}$/.test(s)) return { kind: "partial-13" as const, valid: false, expected: gtinCheck(s), isbn13: s + gtinCheck(s), isbn10: s.startsWith("978") ? s.slice(3) + isbn10Check(s.slice(3)) : undefined };
  return null;
}

// ---------------------------------------------------------------- VIN

const VIN_VALUE: Record<string, number> = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9 };
const VIN_WEIGHT = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
const YEAR_CODES = "ABCDEFGHJKLMNPRSTVWXY123456789";
export const WMI: Record<string, string> = {
  "1FA": "Ford (USA)", "1FT": "Ford trucks (USA)", "1G1": "Chevrolet (USA)", "1GC": "Chevrolet trucks (USA)", "1HG": "Honda (USA)", "1J4": "Jeep (USA)", "1N4": "Nissan (USA)",
  "1VW": "Volkswagen (USA)", "2HG": "Honda (Canada)", "2T1": "Toyota (Canada)", "3FA": "Ford (Mexico)", "3VW": "Volkswagen (Mexico)", "4T1": "Toyota (USA)", "5YJ": "Tesla (USA)",
  "5UX": "BMW SUV (USA)", "JHM": "Honda (Japan)", "JM1": "Mazda (Japan)", "JN1": "Nissan (Japan)", "JT2": "Toyota (Japan)", "JTD": "Toyota (Japan)", "JS1": "Suzuki motorcycles (Japan)",
  "KMH": "Hyundai (Korea)", "KNA": "Kia (Korea)", "MA1": "Mahindra (India)", "MA3": "Maruti Suzuki (India)", "MAT": "Tata Motors (India)", "MAL": "Hyundai (India)",
  "SAJ": "Jaguar (UK)", "SAL": "Land Rover (UK)", "SCC": "Lotus (UK)", "TMB": "Škoda (Czechia)", "VF1": "Renault (France)", "VF3": "Peugeot (France)", "VSS": "SEAT (Spain)",
  "WAU": "Audi (Germany)", "WBA": "BMW (Germany)", "WDB": "Mercedes-Benz (Germany)", "WDD": "Mercedes-Benz (Germany)", "WMW": "MINI (Germany)", "WP0": "Porsche (Germany)",
  "WVW": "Volkswagen (Germany)", "WV2": "Volkswagen vans (Germany)", "YV1": "Volvo (Sweden)", "ZAR": "Alfa Romeo (Italy)", "ZFA": "Fiat (Italy)", "ZFF": "Ferrari (Italy)",
};
function vinRegion(c: string) {
  if (/[A-H]/.test(c)) return "Africa";
  if (/[J-R]/.test(c)) return ({ J: "Asia: Japan", K: "Asia: South Korea", L: "Asia: China", M: "Asia: India, Indonesia, Thailand", R: "Asia: Taiwan, UAE and others" } as Record<string, string>)[c] ?? "Asia";
  if (/[S-Z]/.test(c)) return ({ S: "Europe: UK, Germany, Poland", T: "Europe: Switzerland, Czechia, Hungary", V: "Europe: France, Spain, Austria", W: "Europe: Germany", X: "Europe: Russia and others", Y: "Europe: Sweden, Finland, Belgium", Z: "Europe: Italy" } as Record<string, string>)[c] ?? "Europe";
  if (/[1-5]/.test(c)) return ({ "1": "North America: USA", "2": "North America: Canada", "3": "North America: Mexico", "4": "North America: USA", "5": "North America: USA" } as Record<string, string>)[c];
  if (/[67]/.test(c)) return "Oceania";
  return "South America";
}
export function decodeVin(input: string) {
  const s = clean(input);
  if (s.length !== 17) return { error: `A VIN has 17 characters; this has ${s.length}` };
  if (/[IOQ]/.test(s)) return { error: "VINs never use the letters I, O or Q (they look like 1 and 0)" };
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(s)) return { error: "Use only letters and digits" };
  const sum = [...s].reduce((a, c, i) => a + (/\d/.test(c) ? Number(c) : VIN_VALUE[c]) * VIN_WEIGHT[i], 0);
  const r = sum % 11;
  const expected = r === 10 ? "X" : String(r);
  const yc = YEAR_CODES.indexOf(s[9]);
  const base = yc < 0 ? NaN : 1980 + yc;
  // 2010+ cycle uses a letter in position 7 for North American passenger vehicles
  const years = Number.isFinite(base) ? [base, base + 30] : [];
  const likely = Number.isFinite(base) ? (/[A-Z]/.test(s[6]) ? base + 30 : base) : NaN;
  return { vin: s, checkOk: s[8] === expected, expected, wmi: s.slice(0, 3), maker: WMI[s.slice(0, 3)], region: vinRegion(s[0]), vds: s.slice(3, 8), vis: s.slice(9), plant: s[10], serial: s.slice(11), years, likely };
}

// ---------------------------------------------------------------- Luhn and cards

export function luhnValid(digits: string) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}
export const luhnCheckDigit = (body: string) => String([..."0123456789"].findIndex((d) => luhnValid(body + d)));
export function cardNetwork(n: string): string | null {
  const p = (len: number) => Number(n.slice(0, len));
  if (/^4/.test(n)) return "Visa";
  if ((p(2) >= 51 && p(2) <= 55) || (p(4) >= 2221 && p(4) <= 2720)) return "Mastercard";
  if (/^3[47]/.test(n)) return "American Express";
  if (/^(6011|64[4-9])/.test(n)) return "Discover";
  if (/^65/.test(n)) return "Discover or RuPay";
  if (/^(60|81|82|508)/.test(n)) return "RuPay";
  if (p(4) >= 3528 && p(4) <= 3589) return "JCB";
  if (/^(36|38|30[0-5])/.test(n)) return "Diners Club";
  if (/^62/.test(n)) return "UnionPay";
  if (/^(50|5[6-9]|6[0-9])/.test(n)) return "Maestro";
  return null;
}

// ---------------------------------------------------------------- GS1 barcodes

const GS1_PREFIX: [number, number, string][] = [
  [0, 139, "USA and Canada"], [200, 299, "In-store / restricted use"], [300, 379, "France"], [380, 380, "Bulgaria"], [400, 440, "Germany"],
  [450, 459, "Japan"], [460, 469, "Russia"], [471, 471, "Taiwan"], [489, 489, "Hong Kong"], [490, 499, "Japan"], [500, 509, "United Kingdom"], [520, 521, "Greece"],
  [540, 549, "Belgium and Luxembourg"], [560, 560, "Portugal"], [590, 590, "Poland"], [600, 601, "South Africa"], [690, 699, "China"], [700, 709, "Norway"],
  [729, 729, "Israel"], [730, 739, "Sweden"], [750, 750, "Mexico"], [760, 769, "Switzerland"], [789, 790, "Brazil"], [800, 839, "Italy"], [840, 849, "Spain"],
  [868, 869, "Türkiye"], [870, 879, "Netherlands"], [880, 880, "South Korea"], [885, 885, "Thailand"], [888, 888, "Singapore"], [890, 890, "India"],
  [893, 893, "Vietnam"], [899, 899, "Indonesia"], [900, 919, "Austria"], [930, 939, "Australia"], [940, 949, "New Zealand"], [955, 955, "Malaysia"],
  [977, 977, "Serial publications (ISSN)"], [978, 979, "Books (ISBN)"],
];
/** GS1 member organisation for a 13-digit code (the prefix shows who issued the number, not where it was made). */
export function gs1Prefix(code13: string) {
  const three = Number(code13.slice(0, 3));
  return GS1_PREFIX.find(([a, b]) => three >= a && three <= b)?.[2];
}
export const GTIN_KINDS: Record<number, string> = { 8: "EAN-8", 12: "UPC-A", 13: "EAN-13", 14: "GTIN-14 (ITF-14)" };

// ---------------------------------------------------------------- India: GSTIN, PAN, Aadhaar

export const GST_STATE: Record<string, string> = {
  "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana", "07": "Delhi", "08": "Rajasthan",
  "09": "Uttar Pradesh", "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur", "15": "Mizoram", "16": "Tripura", "17": "Meghalaya",
  "18": "Assam", "19": "West Bengal", "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh", "24": "Gujarat", "25": "Daman and Diu (merged)",
  "26": "Dadra and Nagar Haveli and Daman and Diu", "27": "Maharashtra", "28": "Andhra Pradesh (before 2014)", "29": "Karnataka", "30": "Goa", "31": "Lakshadweep",
  "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry", "35": "Andaman and Nicobar Islands", "36": "Telangana", "37": "Andhra Pradesh", "38": "Ladakh",
  "97": "Other territory", "99": "Centre jurisdiction",
};
export const PAN_HOLDER: Record<string, string> = {
  P: "Individual (person)", C: "Company", H: "Hindu Undivided Family (HUF)", F: "Firm / LLP", A: "Association of Persons (AOP)", T: "Trust",
  B: "Body of Individuals (BOI)", L: "Local authority", J: "Artificial juridical person", G: "Government", E: "Limited Liability Partnership", K: "Krish (non-individual)",
};
const B36 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export function gstinCheckChar(first14: string) {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const prod = B36.indexOf(first14[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(prod / 36) + (prod % 36);
  }
  return B36[(36 - (sum % 36)) % 36];
}
export const PAN_RE = /^[A-Z]{3}[ABCFGHJLPTEK][A-Z]\d{4}[A-Z]$/;
export function validateGstin(input: string) {
  const s = clean(input);
  const problems: string[] = [];
  if (s.length !== 15) problems.push(`A GSTIN has 15 characters; this has ${s.length}`);
  else {
    if (!GST_STATE[s.slice(0, 2)]) problems.push(`${s.slice(0, 2)} isn't a GST state code`);
    if (!PAN_RE.test(s.slice(2, 12))) problems.push("Characters 3–12 should be a PAN (5 letters, 4 digits, 1 letter)");
    if (!/[1-9A-Z]/.test(s[12])) problems.push("Character 13 (entity number) should be 1–9 or A–Z");
    if (s[13] !== "Z") problems.push("Character 14 is normally Z");
    if (problems.length === 0 && gstinCheckChar(s.slice(0, 14)) !== s[14]) problems.push(`The check character should be ${gstinCheckChar(s.slice(0, 14))}`);
  }
  return { valid: problems.length === 0, problems, state: GST_STATE[s.slice(0, 2)], pan: s.slice(2, 12), holder: PAN_HOLDER[s[5]], entity: s[12] };
}

const VD = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6], [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1], [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4], [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]];
const VP = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4], [5, 8, 0, 3, 7, 9, 6, 1, 4, 2], [8, 9, 1, 6, 0, 4, 3, 5, 2, 7], [9, 4, 5, 3, 1, 2, 6, 8, 7, 0], [4, 2, 8, 6, 5, 7, 3, 9, 0, 1], [2, 7, 9, 3, 8, 0, 6, 4, 1, 5], [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]];
const VINV = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];
export function verhoeffValid(num: string) {
  let c = 0;
  [...num].reverse().forEach((d, i) => { c = VD[c][VP[i % 8][Number(d)]]; });
  return c === 0;
}
export function verhoeffDigit(num: string) {
  let c = 0;
  [...num].reverse().forEach((d, i) => { c = VD[c][VP[(i + 1) % 8][Number(d)]]; });
  return String(VINV[c]);
}
