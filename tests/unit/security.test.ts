import { gzipSync, strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { BombError, lockDocument, safeFileName, safeGunzip, safeUnzip, safeUrl, unpackGuard } from "@/engines/security/sanitize";
import { makeKey, openFile, sealFile } from "@/lib/space-files";
import { extract } from "@/engines/text/unicode-tools";
import { parseCounts, parseDays, parseProfile, weekOf } from "@/lib/space";
import { isDay, keepGood, maybe, RESUME_SHAPE, sameShape } from "@/tool-ui/parts/shape";
import { EMPTY_RESUME, SAMPLE_RESUME } from "@/engines/text/personal";

describe("safeUrl", () => {
  it("keeps ordinary links", () => {
    for (const u of ["https://example.com/a?b=c", "http://x.y", "mailto:a@b.c", "tel:+911", "/about", "#top", "page.html", "?q=a:b"]) expect(safeUrl(u)).toBe(u);
  });
  it("drops every spelling of a link that runs code", () => {
    for (const u of ["javascript:alert(1)", " JaVaScRiPt:alert(1)", "java\nscript:alert(1)", "java\tscript:alert(1)", "\u0001javascript:alert(1)", "java\u200bscript:x", "vbscript:x", "data:text/html,<script>1</script>", "blob:https://a/b", "file:///etc/passwd"])
      expect(safeUrl(u)).toBe("");
  });
  it("allows embedded pictures only where a picture belongs", () => {
    expect(safeUrl("data:image/png;base64,AAAA", true)).toContain("data:image/png");
    expect(safeUrl("data:image/png;base64,AAAA")).toBe("");
    expect(safeUrl("data:image/svg+xml,<svg onload=1>", true)).toBe("");
  });
});

describe("archives", () => {
  it("unpacks normal archives unchanged", async () => {
    const z = zipSync({ "a.txt": strToU8("hello"), "b/c.txt": strToU8("x".repeat(5000)) });
    expect(Object.keys(await safeUnzip(z))).toEqual(["a.txt", "b/c.txt"]);
    const data = crypto.getRandomValues(new Uint8Array(60_000));
    expect(await safeGunzip(gzipSync(data))).toEqual(data);
    expect((await safeGunzip(gzipSync(new Uint8Array(0)))).length).toBe(0);
  });
  it("stops bombs", async () => {
    const zeros = new Uint8Array(3_000_000);
    await expect(safeUnzip(zipSync({ a: zeros }), 1_000_000)).rejects.toThrow(BombError);
    await expect(safeGunzip(gzipSync(zeros), 1_000_000)).rejects.toThrow(BombError);
    const add = unpackGuard(1000);
    expect(() => add(200 * 1024 * 1024)).toThrow(BombError);
  });
  it("rejects a gzip file that was cut short", async () => {
    const g = gzipSync(crypto.getRandomValues(new Uint8Array(50_000)));
    await expect(safeGunzip(g.subarray(0, 20_000))).rejects.toThrow();
  });
  it("reads gzip files made of several parts", async () => {
    const a = gzipSync(strToU8("one ")), b = gzipSync(strToU8("two"));
    const both = new Uint8Array(a.length + b.length);
    both.set(a);
    both.set(b, a.length);
    expect(new TextDecoder().decode(await safeGunzip(both))).toBe("one two");
  });
});

describe("documents and names", () => {
  it("puts the policy before anything a hostile page contains", () => {
    const out = lockDocument("<!-- <!doctype html><html><head><script>x</script>");
    expect(out.indexOf("Content-Security-Policy")).toBeLessThan(out.indexOf("<!--"));
    expect(out).toContain("default-src 'none'");
    expect(lockDocument(out)).toBe(out);
  });
  it("shows a file name for what it is", () => {
    expect(safeFileName("invoice\u202Efdp.exe")).toBe("invoicefdp.exe");
    expect(safeFileName("../../etc/passwd")).not.toContain("/");
    expect(safeFileName("...")).toBe("file");
    expect(safeFileName("नमस्ते फ़ाइल.pdf")).toBe("नमस्ते फ़ाइल.pdf");
  });
});

describe("damaged saved data", () => {
  const list = [{ id: "a", name: "My list", items: [] as { text: string }[] }];
  it("keeps good data", () => {
    const good = [{ id: "b", name: "Shop", items: [{ text: "Milk" }] }];
    expect(sameShape(good, list)).toEqual(good);
    expect(sameShape({ a: 5 }, {} as Record<string, number>)).toEqual({ a: 5 });
  });
  it("replaces what does not fit", () => {
    for (const bad of [null, 5, "x", {}]) expect(sameShape(bad, list)).toEqual(list);
    expect(sameShape([null, 4, { id: 1, name: null }], list)).toEqual([{ id: "a", name: "My list", items: [] }]);
    expect(sameShape({ focus: "soon" }, { focus: 25, rest: 5 })).toEqual({ focus: 25, rest: 5 });
  });
  it("leaves out list entries that don't fit", () => {
    const habit = [{ id: "", name: "", days: [isDay] }];
    expect(keepGood([{ id: "a", name: "Read", days: ["2026-12-22", 5, "soon"] }, { id: "b" }, null], habit, [])).toEqual([{ id: "a", name: "Read", days: ["2026-12-22"] }]);
    expect(keepGood({ wpm: "fast" }, { wpm: 0 }, null)).toBeNull();
    expect(keepGood([{ n: null }, { n: "x" }, {}], [{ n: maybe("number") }], [])).toHaveLength(2);
  });
  it("opens a real resume unchanged and survives a broken one", () => {
    expect(keepGood(JSON.parse(JSON.stringify(SAMPLE_RESUME)), RESUME_SHAPE, EMPTY_RESUME)).toEqual(SAMPLE_RESUME);
    for (const bad of [[], 5, null, { name: 4, experience: [{}], projects: "x" }]) expect(keepGood(bad, RESUME_SHAPE, EMPTY_RESUME)).toEqual(EMPTY_RESUME);
  });
  it("never lets stored data reach an object's prototype", () => {
    const out = sameShape(JSON.parse('{"__proto__":{"bad":1},"n":2}'), { n: 1 }) as Record<string, unknown>;
    expect(out).toEqual({ n: 2 });
    expect(out.bad).toBeUndefined();
    expect(parseCounts(JSON.parse('{"__proto__":{"bad":1}}'))).toEqual({});
  });
  it("accepts only a small plain picture in a profile", () => {
    const p = (photo: unknown) => parseProfile({ name: "A", pic: "photo", photo });
    expect(p("data:image/jpeg;base64,AAAA")).toMatchObject({ pic: "photo", photo: "data:image/jpeg;base64,AAAA" });
    for (const bad of ["https://evil.example/x.png", "data:image/svg+xml;base64,AAAA", 'data:image/png;base64,AA" onerror="x', "data:image/png;base64," + "A".repeat(200_000), 5])
      expect(p(bad)).toMatchObject({ pic: "letter", photo: undefined });
  });
  it("reads days and builds a Monday to Sunday week", () => {
    expect(parseDays(["2026-12-22", 5, "x"])).toEqual(["2026-12-22"]);
    const w = weekOf(new Date(2026, 11, 27), ["2026-12-22"]);
    expect([w[0].key, w[6].key]).toEqual(["2026-12-21", "2026-12-27"]);
    expect(w.map((d) => d.used)).toEqual([false, true, false, false, false, false, false]);
    expect(w[6].today).toBe(true);
  });
});

describe("locked files", () => {
  const file = { name: "salary slip.pdf", size: 6, type: "application/pdf", tool: "pdf.merge", savedAt: 1, blob: new Blob(["secret"]) };
  it("opens with the right passphrase only, and hides the name too", async () => {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await makeKey("three blue kites", salt, 1000);
    const box = await sealFile(key, file);
    expect(new TextDecoder("latin1").decode(box.data)).not.toMatch(/salary|secret/);
    const back = await openFile(key, box);
    expect([back.name, await back.blob.text()]).toEqual(["salary slip.pdf", "secret"]);
    await expect(openFile(await makeKey("three blue kite", salt, 1000), box)).rejects.toThrow();
  });
  it("notices when stored data was changed", async () => {
    const key = await makeKey("three blue kites", new Uint8Array(16), 1000);
    const box = await sealFile(key, file);
    new Uint8Array(box.data)[9] ^= 1;
    await expect(openFile(key, box)).rejects.toThrow();
  });
});

describe("walls of text", () => {
  it("searches 100,000 characters for email addresses without freezing", () => {
    const start = performance.now();
    expect(extract("a".repeat(100_000) + "! me@site.in", "emails").length).toBe(1);
    expect(performance.now() - start).toBeLessThan(1500);
  });
});
