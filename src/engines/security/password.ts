export interface PasswordOptions {
  length: number;
  lower: boolean;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
  /** Leave out characters that look alike: 0 O o 1 l I | */
  avoidAmbiguous: boolean;
}

const SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/~",
} as const;

const AMBIGUOUS = new Set("0Oo1lI|");

/** Fills a Uint32Array with cryptographically secure random values. Injectable for tests. */
export type RandomSource = (buffer: Uint32Array) => Uint32Array;
const cryptoSource: RandomSource = (buf) => crypto.getRandomValues(buf);

function activeSets(o: PasswordOptions): string[] {
  return (Object.keys(SETS) as (keyof typeof SETS)[])
    .filter((k) => o[k])
    .map((k) => (o.avoidAmbiguous ? [...SETS[k]].filter((c) => !AMBIGUOUS.has(c)).join("") : SETS[k]));
}

/** Unbiased random index in [0, n) using rejection sampling. */
function randomIndex(n: number, random: RandomSource): number {
  const limit = Math.floor(0x1_0000_0000 / n) * n;
  const buf = new Uint32Array(1);
  for (;;) {
    const v = random(buf)[0];
    if (v < limit) return v % n;
  }
}

export function generatePassword(o: PasswordOptions, random: RandomSource = cryptoSource): string {
  const sets = activeSets(o);
  if (!sets.length) throw new RangeError("Choose at least one character type");
  if (o.length < sets.length || o.length > 256) throw new RangeError(`Length must be between ${sets.length} and 256`);
  const pool = sets.join("");
  // Regenerate until every chosen type appears; this keeps the result uniform over valid passwords.
  for (;;) {
    let out = "";
    for (let i = 0; i < o.length; i++) out += pool[randomIndex(pool.length, random)];
    if (sets.every((s) => [...out].some((c) => s.includes(c)))) return out;
  }
}

/** Approximate entropy in bits: length × log2(pool size). */
export function passwordEntropyBits(o: PasswordOptions): number {
  const pool = activeSets(o).join("").length;
  return pool ? o.length * Math.log2(pool) : 0;
}

export function strengthLabel(bits: number): "Very weak" | "Weak" | "Fair" | "Strong" | "Very strong" {
  if (bits < 36) return "Very weak";
  if (bits < 60) return "Weak";
  if (bits < 80) return "Fair";
  if (bits < 120) return "Strong";
  return "Very strong";
}
