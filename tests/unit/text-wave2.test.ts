import { describe, expect, it } from "vitest";
import {
  base32Decode, base32Encode, beautifyCss, escapeJs, fromHex, minifyCss, parseChmod, parseFaq, parseUserAgent, robotsTxt, subnet, toHex,
  unescapeJs, utmUrl,
} from "@/engines/dev/web";
import {
  atbash, cyrillicToLatin, fromA1z26, fromNato, fromRoman, inspectChars, numberToWords, smsInfo, splitThread, toA1z26, toBraille,
  toHashtags, toNato, toRoman, vigenere, xLength, youtubeChapters,
} from "@/engines/text/extra";
import { TEXT_CONFIGS } from "@/tool-ui/configs/text";
import { TEXT_CONFIGS_2 } from "@/tool-ui/configs/text-2";
import { initialValues } from "@/tool-ui/parts/fields";

const enc = new TextEncoder();
const dec = new TextDecoder();

describe("words and numerals", () => {
  it("writes numbers in the Indian and international systems", () => {
    expect(numberToWords("125050", "indian", "none")).toBe("One lakh twenty-five thousand fifty");
    expect(numberToWords("125050", "international", "none")).toBe("One hundred twenty-five thousand fifty");
    expect(numberToWords("10000000", "indian", "none")).toBe("One crore");
    expect(numberToWords("1000000000", "indian", "none")).toBe("One hundred crore");
    expect(numberToWords("123456789012345", "indian", "none")).toBe(
      "One crore twenty-three lakh forty-five thousand six hundred seventy-eight crore ninety lakh twelve thousand three hundred forty-five",
    );
    expect(numberToWords("0", "indian", "none")).toBe("Zero");
    expect(numberToWords("-7.05", "international", "none")).toBe("Minus seven point zero five");
    expect(numberToWords("1234.5", "indian", "inr")).toBe("Rupees One Thousand Two Hundred Thirty-Four and Fifty Paise Only");
    expect(numberToWords("1.01", "international", "usd")).toBe("One Dollar and One Cent Only");
    expect(numberToWords("abc", "indian", "none")).toBeNull();
  });

  it("converts Roman numerals strictly", () => {
    expect(toRoman(2026)).toBe("MMXXVI");
    expect(toRoman(3999)).toBe("MMMCMXCIX");
    expect(toRoman(4000)).toBeNull();
    expect(fromRoman("mcmxlvii")).toBe(1947);
    expect(fromRoman("IIII")).toBeNull();
    expect(fromRoman("IC")).toBeNull();
  });

  it("spells with NATO, Braille and transliteration", () => {
    expect(toNato("Ab 1")).toBe("Alfa Bravo / One");
    expect(fromNato("Alfa Bravo / One")).toBe("AB 1");
    expect(toBraille("Hi 12")).toBe("⠠⠓⠊⠀⠼⠁⠃");
    expect(toBraille("1a")).toBe("⠼⠁⠰⠁");
    expect(cyrillicToLatin("Щука Юлия")).toBe("Shchuka Iuliia");
  });
});

describe("ciphers", () => {
  it("matches the textbook Vigenère example", () => {
    expect(vigenere("ATTACKATDAWN", "LEMON")).toBe("LXFOPVEFRNHR");
    expect(vigenere("LXFOPVEFRNHR", "LEMON", true)).toBe("ATTACKATDAWN");
    expect(vigenere("Attack at dawn!", "lemon")).toBe("Lxfopv ef rnhr!");
    expect(vigenere("x", "123")).toBeNull();
  });

  it("does Atbash and A1Z26", () => {
    expect(atbash("Hello")).toBe("Svool");
    expect(atbash(atbash("Round trip"))).toBe("Round trip");
    expect(toA1z26("Hi you")).toBe("8-9 25-15-21");
    expect(fromA1z26("8-9 25-15-21")).toBe("HI YOU");
  });
});

describe("text inspection and social helpers", () => {
  it("inspects characters including hidden ones", () => {
    const c = inspectChars("é😀​");
    expect(c.map((x) => x.code)).toEqual(["U+00E9", "U+1F600", "U+200B"]);
    expect(c[1].utf8).toBe("F0 9F 98 80");
    expect(c[1].utf16).toBe("D83D DE00");
    expect(c[2].kind).toBe("Invisible format character");
  });

  it("weights X posts and counts SMS parts", () => {
    expect(xLength("hello https://example.com/a/very/long/path")).toBe(6 + 23);
    expect(xLength("😀")).toBe(2);
    expect(xLength("नमस्ते")).toBe(6);
    expect(smsInfo("a".repeat(160))).toMatchObject({ encoding: "GSM-7", parts: 1 });
    expect(smsInfo("a".repeat(161)).parts).toBe(2);
    expect(smsInfo("नमस्ते")).toMatchObject({ encoding: "Unicode (UCS-2)", parts: 1 });
    expect(smsInfo("€").units).toBe(2);
  });

  it("formats hashtags, chapters and threads", () => {
    expect(toHashtags("digital marketing, travel india\nTravel India", "camel")).toEqual(["#DigitalMarketing", "#TravelIndia"]);
    const ch = youtubeChapters("Intro 0:00\n2:15 Setup\n1:02:30 - Q&A");
    expect(ch.output).toBe("0:00 Intro\n2:15 Setup\n1:02:30 Q&A");
    expect(ch.problems).toEqual([]);
    expect(youtubeChapters("0:00 A\n0:05 B\n1:00 C").problems[0]).toMatch(/shorter than 10 seconds/);
    const text = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
    const posts = splitThread(text, 280, true);
    expect(posts.length).toBeGreaterThan(5);
    for (const p of posts) expect(p.length).toBeLessThanOrEqual(280);
    expect(posts.at(-1)).toMatch(new RegExp(`${posts.length}/${posts.length}$`));
    expect(posts.map((p) => p.replace(/ \d+\/\d+$/, "")).join(" ")).toBe(text);
  });
});

