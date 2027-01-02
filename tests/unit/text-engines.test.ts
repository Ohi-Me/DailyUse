import { describe, expect, it } from "vitest";
import { csvToJson, decodeEntities, decodeJwt, jsonToCsv, parseCsv, uuidV7 } from "@/engines/dev/convert";
import { decryptText, encryptText, hashText, passwordStrength, randomInt } from "@/engines/security/crypto";
import { binaryToText, caesar, fromMorse, removeDuplicateLines, reverseText, slugify, textToBinary, toMorse } from "@/engines/text/transform";

describe("text engines", () => {
  it("slugs drop accents and apostrophes", () => {
    expect(slugify("What's New in Café Life?")).toBe("whats-new-in-cafe-life");
  });
  it("dedupes keeping first copies", () => {
    expect(removeDuplicateLines("a\nb\nA\na", { ignoreCase: true })).toEqual({ text: "a\nb", removed: 2 });
  });
  it("round-trips binary, morse and ROT13", () => {
    expect(binaryToText(textToBinary("Hi ₹"))).toBe("Hi ₹");
    expect(fromMorse(toMorse("sos help"))).toBe("SOS HELP");
    expect(caesar(caesar("Hello", 13), 13)).toBe("Hello");
  });
  it("reverses by grapheme", () => {
    expect(reverseText("ab👍🏽", "chars")).toBe("👍🏽ba");
  });
});

describe("developer engines", () => {
  it("parses quoted CSV and round-trips JSON", () => {
    expect(parseCsv('a,"b, c","say ""hi"""\n1,2,3')).toEqual([["a", "b, c", 'say "hi"'], ["1", "2", "3"]]);
    const json = csvToJson('id,pin\n1,011001', { numbers: true });
    expect(JSON.parse(json)).toEqual([{ id: 1, pin: "011001" }]);
    expect(jsonToCsv('[{"a":{"b":1}},{"c":"x,y"}]')).toBe('a.b,c\n1,\n,"x,y"');
  });
  it("decodes entities and JWTs", () => {
    expect(decodeEntities("&lt;p&gt; &#8377; &#x1F600; &rupee;")).toBe("<p> ₹ 😀 ₹");
    expect(decodeJwt("eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.").payload).toEqual({ sub: "1" });
  });
  it("makes time-ordered v7 UUIDs", () => {
    const id = uuidV7(0x0123456789ab);
    expect(id).toMatch(/^01234567-89ab-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe("security engines", () => {
  it("hashes with SHA-256", async () => {
    expect(await hashText("hello world", "SHA-256")).toBe("b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9");
  });
  it("encrypts and decrypts, and rejects a wrong password", async () => {
    const box = await encryptText("meet at 5 ₹", "correct horse");
    expect(box.startsWith("DU1.")).toBe(true);
    expect(await decryptText(box, "correct horse")).toBe("meet at 5 ₹");
    await expect(decryptText(box, "wrong")).rejects.toThrow(/Wrong password/);
  });
  it("rates common passwords as very weak", () => {
    expect(passwordStrength("password123").score).toBe(0);
    expect(passwordStrength("correct-horse-battery-staple-42").score).toBe(4);
  });
  it("random ints stay in range", () => {
    for (let i = 0; i < 200; i++) {
      const x = randomInt(3, 7);
      expect(x).toBeGreaterThanOrEqual(3);
      expect(x).toBeLessThanOrEqual(7);
    }
  });
});
