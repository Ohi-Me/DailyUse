/** WebCrypto helpers: hashing and password-based text encryption. Runs only in the browser/Node 20+. */

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export type HashAlgo = "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512";

export async function hashText(text: string, algo: HashAlgo): Promise<string> {
  return hex(await crypto.subtle.digest(algo, new TextEncoder().encode(text)));
}

const toB64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const fromB64 = (s: string) => Uint8Array.from(atob(s.replace(/\s/g, "")), (c) => c.charCodeAt(0));

const ITERATIONS = 310_000;

async function deriveKey(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: ITERATIONS, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** AES-256-GCM with a PBKDF2-SHA256 key. Output: "DU1." + base64(salt[16] | iv[12] | ciphertext). */
export async function encryptText(text: string, password: string): Promise<string> {
  if (!password) throw new Error("Enter a password");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text)));
  const out = new Uint8Array(salt.length + iv.length + ct.length);
  out.set(salt);
  out.set(iv, 16);
  out.set(ct, 28);
  return `DU1.${toB64(out)}`;
}

export async function decryptText(payload: string, password: string): Promise<string> {
  if (!password) throw new Error("Enter the password");
  const body = payload.trim().replace(/^DU1\./, "");
  let bytes: Uint8Array;
  try {
    bytes = fromB64(body);
  } catch {
    throw new Error("This doesn't look like text encrypted with this tool");
  }
  if (bytes.length < 29) throw new Error("The encrypted text is too short or incomplete");
  const key = await deriveKey(password, bytes.slice(0, 16));
  try {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(16, 28) }, key, bytes.slice(28));
    return new TextDecoder().decode(pt);
  } catch {
    throw new Error("Wrong password, or the text was changed");
  }
}

const COMMON = new Set(
  "123456 password 12345678 qwerty 123456789 12345 1234 111111 1234567 dragon 123123 baseball abc123 football monkey letmein 696969 shadow master 666666 qwertyuiop 123321 mustang 1234567890 michael 654321 superman 1qaz2wsx 7777777 121212 000000 qazwsx 123qwe killer trustno1 jordan jennifer zxcvbnm asdfgh hunter buster soccer harley batman andrew tigger sunshine iloveyou 2000 charlie robert thomas hockey ranger daniel starwars klaster 112233 george computer michelle jessica pepper 1111 zxcvbn 555555 11111111 131313 freedom 777777 pass maggie 159753 aaaaaa ginger princess joshua cheese amanda summer love ashley 6969 nicole chelsea biteme matthew access yankees 987654321 dallas austin thunder taylor matrix admin welcome india123 password1 p@ssw0rd".split(" "),
);

/** Strength estimate from character pools and patterns. Returns bits of entropy and crack-time at 10^10 guesses/s. */
export function passwordStrength(pw: string) {
  const tips: string[] = [];
  if (!pw) return { bits: 0, score: 0, label: "Empty", crack: "—", tips };
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^A-Za-z0-9]/.test(pw)) pool += 33;
  const length = [...pw].length;
  let bits = length * Math.log2(Math.max(pool, 1));
  const lower = pw.toLowerCase();
  if (COMMON.has(lower) || COMMON.has(lower.replace(/[0-9!@#$]+$/, ""))) {
    bits = Math.min(bits, 10);
    tips.push("This is one of the most common passwords; attackers try it first.");
  }
  if (/(.)\1{2,}/.test(pw)) {
    bits -= 8;
    tips.push("Avoid repeating the same character.");
  }
  if (/(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|qwer|asdf|zxcv)/i.test(pw)) {
    bits -= 10;
    tips.push("Avoid sequences like 1234, abcd or qwerty.");
  }
  if (/(19|20)\d{2}/.test(pw)) tips.push("Years and dates are easy to guess.");
  if (length < 12) tips.push("Use at least 12 characters; length matters most.");
  if (pool < 60 && length < 16) tips.push("Mix upper and lower case, numbers and symbols, or use a longer passphrase.");
  bits = Math.max(0, bits);
  const seconds = 2 ** bits / 1e10 / 2;
  const score = bits < 28 ? 0 : bits < 36 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
  return { bits, score, label: ["Very weak", "Weak", "Fair", "Strong", "Very strong"][score], crack: duration(seconds), tips };
}

function duration(s: number): string {
  if (s < 1) return "instantly";
  const units: [number, string][] = [[31_557_600 * 1e9, "billion years"], [31_557_600 * 1e6, "million years"], [31_557_600 * 1000, "thousand years"], [31_557_600, "years"], [86_400, "days"], [3600, "hours"], [60, "minutes"], [1, "seconds"]];
  for (const [size, name] of units) if (s >= size) return `about ${Math.round(s / size).toLocaleString("en")} ${name}`;
  return "instantly";
}

/** Unbiased random integer in [min, max] from crypto.getRandomValues. */
export function randomInt(min: number, max: number): number {
  const range = max - min + 1;
  if (range <= 0 || !Number.isFinite(range)) throw new Error("The maximum must be at least the minimum");
  if (range > 2 ** 32) throw new Error("The range is too large");
  const limit = Math.floor(2 ** 32 / range) * range;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return min + (buf[0] % range);
}

export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
