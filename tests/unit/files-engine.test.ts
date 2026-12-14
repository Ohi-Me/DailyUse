import { describe, expect, it } from "vitest";
import {
  base32Decode, base64ToBytes, bytesToBase64, crc32, decryptBytes, detectType, encryptBytes, hexDump, hmac, md5, randomString,
  renameAll, renameOne, splitName, toHex, totp,
} from "@/engines/files/files";

const enc = (s: string) => new TextEncoder().encode(s);

describe("checksums", () => {
  it("matches the RFC 1321 MD5 test suite", () => {
    expect(md5(enc(""))).toBe("d41d8cd98f00b204e9800998ecf8427e");
    expect(md5(enc("abc"))).toBe("900150983cd24fb0d6963f7d28e17f72");
    expect(md5(enc("message digest"))).toBe("f96b697d7cb7938d525a2f31aaf161d0");
    expect(md5(enc("12345678901234567890123456789012345678901234567890123456789012345678901234567890"))).toBe("57edf4a22be3c955ac49da2e2107b67a");
  });
  it("computes CRC-32, also across chunks", () => {
    expect(crc32(enc("123456789")).toString(16)).toBe("cbf43926");
    expect(crc32(enc("56789"), crc32(enc("1234")))).toBe(crc32(enc("123456789")));
  });
});

describe("hex dump", () => {
  it("prints offsets, two hex halves and printable text", () => {
    const d = hexDump(enc("Hello, world!\n\x00\x01ABC"), 0x10);
    expect(d.split("\n")[0]).toBe("00000010  48 65 6c 6c 6f 2c 20 77  6f 72 6c 64 21 0a 00 01  |Hello, world!...|");
    expect(d.split("\n")[1]).toBe("00000020  41 42 43                                          |ABC|");
  });
});

describe("file type detection", () => {
  const b = (...x: number[]) => Uint8Array.from(x);
  it("recognises common formats from their first bytes", () => {
    expect(detectType(b(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.ext).toBe("png");
    expect(detectType(b(0xff, 0xd8, 0xff, 0xe0))?.ext).toBe("jpg");
    expect(detectType(enc("%PDF-1.7\n"))?.ext).toBe("pdf");
    expect(detectType(enc("\0\0\0\x20ftypisom"))?.ext).toBe("mp4");
    expect(detectType(enc("\0\0\0\x18ftypheic"))?.ext).toBe("heic");
    expect(detectType(enc("PK\x03\x04....word/document.xml"))?.ext).toBe("docx");
    expect(detectType(enc("PK\x03\x04..mimetypeapplication/epub+zip"))?.ext).toBe("epub");
    expect(detectType(enc('<?xml version="1.0"?>\n<svg xmlns="x"/>'))?.ext).toBe("svg");
    expect(detectType(enc('{"a":1}'))?.ext).toBe("json");
    expect(detectType(enc("just words\n"))?.ext).toBe("txt");
    expect(detectType(b(0x00, 0x13, 0x99, 0x02, 0x05))).toBeUndefined();
  });
});

describe("batch rename", () => {
  const date = new Date(2026, 11, 14, 9, 5, 7);
  it("fills the pattern and keeps the extension", () => {
    expect(renameOne("IMG_0042.JPG", 0, { pattern: "Holiday {n}", start: 1, pad: 3 })).toBe("Holiday 001.JPG");
    expect(renameOne("a b.txt", 4, { pattern: "{date}_{name}_{n}", date, spaces: "dash" })).toBe("2026-12-14_a-b_5.txt");
    expect(renameOne("Report.PDF", 0, { pattern: "{name}.{ext}", caseMode: "lower" })).toBe("report.pdf");
    expect(renameOne("draft v1.docx", 0, { pattern: "{name}", find: "draft", replace: "final" })).toBe("final v1.docx");
    expect(renameOne("x.txt", 0, { pattern: 'bad:name?*' })).toBe("bad_name__.txt");
  });
  it("splits names at the last dot and leaves dotfiles alone", () => {
    expect(splitName("a.tar.gz")).toEqual({ base: "a.tar", ext: "gz" });
    expect(splitName(".env")).toEqual({ base: ".env", ext: "" });
  });
  it("resolves collisions", () => {
    expect(renameAll(["a.jpg", "b.jpg", "c.png"], { pattern: "photo" })).toEqual(["photo.jpg", "photo (2).jpg", "photo.png"]);
  });
});

describe("encryption", () => {
  it("round-trips and rejects a wrong password", async () => {
    const data = enc("secret payload ✓");
    const locked = await encryptBytes(data, "pw", 2000);
    expect(new TextDecoder().decode(locked.subarray(0, 6))).toBe("DUENC1");
    expect(detectType(locked)?.ext).toBe("duenc");
    expect(new TextDecoder().decode(await decryptBytes(locked, "pw"))).toBe("secret payload ✓");
    await expect(decryptBytes(locked, "nope")).rejects.toThrow(/Wrong password/);
    await expect(decryptBytes(enc("not encrypted at all, just text here......................"), "pw")).rejects.toThrow(/wasn't encrypted/);
  });
  it("converts Base64 and Base64URL", () => {
    const bytes = Uint8Array.from([0, 255, 62, 63, 128]);
    expect(bytesToBase64(bytes)).toBe("AP8+P4A=");
    expect([...base64ToBytes("AP8-P4A")]).toEqual([...bytes]);
    expect([...base64ToBytes("data:application/octet-stream;base64,AP8+P4A=")]).toEqual([...bytes]);
    expect(() => base64ToBytes("not base64!")).toThrow();
  });
});

describe("HMAC and TOTP", () => {
  it("matches RFC 4231 HMAC-SHA-256 test case 2", async () => {
    expect(toHex(await hmac("SHA-256", enc("Jefe"), enc("what do ya want for nothing?")))).toBe("5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
  });
  it("matches RFC 6238 TOTP vectors", async () => {
    const secret = enc("12345678901234567890");
    expect(await totp(secret, 59_000, { digits: 8 })).toBe("94287082");
    expect(await totp(secret, 1111111109_000, { digits: 8 })).toBe("07081804");
    expect(await totp(secret, 20000000000_000, { digits: 8 })).toBe("65353130");
  });
  it("decodes Base32 secrets", () => {
    expect(new TextDecoder().decode(base32Decode("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"))).toBe("12345678901234567890");
    expect(new TextDecoder().decode(base32Decode("gezd gnbv"))).toBe("12345");
    expect(() => base32Decode("189")).toThrow();
  });
  it("draws random strings from the alphabet only", () => {
    const s = randomString(500, "abc");
    expect(s).toHaveLength(500);
    expect(/^[abc]+$/.test(s)).toBe(true);
    expect(new Set(s).size).toBe(3);
  });
});

describe("tar", () => {
  it("reads files and skips folders", async () => {
    const { untar } = await import("@/engines/files/files");
    const header = (name: string, size: number, type: string) => {
      const h = new Uint8Array(512);
      h.set(enc(name), 0);
      h.set(enc(size.toString(8).padStart(11, "0") + "\0"), 124);
      h[156] = type.charCodeAt(0);
      h.set(enc("ustar\0"), 257);
      return h;
    };
    const body = enc("hello tar");
    const padded = new Uint8Array(512);
    padded.set(body);
    const tar = new Uint8Array([...header("dir/", 0, "5"), ...header("dir/a.txt", body.length, "0"), ...padded, ...new Uint8Array(1024)]);
    const files = untar(tar);
    expect(files.map((f) => f.name)).toEqual(["dir/a.txt"]);
    expect(new TextDecoder().decode(files[0].data)).toBe("hello tar");
  });
});
