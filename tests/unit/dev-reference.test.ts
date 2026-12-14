import { describe, expect, it } from "vitest";
import { cleanUrl, curlToFetch, curlToPython, parseCurl, satisfies, shellSplit, ulid, ulidTime } from "@/engines/dev/reference";

describe("developer reference helpers", () => {
  it("cleans tracking from URLs", () => {
    expect(cleanUrl("https://shop.example/item?id=7&utm_source=x&utm_medium=y&fbclid=abc")).toEqual({ url: "https://shop.example/item?id=7", removed: ["utm_source", "utm_medium", "fbclid"] });
    expect(cleanUrl("https://www.google.com/url?q=https://example.com/a?gclid=1&sa=D")!.url).toBe("https://example.com/a");
    expect(cleanUrl("https://www.amazon.in/Some-Product/dp/B0ABCDEFGH/ref=sr_1_1?keywords=x")!.url).toBe("https://www.amazon.in/dp/B0ABCDEFGH");
    expect(cleanUrl("not a url")).toBeNull();
  });
  it("matches semver ranges like npm", () => {
    expect(satisfies("1.4.2", "^1.2.0")).toBe(true);
    expect(satisfies("2.0.0", "^1.2.0")).toBe(false);
    expect(satisfies("0.2.9", "^0.2.3")).toBe(true);
    expect(satisfies("0.3.0", "^0.2.3")).toBe(false);
    expect(satisfies("1.2.9", "~1.2.3")).toBe(true);
    expect(satisfies("1.3.0", "~1.2.3")).toBe(false);
    expect(satisfies("1.9.0", "1.x")).toBe(true);
    expect(satisfies("3.1.0", ">=2 <3 || >=3.1")).toBe(true);
    expect(satisfies("1.5.0", "1.2.3 - 1.4")).toBe(false);
    expect(satisfies("1.4.9", "1.2.3 - 1.4")).toBe(true);
    expect(satisfies("2.0.0-beta.1", "^1.0.0")).toBe(false);
    expect(satisfies("1.0.0-rc.2", ">=1.0.0-rc.1")).toBe(true);
  });
  it("converts curl to fetch and Python", () => {
    expect(shellSplit(`curl -H 'A: b c' "x\\"y"`)).toEqual(["curl", "-H", "A: b c", 'x"y']);
    const r = parseCurl(`curl -X POST https://api.example.com/v1/items \\\n  -H 'Authorization: Bearer TOKEN' \\\n  -H "Content-Type: application/json" \\\n  -d '{"name":"pen","qty":2}'`);
    expect(r).toMatchObject({ method: "POST", url: "https://api.example.com/v1/items", body: '{"name":"pen","qty":2}' });
    expect(curlToFetch(r)).toContain('method: "POST"');
    expect(curlToFetch(r)).toContain("body: JSON.stringify({");
    const p = curlToPython(r);
    expect(p).toContain("json_data = {");
    expect(p).toContain("response = requests.post(\"https://api.example.com/v1/items\", headers=headers, json=json_data)");
    expect(parseCurl("curl -G https://x.io/s -d q=1").url).toBe("https://x.io/s?q=1");
  });
  it("makes and reads ULIDs", () => {
    const id = ulid(1700000000000, new Uint8Array(10));
    expect(id).toHaveLength(26);
    expect(id.endsWith("0000000000000000")).toBe(true);
    expect(ulidTime(id)).toBe(1700000000000);
    expect(ulidTime("bad")).toBeNull();
  });
});
