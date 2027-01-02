/** Names and messages that other people will see. Used by the page (to say what is wrong) and by the server (which decides). */
export const NAME_MAX = 20, MESSAGE_MAX = 140;

// Whole words after undoing common disguises. Kept short on purpose: it stops the obvious, people can report the rest.
const RUDE = /(^|[^a-z])(f+u+c+k+\w*|sh[i1]t+(s|ty|head\w*)?|b[i1]tch\w*|c+u+n+t+s?|n[i1]gg[ae]\w*|f[a@]g(s|got\w*)?|rap(e|es|ed|ist|ists)|wh[o0]re\w*|slut(s|ty)?|p[o0]rn(o|hub)?|d[i1]ck(s|head\w*)?|p[e3]n[i1]s|vag[i1]na|naz[i1]s?|h[i1]tler|chut[i1]y\w*|madarch\w*|behench\w*|bh[o0]sd\w*|gaandu?)(?=$|[^a-z])/i;
const LINK = /(https?:|www\.|\w\.(com|net|org|in|io|ru|xyz|link|site|shop|app|me|co)\b|@\w)/i;
export const isRude = (s: string) => {
  const plain = s.normalize("NFKD").replace(/\p{M}/gu, "");
  return RUDE.test(plain) || RUDE.test(plain.replace(/(?<=\b\w)[\s._*-]+(?=\w\b)/g, "").replace(/0/g, "o").replace(/[$5]/g, "s").replace(/3/g, "e").replace(/4|@/g, "a").replace(/[1!]/g, "i"));
};
export const hasLink = (s: string) => LINK.test(s);

/** The name as it will be shown, or null when it can't be. Letters of any language, numbers, spaces and . ' - only. */
export function publicName(x: unknown): string | null {
  if (typeof x !== "string" || x.length > 200) return null;
  const name = x.normalize("NFKC").replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, "").replace(/\p{M}{4,}/gu, "").replace(/\s+/g, " ").trim();
  const cut = [...name].slice(0, NAME_MAX).join("").trim();
  return /\p{L}/u.test(cut) && !isRude(cut) && !hasLink(cut) ? cut : null;
}

/** A message on the supporters' shelf: one line, no control or direction characters. */
export function publicMessage(x: unknown): string {
  if (typeof x !== "string") return "";
  const text = x.slice(0, 1000).normalize("NFKC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, (c) => (/\s/.test(c) ? " " : c === "\u200d" ? c : "")).replace(/\p{M}{4,}/gu, "").replace(/\s+/g, " ").trim();
  return [...text].slice(0, MESSAGE_MAX).join("");
}
