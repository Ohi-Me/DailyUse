import { describe, expect, it } from "vitest";
import { readNote, type Expected } from "@/lib/identity";

const now = Date.UTC(2026, 11, 30, 12);
const want: Expected = { provider: "google", client: "abc.apps.googleusercontent.com", nonce: "n1", now };
const good = { iss: "https://accounts.google.com", aud: want.client, nonce: "n1", exp: now / 1000 + 3600, given_name: "Asha", name: "Asha Rao" };
const pack = (claims: unknown) => `e30.${Buffer.from(typeof claims === "string" ? claims : JSON.stringify(claims)).toString("base64url")}.sig`;
const read = (claims: unknown, o: Partial<Expected> = {}) => readNote(pack(claims), { ...want, ...o });

describe("sign-in answers", () => {
  it("reads the first name, in any script", () => {
    expect(read(good)).toEqual({ name: "Asha" });
    expect(read({ ...good, given_name: "आशा" })).toEqual({ name: "आशा" });
    expect(read({ ...good, given_name: undefined })).toEqual({ name: "Asha Rao" });
    expect(read({ ...good, given_name: 5, name: null })).toEqual({ name: "" });
  });

  it.each([
    ["another site's note", { ...good, aud: "evil.apps.googleusercontent.com" }],
    ["a list of audiences", { ...good, aud: [want.client, "evil"] }],
    ["another issuer", { ...good, iss: "https://accounts.google.com.evil.example" }],
    ["no issuer", { ...good, iss: undefined }],
    ["a replayed note", { ...good, nonce: "old" }],
    ["no nonce", { ...good, nonce: undefined }],
    ["an expired note", { ...good, exp: now / 1000 - 600 }],
    ["an expiry in words", { ...good, exp: "9999999999" }],
    ["a list", [good]],
    ["null", "null"],
    ["broken JSON", "{"],
  ])("refuses %s", (_, claims) => expect(read(claims)).toHaveProperty("problem"));

  it("refuses notes that are cut, huge or empty, and never matches an empty setting", () => {
    for (const n of ["", "a.b", "a.b.c.d", "...", `a.${"A".repeat(20_000)}.c`, "a.%%%.c"]) expect(readNote(n, want)).toHaveProperty("problem");
    expect(read({ ...good, aud: "" }, { client: "" })).toHaveProperty("problem");
    expect(read({ ...good, nonce: "" }, { nonce: "" })).toHaveProperty("problem");
  });

  it("allows a phone clock that is a few minutes off", () => expect(read({ ...good, exp: now / 1000 - 120 })).toEqual({ name: "Asha" }));

  it("takes out invisible and direction-changing characters, and shortens long names", () => {
    expect(read({ ...good, given_name: "\u202EAs\u200Bha\u0000<b>" })).toEqual({ name: "Ashab" });
    expect((read({ ...good, given_name: "x".repeat(500) }) as { name: string }).name).toHaveLength(40);
  });

  it("knows Microsoft's issuer for each organisation", () => {
    const tid = "9188040d-6c67-4c5b-b112-36a304b66dad", o = { provider: "microsoft" as const };
    expect(read({ ...good, tid, iss: `https://login.microsoftonline.com/${tid}/v2.0` }, o)).toEqual({ name: "Asha" });
    expect(read({ ...good, tid, iss: "https://login.microsoftonline.com/other/v2.0" }, o)).toHaveProperty("problem");
    expect(read({ ...good, iss: "https://login.microsoftonline.com/undefined/v2.0" }, o)).toHaveProperty("problem");
    expect(read(good, o)).toHaveProperty("problem");
  });

  it("can be kept to some email domains", () => {
    const o = { domains: ["school.edu"] };
    expect(read({ ...good, email: "a@School.edu", email_verified: true }, o)).toEqual({ name: "Asha" });
    for (const bad of [{ email: "a@school.edu" }, { email: "a@evil.example", email_verified: true }, { email: "a@school.edu@evil.example", email_verified: true }, { email: "a@notschool.edu", email_verified: true }, {}])
      expect(read({ ...good, ...bad }, o)).toHaveProperty("problem");
  });
});
