import { describe, expect, it } from "vitest";
import {
  branchName, buildQuery, cidrRange, compressIpv6, conventionalCommit, doubledWords, expandIpv6, parseGithubUrl, parseQuery, parseSubjects,
  passphrase, rangeToCidrs, redact, repeatedPhrases, requestSnippets, revisionDates, revisionIcs, smartQuotes, stripHtml, studyPlan, visualizeWhitespace,
} from "@/engines/text/gaps";
import { amortise, commission, payment } from "@/tool-ui/configs/gap-calcs";

describe("query strings and requests", () => {
  it("parses and rebuilds", () => {
    const p = parseQuery("https://x.com/s?q=running+shoes&c=blue%20%26%20white#top");
    expect(p).toEqual([["q", "running shoes"], ["c", "blue & white"]]);
    expect(buildQuery(p, "https://x.com/s?old=1")).toBe("https://x.com/s?q=running%20shoes&c=blue%20%26%20white");
  });
  it("writes curl and fetch with JSON", () => {
    const s = requestSnippets({ method: "post", url: "https://api.x.com/u", headers: [["Authorization", "Bearer t"]], body: '{"a":1}', json: true });
    expect(s.curl).toContain("-X POST 'https://api.x.com/u'");
    expect(s.curl).toContain("-H 'Content-Type: application/json'");
    expect(s.fetch).toContain('JSON.stringify({"a":1})');
    expect(s.python).toContain('json={"a":1}');
  });
});

describe("git helpers", () => {
  it("makes branch names", () => {
    expect(branchName("Fix the login button on Safari", { prefix: "fix", ticket: "proj-12" })).toBe("fix/PROJ-12-fix-login-button-safari");
    expect(branchName("A very long title that keeps going and going beyond", { max: 20 })).toBe("very-long-title");
  });
  it("builds conventional commits", () => {
    const c = conventionalCommit({ type: "feat", scope: "auth", subject: "Add reset.", breaking: "tokens expire", issues: "42" });
    expect(c.message).toBe("feat(auth)!: add reset\n\nBREAKING CHANGE: tokens expire\nCloses #42");
    expect(conventionalCommit({ type: "fix", subject: "fixed bug" }).warnings.length).toBe(1);
  });
  it("parses GitHub links", () => {
    const r = parseGithubUrl("https://github.com/o/r/blob/main/src/a.ts")!;
    expect(r["Raw file"]).toBe("https://raw.githubusercontent.com/o/r/main/src/a.ts");
    expect(parseGithubUrl("https://gitlab.com/o/r")).toBeNull();
  });
});

describe("networking", () => {
  it("expands and compresses IPv6", () => {
    expect(expandIpv6("2001:db8::1")).toBe("2001:0db8:0000:0000:0000:0000:0000:0001");
    expect(compressIpv6("2001:0db8:0000:0000:0000:ff00:0042:8329")).toBe("2001:db8::ff00:42:8329");
    expect(compressIpv6("::ffff:192.0.2.1")).toBe("::ffff:c000:201");
    expect(expandIpv6("1::2::3")).toBeNull();
    expect(compressIpv6("::1")).toBe("::1");
  });
  it("converts ranges to CIDR", () => {
    expect(rangeToCidrs("10.0.0.0", "10.0.0.255")).toEqual(["10.0.0.0/24"]);
    expect(rangeToCidrs("192.168.1.10", "192.168.1.20")).toEqual(["192.168.1.10/31", "192.168.1.12/30", "192.168.1.16/30", "192.168.1.20/32"]);
    expect(cidrRange("10.0.0.0/22")).toEqual({ first: "10.0.0.0", last: "10.0.3.255", count: 1024 });
  });
});

describe("security", () => {
  it("makes passphrases with entropy", () => {
    let i = 0;
    const p = passphrase(4, { sep: "-", capitalize: true, random: (n) => (i++ * 7) % n });
    expect(p.phrase.split("-")).toHaveLength(4);
    expect(p.bits).toBeGreaterThan(30);
  });
  it("redacts personal data", () => {
    const r = redact("Mail a@b.com or call +91 98765 43210. PAN ABCDE1234F. Card 4111 1111 1111 1111.", ["email", "phone", "pan", "card"], "label");
    expect(r.text).not.toMatch(/a@b\.com|98765|ABCDE1234F|4111/);
    expect(r.counts["Email addresses"]).toBe(1);
  });
});

describe("text analysis", () => {
  it("finds repeats and doubles", () => {
    expect(repeatedPhrases("we can do it. we can do more", 3)[0]).toEqual({ phrase: "we can do", count: 2 });
    expect(doubledWords("the the cat\nand and")).toEqual([{ word: "the", line: 1 }, { word: "and", line: 2 }]);
  });
  it("strips HTML and converts quotes", () => {
    expect(stripHtml("<p>A &amp; B</p><script>x()</script><ul><li>One</li></ul>")).toBe("A & B\n• One");
    expect(smartQuotes(`"It's" -- ok...`, "curly")).toBe("“It’s” — ok…");
    expect(smartQuotes("“It’s”…", "straight")).toBe(`"It's"...`);
  });
  it("shows whitespace", () => {
    const r = visualizeWhitespace("a\tb \u00a0\n");
    expect(r.out).toBe("a→b·⍽¶\n");
    expect(r.counts.Tabs).toBe(1);
  });
});

describe("study planning", () => {
  it("weights subjects and keeps revision days", () => {
    const days = studyPlan({ start: new Date(2026, 0, 1), exam: new Date(2026, 0, 31), subjects: parseSubjects("Maths 3\nEnglish 1"), hoursPerDay: 6, slots: 2, restDay: 0, revisionDays: 5, mockEvery: 7 });
    expect(days).toHaveLength(30);
    expect(days.slice(-5).every((d) => d.kind === "revision")).toBe(true);
    const items = days.flatMap((d) => d.items);
    const maths = items.filter((x) => x.startsWith("Maths (")).length, eng = items.filter((x) => x.startsWith("English (")).length;
    expect(maths / eng).toBeCloseTo(3, 0);
    expect(days.some((d) => d.kind === "rest")).toBe(true);
  });
  it("schedules spaced revision as .ics", () => {
    const d = revisionDates(new Date(2026, 0, 1), [1, 3, 7]);
    expect(d.map((x) => x.getDate())).toEqual([2, 4, 8]);
    const ics = revisionIcs([{ topic: "Polity, rights", date: d[0], round: 1 }], new Date(Date.UTC(2026, 0, 1)));
    expect(ics).toContain("DTSTART;VALUE=DATE:20260102");
    expect(ics).toContain("SUMMARY:Revise: Polity\\, rights (round 1)");
  });
});

describe("money calculators", () => {
  it("amortises with extra payments", () => {
    expect(payment(100000, 12, 12)).toBeCloseTo(8884.88, 1);
    const plain = amortise(1000000, 9, 240), fast = amortise(1000000, 9, 240, 5000);
    expect(plain.months).toBe(240);
    expect(fast.months).toBeLessThan(200);
    expect(fast.interest).toBeLessThan(plain.interest);
  });
  it("computes tiered commission", () => {
    expect(commission(750000, "0-200000: 3\n200000-500000: 5\n500000+: 8", true).total).toBe(6000 + 15000 + 20000);
    expect(commission(750000, "0-200000: 3\n500000+: 8", false).total).toBe(60000);
  });
});