describe("web helpers", () => {
  it("builds robots.txt and UTM links", () => {
    expect(robotsTxt({ mode: "allow", disallow: ["admin/"], blockAi: false })).toBe("User-agent: *\nDisallow: /admin/\n");
    expect(robotsTxt({ mode: "block", disallow: [], blockAi: true })).toContain("User-agent: GPTBot\nDisallow: /");
    expect(utmUrl("https://example.com/p?x=1#top", { source: "ig", medium: "social", campaign: "sale" })).toBe(
      "https://example.com/p?x=1&utm_source=ig&utm_medium=social&utm_campaign=sale#top",
    );
    expect(() => utmUrl("example", {})).toThrow();
    expect(parseFaq("Q: One?\nA: Yes\nmore\nQ: Two?\nA: No")).toEqual([{ q: "One?", a: "Yes more" }, { q: "Two?", a: "No" }]);
  });

  it("minifies and beautifies CSS without touching strings", () => {
    const css = `/* note */ .a , .b { color : red ; content: "a  ;  b" }\n/*! keep */ div :hover{margin: 0 auto;}`;
    expect(minifyCss(css)).toBe(`.a,.b{color :red;content:"a  ;  b"}/*! keep */div :hover{margin:0 auto}`);
    expect(beautifyCss(".a{color:red;margin:0}@media (max-width:600px){.b{padding:8px}}")).toBe(
      ".a {\n  color: red;\n  margin: 0;\n}\n@media (max-width:600px) {\n  .b {\n    padding: 8px;\n  }\n}",
    );
  });

  it("escapes JavaScript strings both ways", () => {
    const raw = 'He said "hi"\n\tC:\\x  ';
    const e = escapeJs(raw, '"');
    expect(e).toBe('He said \\"hi\\"\\n\\tC:\\\\x \\u2028');
    expect(unescapeJs(e)).toBe(raw);
    expect(unescapeJs("\\x41\\u{1F600}")).toBe("A😀");
  });

  it("reads chmod, subnets and user agents", () => {
    expect(parseChmod("755")).toMatchObject({ octal: "755", symbolic: "rwxr-xr-x" });
    expect(parseChmod("rw-r--r--")!.octal).toBe("644");
    expect(parseChmod("4755")!.symbolic).toBe("rwsr-xr-x");
    expect(parseChmod("1777")!.symbolic).toBe("rwxrwxrwt");
    expect(parseChmod("999")).toBeNull();
    const s = subnet("192.168.1.10/24")!;
    expect(s).toMatchObject({ network: "192.168.1.0", broadcast: "192.168.1.255", first: "192.168.1.1", last: "192.168.1.254", usable: 254, mask: "255.255.255.0", scope: "Private (RFC 1918)" });
    expect(subnet("10.0.0.5 255.255.255.252")).toMatchObject({ prefix: 30, usable: 2, network: "10.0.0.4" });
    expect(subnet("8.8.8.8/32")).toMatchObject({ usable: 1, first: "8.8.8.8" });
    expect(subnet("1.2.3.4 255.0.255.0")).toBeNull();
    const ua = parseUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1");
    expect(ua).toMatchObject({ browser: "Safari", version: "17.4", os: "iOS 17.4", device: "Mobile", engine: "WebKit" });
    expect(parseUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0")).toMatchObject({ browser: "Edge", os: "Windows 10 or 11", device: "Desktop", engine: "Blink" });
  });

  it("encodes Base32 (RFC 4648 vectors) and hex", () => {
    const vectors: [string, string][] = [["", ""], ["f", "MY======"], ["fo", "MZXQ===="], ["foo", "MZXW6==="], ["foob", "MZXW6YQ="], ["fooba", "MZXW6YTB"], ["foobar", "MZXW6YTBOI======"]];
    for (const [plain, b32] of vectors) {
      expect(base32Encode(enc.encode(plain))).toBe(b32);
      expect(dec.decode(base32Decode(b32)!)).toBe(plain);
    }
    expect(base32Decode("abc1")).toBeNull();
    expect(toHex(enc.encode("Hi ₹"))).toBe("48 69 20 e2 82 b9");
    expect(dec.decode(fromHex("0x48:69")!)).toBe("Hi");
    expect(fromHex("abc")).toBeNull();
  });
});

describe("wave 2 text configs", () => {
  it("are all merged and each runs on its sample or defaults without an error", async () => {
    const ids = Object.keys(TEXT_CONFIGS_2);
    expect(ids).toHaveLength(24);
    for (const id of ids) {
      const c = TEXT_CONFIGS[id];
      const v = initialValues(c.fields ?? []);
      const r = await c.run(c.input?.sample ?? "", v, c.second?.sample ?? "");
      expect(r.error, `${id}: ${r.error}`).toBeUndefined();
      expect(Boolean(r.output || r.stats?.length || r.table), `${id} shows nothing`).toBe(true);
    }
  });
});
