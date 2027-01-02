/**
 * Optional "Continue with Google / Microsoft". There is no DailyUse server in it: the visitor goes to the provider's
 * own page, and the provider sends a signed note back in the address fragment, which browsers never send to a server.
 * Only the first name is read from it. It opens nothing that is locked, it just saves typing, so it must never be
 * used to guard anything: checks made in a browser can always be skipped by the person at that browser.
 * How to set it up: docs/DEPLOY.md.
 */
export type Provider = "google" | "microsoft";
export const PROVIDER_NAMES: Record<Provider, string> = { google: "Google", microsoft: "Microsoft" };

const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "", MICROSOFT = process.env.NEXT_PUBLIC_MICROSOFT_CLIENT_ID ?? "";
const CLIENTS: Record<Provider, string> = {
  google: /^[\w-]+\.apps\.googleusercontent\.com$/.test(GOOGLE) ? GOOGLE : "",
  microsoft: /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(MICROSOFT) ? MICROSOFT : "",
};
/** Email domains that may sign in, such as "gmail.com, outlook.com, school.edu". Empty means everyone. */
const DOMAINS = (process.env.NEXT_PUBLIC_SIGN_IN_DOMAINS ?? "").toLowerCase().split(/[\s,]+/).filter(Boolean);
/** Providers that have been set up. Without any, the page offers only the name field. */
export const PROVIDERS = (["google", "microsoft"] as const).filter((p) => CLIENTS[p]);

const START: Record<Provider, string> = {
  google: "https://accounts.google.com/o/oauth2/v2/auth",
  microsoft: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
};
const PENDING = "du-signin", MINUTES = 10, RETURN_TO = "/my-space";

const random = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");

/** Leaves for the provider's page. False when this browser blocks the storage needed to recognise the answer. */
export function startSignIn(provider: Provider): boolean {
  const state = random(), nonce = random();
  try {
    sessionStorage.setItem(PENDING, JSON.stringify({ provider, state, nonce, at: Date.now() }));
  } catch {
    return false;
  }
  const q = new URLSearchParams({
    client_id: CLIENTS[provider],
    redirect_uri: location.origin + RETURN_TO,
    response_type: "id_token",
    response_mode: "fragment",
    // The address is asked for only when a list of domains has to be checked.
    scope: DOMAINS.length ? "openid profile email" : "openid profile",
    prompt: "select_account",
    state,
    nonce,
  });
  // This leaves the site, so the router has no part in it.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.assign(`${START[provider]}?${q}`);
  return true;
}

export interface Expected {
  provider: Provider;
  client: string;
  nonce: string;
  now: number;
  domains?: readonly string[];
}

/** The first name in a provider's note, or a sentence saying why the note is not accepted. */
export function readNote(note: string, want: Expected): { name: string } | { problem: string } {
  const no = { problem: "That sign-in answer didn't check out, so nothing was used from it. Please try again." };
  const parts = note.split(".");
  if (note.length > 16_000 || parts.length !== 3) return no;
  let c: Record<string, unknown>;
  try {
    const bytes = Uint8Array.from(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")), (x) => x.charCodeAt(0));
    c = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return no;
  }
  if (typeof c !== "object" || c === null || Array.isArray(c)) return no;
  const issuer = String(c.iss);
  const known =
    want.provider === "google"
      ? issuer === "https://accounts.google.com" || issuer === "accounts.google.com"
      : typeof c.tid === "string" && /^[\da-f-]{36}$/i.test(c.tid) && issuer === `https://login.microsoftonline.com/${c.tid}/v2.0`;
  if (!known || !want.client || c.aud !== want.client || !want.nonce || c.nonce !== want.nonce) return no;
  // Phone clocks are often a few minutes off.
  if (typeof c.exp !== "number" || c.exp * 1000 < want.now - 5 * 60_000) return no;
  if (want.domains?.length) {
    const address = want.provider === "google" ? (c.email_verified === true ? c.email : "") : c.preferred_username;
    const domain = typeof address === "string" && address.includes("@") ? address.slice(address.lastIndexOf("@") + 1).toLowerCase() : "";
    if (!want.domains.includes(domain)) return { problem: `Sign-in here is open to these addresses: ${want.domains.map((d) => `@${d}`).join(", ")}. You can type a name instead.` };
  }
  return { name: cleanName(c.given_name) || cleanName(c.name) };
}

/** Plain letters only: nothing invisible or direction-turning, except the joiners that Hindi and Persian names need. */
function cleanName(x: unknown): string {
  return typeof x === "string" ? [...x.normalize("NFC").replace(/(?![\u200C\u200D])[\p{Cc}\p{Cf}\p{Co}\p{Zl}\p{Zp}<>]/gu, "").trim()].slice(0, 40).join("").trim() : "";
}

export type Answer = { name: string; provider: Provider } | { problem: string };

/** Reads the provider's answer once, on return to My space, and wipes it from the address at once. */
export function finishSignIn(): Answer | null {
  const back = new URLSearchParams(location.hash.slice(1));
  if (!back.has("state") || !(back.has("id_token") || back.has("error"))) return null;
  history.replaceState(history.state, "", location.pathname + location.search);
  let sent: Record<string, unknown> | null = null;
  try {
    sent = JSON.parse(sessionStorage.getItem(PENDING) ?? "null");
    sessionStorage.removeItem(PENDING);
  } catch {
    // Damaged or blocked: treated as an answer nobody asked for.
  }
  const provider = PROVIDERS.find((p) => p === sent?.provider), age = Date.now() - Number(sent?.at);
  // An answer that this tab didn't ask for is someone else's link.
  if (!sent || !provider || typeof sent.state !== "string" || sent.state !== back.get("state") || !(age >= 0 && age < MINUTES * 60_000))
    return { problem: "That sign-in link is old or wasn't started here, so it was ignored. Please try again." };
  if (back.has("error"))
    return { problem: back.get("error") === "access_denied" ? "Sign-in was cancelled. You can type a name instead." : `${PROVIDER_NAMES[provider]} couldn't sign you in. You can type a name instead.` };
  const read = readNote(back.get("id_token") ?? "", { provider, client: CLIENTS[provider], nonce: String(sent.nonce ?? ""), now: Date.now(), domains: DOMAINS });
  return "name" in read ? { ...read, provider } : read;
}
