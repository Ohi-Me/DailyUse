import { highlight } from "@/engines/text/highlight";
import { buildPeriods, resizeCells, subjectCounts, timetableCsv, timetableHtml } from "@/engines/text/timetable";
import { buildCron, romanToDevanagari, sshRsa, TEXT_CONFIGS_N7 } from "@/tool-ui/configs/text-11";
import { HINDI_NUMBERS, leaveLetter, resignationLetter, romajiToKana, TEXT_CONFIGS_N10 } from "@/tool-ui/configs/text-12";
import { CALC_CONFIGS_N11, moonPhase, sunTimes, tyreDiameter } from "@/tool-ui/configs/gap-calcs-2";
import { BLOOD_GROUPS, canGive, childGroups, TEXT_CONFIGS_N12, wishes } from "@/tool-ui/configs/text-13";
import { describe, expect, it } from "vitest";
import {
  branchName, buildQuery, cidrRange, compressIpv6, conventionalCommit, doubledWords, expandIpv6, parseGithubUrl, parseQuery, parseSubjects,
  passphrase, rangeToCidrs, redact, repeatedPhrases, requestSnippets, revisionDates, revisionIcs, smartQuotes, stripHtml, studyPlan, visualizeWhitespace,
} from "@/engines/text/gaps";
import { asciiArt, borderColor, chromaKey, duotone, posterize, vignette } from "@/engines/image/pixels";
import { convertDigits, jsonSchema, jsonToCode, listConvert, minifyHtml, optimizeSvg, parseAnyDate, signJwt } from "@/tool-ui/configs/text-10";
import { calcEvaluate } from "@/engines/calc/expr";
import { formatResult } from "@/tool-ui/tools/scientific-calculator";
import { brickCount, CALC_CONFIGS_N9, dateGap, impliedRate, leaveEncashment, lifeCover, noCostEmi } from "@/tool-ui/configs/gap-calcs";
import { ageOn, amortise, bpCategory, combinedTime, commission, examScore, gateScore, parseFlows, payment, pregnancyGain, rentVsBuy, upscWindow, xirr } from "@/tool-ui/configs/gap-calcs";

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

describe("batch N3 calculators", () => {
  it("scores negative marking and the guess break-even", () => {
    const r = examScore(52, 14, 4, 1);
    expect(r.score).toBe(194);
    expect(r.breakEven).toBeCloseTo(0.2);
    expect(examScore(60, 30, 2, 2 / 3).score).toBeCloseTo(100);
  });
  it("finds the UPSC age window on 1 August", () => {
    const d = (s: string) => new Date(`${s}T00:00:00Z`);
    expect(upscWindow(d("1993-08-02"), 32).last).toBe(2025);
    expect(upscWindow(d("1993-08-01"), 32).last).toBe(2024);
    expect(upscWindow(d("2004-08-01"), 32).first).toBe(2025);
    expect(upscWindow(d("2004-08-02"), 32).first).toBe(2026);
    expect(ageOn(d("2000-05-10"), d("2026-08-01"))).toEqual({ y: 26, m: 2, d: 22 });
  });
  it("computes the GATE score", () => {
    expect(gateScore(28, 28, 82)).toBe(350);
    expect(gateScore(82, 28, 82)).toBe(900);
    expect(gateScore(20, 28, 82)).toBeNull();
  });
  it("solves XIRR like Excel", () => {
    const f = parseFlows("2023-01-01, -10000\n01/01/2024, 11000");
    expect(f).toHaveLength(2);
    expect(xirr(f)!).toBeCloseTo(0.1, 3);
    expect(xirr([{ date: new Date(0), amount: -5 }])).toBeNull();
  });
  it("classifies blood pressure", () => {
    expect(bpCategory(118, 76).label).toBe("Normal");
    expect(bpCategory(128, 84).label).toContain("stage 1");
    expect(bpCategory(145, 85).label).toContain("stage 2");
    expect(bpCategory(190, 100).label).toContain("crisis");
  });
  it("gives pregnancy gain bands and combined work time", () => {
    expect(pregnancyGain(22, false).total).toEqual([11.5, 16]);
    expect(pregnancyGain(17, true).total).toBeNull();
    expect(combinedTime([12, 15, -20])).toBeCloseTo(10);
    expect(combinedTime([10, -5])).toBeNull();
  });
  it("simulates rent vs buy", () => {
    const r = rentVsBuy({ price: 1e6, downPct: 100, rate: 8, tenure: 10, rent: 0, rentUp: 0, appreciation: 0, invest: 0, maintPct: 0, years: 1, buyCostPct: 0 });
    expect(r.emi).toBe(0);
    expect(r.buyWealth).toBeCloseTo(1e6);
    expect(r.rentWealth).toBeCloseTo(1e6);
  });
});

describe("batch N4 filters and text helpers", () => {
  const px = (...rgba: number[]) => new Uint8ClampedArray(rgba);
  it("maps duotone and posterize", () => {
    expect([...duotone(px(0, 0, 0, 255, 255, 255, 255, 255), "#102030", "#f0e0d0")]).toEqual([16, 32, 48, 255, 240, 224, 208, 255]);
    expect([...posterize(px(100, 200, 30, 255), 2)].slice(0, 3)).toEqual([0, 255, 0]);
  });
  it("keys out a plain background", () => {
    const d = px(255, 255, 255, 255, 250, 250, 250, 255, 10, 10, 10, 255);
    expect(borderColor(d, 3, 1)).toMatch(/^#f/);
    expect(chromaKey(d, "#ffffff", 5, 0)).toBe(2);
    expect(d[3]).toBe(0);
    expect(d[11]).toBe(255);
  });
  it("leaves the centre alone in a vignette and draws ASCII", () => {
    const d = new Uint8ClampedArray(9 * 4).fill(200);
    vignette(d, 3, 3, 100, 50);
    expect(d[4 * 4]).toBe(200);
    expect(d[0]).toBeLessThan(200);
    const img = new Uint8ClampedArray(20 * 20 * 4);
    for (let i = 0; i < img.length; i += 4) { const x = (i / 4) % 20; img[i] = img[i + 1] = img[i + 2] = x < 10 ? 0 : 255; img[i + 3] = 255; }
    const art = asciiArt(img, 20, 20, 10, "@ ");
    expect(art.split("\n")[0]).toBe("@@@@@");
  });
  it("converts digits and lists", () => {
    expect(convertDigits("₹१,२५० and ৯৮", "western")).toEqual({ out: "₹1,250 and 98", changed: 6 });
    expect(convertDigits("2026", "devanagari").out).toBe("२०२६");
    const o = { mode: "sql", quote: "", sep: ", ", trim: true, unique: true, skipEmpty: true };
    expect(listConvert("a\nO'Neil\na\n", o)).toBe("('a', 'O''Neil')");
    expect(listConvert("x\ny", { ...o, mode: "json" })).toBe('["x", "y"]');
    expect(listConvert("[\"a\", 'b' ,c]", { ...o, mode: "split" })).toBe("a\nb\nc");
  });
});

describe("scientific calculator", () => {
  it("evaluates calculator-style input", () => {
    expect(calcEvaluate("2 × sin(30) + √(16)", true)).toBeCloseTo(5);
    expect(calcEvaluate("sin(π/6)", false)).toBeCloseTo(0.5);
    expect(calcEvaluate("asin(0.5)", true)).toBeCloseTo(30);
    expect(calcEvaluate("200 × 15%")).toBeCloseTo(30);
    expect(calcEvaluate("10 % 3")).toBe(1);
    expect(calcEvaluate("5! + (2+1)!")).toBe(126);
    expect(calcEvaluate("nCr(5,2) + nPr(5,2)")).toBe(30);
    expect(calcEvaluate("Ans × 2", false, 21)).toBe(42);
    expect(calcEvaluate("3²−2^3")).toBe(1);
    expect(() => calcEvaluate("√(−4)")).toThrow();
  });
  it("formats results", () => {
    expect(formatResult(0.1 + 0.2)).toBe("0.3");
    expect(formatResult(1 / 3)).toBe("0.333333333333");
    expect(formatResult(2 ** 70)).toMatch(/e\+21$/);
    expect(formatResult(Infinity)).toBe("∞");
  });
});

describe("batch N6", () => {
  it("computes leave encashment exemptions", () => {
    const base = { salary: 60000, days: 300, divisor: 30, retirement: true, govt: false, years: 20, avg10: 60000, limit: 2500000 };
    expect(leaveEncashment(base).amount).toBe(600000);
    expect(leaveEncashment(base).exempt).toBe(600000);
    expect(leaveEncashment({ ...base, years: 5 }).exempt).toBe(300000);
    expect(leaveEncashment({ ...base, retirement: false }).exempt).toBe(0);
  });
  it("values life cover", () => {
    const r = lifeCover({ income: 100, ownShare: 0, years: 1, growth: 0, ret: 0, liabilities: 50, assets: 20, existing: 10 });
    expect(r.pv).toBe(100);
    expect(r.need).toBe(120);
  });
  it("signs a JWT that matches the RFC 7515 style HS256 output", async () => {
    const t = await signJwt({ sub: "1234567890", name: "John Doe", iat: 1516239022 }, "your-256-bit-secret");
    expect(t).toBe("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c");
  });
  it("generates code and schema from JSON", () => {
    const j = '{"userId": 1, "tags": ["a"], "items": [{"sku": "x", "qty": 2}, {"sku": "y"}]}';
    const go = jsonToCode(j, "go", "Order");
    expect(go).toContain("type Order struct");
    expect(go).toContain("UserId int64 `json:\"userId\"`");
    expect(go).toContain("Qty int64 `json:\"qty,omitempty\"`");
    expect(jsonToCode(j, "pydantic", "Order")).toContain('user_id: int = Field(alias="userId")');
    const sc = jsonSchema(j) as { properties: Record<string, { type: string; items?: { required?: string[] } }> };
    expect(sc.properties.tags.type).toBe("array");
    expect(sc.properties.items.items?.required).toEqual(["sku"]);
  });
  it("cleans SVG and HTML", () => {
    const svg = optimizeSvg('<?xml version="1.0"?><!-- c --><svg xmlns="http://www.w3.org/2000/svg" inkscape:version="1"><path d="M 1.23456 2.5 L 3 4"/></svg>', { decimals: 2, removeTitle: false });
    expect(svg).toBe('<svg xmlns="http://www.w3.org/2000/svg"><path d="M1.23 2.5L3 4"/></svg>');
    expect(minifyHtml("<div>\n  <!-- x -->\n  <p> Hi  there </p>\n<pre>a  b</pre></div>", { comments: true })).toBe("<div><p> Hi there </p><pre>a  b</pre></div>");
  });
  it("parses many date formats", () => {
    expect(parseAnyDate("1766379000")!.getTime()).toBe(1766379000000);
    expect(parseAnyDate("22/12/2026")!.getDate()).toBe(22);
    expect(parseAnyDate("12/22/2026", false)!.getMonth()).toBe(11);
    expect(parseAnyDate("nope")).toBeNull();
  });
});

describe("batch N7", () => {
  const table = async (id: string, v: Record<string, string>) => (await TEXT_CONFIGS_N7[id].run("", v, "")).table!.rows;
  it("types Hindi phonetically", () => {
    expect(romanToDevanagari("namaste")).toBe("नमस्ते");
    expect(romanToDevanagari("mera")).toBe("मेरा");
    expect(romanToDevanagari("mera", false)).toBe("मेर");
    expect(romanToDevanagari("bhaarat")).toBe("भारत");
    expect(romanToDevanagari("kaise haiM|")).toBe("कैसे हैं।");
    expect(romanToDevanagari("kshamaa 12")).toBe("क्षमा 12");
  });
  it("has complete three-part rows in every sheet", async () => {
    for (const id of Object.keys(TEXT_CONFIGS_N7).filter((k) => /formulas|cheat-sheet|linux/.test(k))) {
      const rows = await table(id, {});
      expect(rows.length, id).toBeGreaterThan(20);
      expect(rows.every((r) => r.length === 3 && r.every(Boolean)), id).toBe(true);
      expect(await table(id, { q: "zzzz" }), id).toHaveLength(0);
    }
    expect((await table("language.irregular-verbs", {})).every((r) => r.length === 4 && r.every(Boolean))).toBe(true);
    expect((await table("language.irregular-verbs", { q: "went" }))[0].slice(0, 3)).toEqual(["go", "went", "gone"]);
  });
  it("keeps the ready-made regexes valid", async () => {
    const pats = (await table("developer.regex-cheat-sheet", { q: "ready-made" })).map((r) => [String(r[2]), new RegExp(String(r[1]))] as const);
    const find = (w: string) => pats.find(([m]) => m.includes(w))![1];
    expect(find("mobile").test("9876543210")).toBe(true);
    expect(find("mobile").test("1234567890")).toBe(false);
    expect(find("PAN").test("ABCDE1234F")).toBe(true);
    expect(find("IFSC").test("SBIN0001234")).toBe(true);
  });
  it("builds tables and ASCII rows", async () => {
    expect((await TEXT_CONFIGS_N7["education.multiplication-table"].run("", { from: "17", to: "17", n: "10" }, "")).output).toContain("17 × 9 = 153");
    expect(await table("developer.ascii-table", { q: "A" })).toEqual([["65", "0x41", "101", "1000001", "A"]]);
    expect((await table("education.trigonometry-table", { set: "all" }))[60]).toEqual(["60°", "0.8660", "0.5000", "1.7321"]);
  });
  it("writes an RSA key pair Node can read, with a matching SSH line", async () => {
    const { createPrivateKey, createPublicKey } = await import("node:crypto");
    const out = (await TEXT_CONFIGS_N7["developer.rsa-key-generator"].run("", { bits: "2048", comment: "me@pc" }, "")).output!;
    const [priv, pub, ssh] = out.trim().split("\n\n");
    const jwk = createPublicKey(pub).export({ format: "jwk" });
    expect(createPublicKey(createPrivateKey(priv)).export({ format: "jwk" })).toEqual(jwk);
    expect(ssh).toBe(sshRsa(jwk.n!, jwk.e!, "me@pc"));
    expect(ssh.startsWith("ssh-rsa AAAAB3NzaC1yc2EAAAADAQAB")).toBe(true);
  }, 20_000);
});

describe("batch N8", () => {
  const periods = buildPeriods({ start: "09:00", count: 3, minutes: 45, breakAfter: 2, breakMinutes: 15 });
  const t = { title: "A <b>", days: ["Mon", "Tue"], periods, cells: [["Maths\nR1", "=1+1"], ["Maths", ""], ["", ""], ["Art", ""]] };
  it("builds periods with a break and keeps subjects when they change", () => {
    expect(periods.map((p) => p.time)).toEqual(["09:00–09:45", "09:45–10:30", "10:30–10:45", "10:45–11:30"]);
    expect(periods[2].breakLabel).toBe("Break");
    const noBreak = buildPeriods({ start: "10:00", count: 3, minutes: 60, breakAfter: 2, breakMinutes: 0 });
    expect(resizeCells(t, ["Mon", "Wed"], noBreak)).toEqual([["Maths\nR1", ""], ["Maths", ""], ["Art", ""]]);
    expect(subjectCounts(t.cells)[0]).toEqual(["Maths", 2]);
  });
  it("escapes the printed page and spreadsheet formulas", () => {
    expect(timetableHtml(t)).toContain("<h1>A &lt;b&gt;</h1>");
    expect(timetableCsv(t)).toContain("'=1+1");
  });
  it("highlights without losing any text", () => {
    const src = 'const a = "x // y"; // note\n/* two\nlines */ call(42)\n# py\ncolor: #fff `a\nb`';
    const out = highlight(src);
    expect(out.map((l) => l.map((x) => x.text).join("")).join("\n")).toBe(src);
    const kind = (s: string) => out.flat().find((x) => x.text === s)?.kind;
    expect([kind("const"), kind('"x // y"'), kind("// note"), kind("lines */"), kind("call"), kind("42"), kind("# py")]).toEqual(["keyword", "string", "comment", "comment", "call", "number", "comment"]);
  });
  it("builds cron expressions", () => {
    expect(buildCron({ freq: "minutes", every: "5" })).toBe("*/5 * * * *");
    expect(buildCron({ freq: "hours", every: "2", time: "09:30" })).toBe("30 */2 * * *");
    expect(buildCron({ freq: "weekly", time: "18:05", dow: "0" })).toBe("5 18 * * 0");
    expect(buildCron({ freq: "monthly", time: "00:00", dom: "40" })).toBe("0 0 31 * *");
    expect(buildCron({ freq: "yearly", time: "09:00", dom: "15", month: "8" })).toBe("0 9 15 8 *");
  });
});

describe("batch N9", () => {
  const D = (s: string) => new Date(`${s}T00:00:00Z`);
  const stat = (id: string, v: Record<string, string>, label: RegExp) => CALC_CONFIGS_N9[id].compute(v)!.stats!.find((s) => label.test(s.label))!.value;
  it("counts 500 modular bricks per cubic metre", () => {
    const r = brickCount({ areaM2: 5, thickCm: 20, l: 19, w: 9, h: 9, waste: 0, sand: 6 });
    expect(r.wall).toBeCloseTo(1);
    expect(r.bricks).toBe(500);
    expect(r.mortar).toBeCloseTo(0.2305);
  });
  it("finds the real cost of a no-cost EMI", () => {
    const free = noCostEmi({ price: 12000, discount: 0, months: 12, rate: 0, fee: 0 });
    expect(free.extra).toBeCloseTo(0);
    expect(free.rate).toBeCloseTo(0, 4);
    const r = noCostEmi({ price: 60000, discount: 3000, months: 6, rate: 16, fee: 199 });
    expect(r.interest).toBeCloseTo(2703.35, 2);
    expect(r.extra).toBeCloseTo(r.interest * 0.18 + 234.82 + 3000, 2);
    expect(r.rate).toBeGreaterThan(16);
    expect(impliedRate(100000, 8884.88, 12)).toBeCloseTo(12, 2);
  });
  it("measures calendar gaps, including month ends and leap days", () => {
    expect(dateGap(D("1998-03-15"), D("2001-11-02"))).toEqual({ y: 3, m: 7, d: 18, days: 1328 });
    expect(dateGap(D("2024-03-01"), D("2024-01-31"))).toEqual({ y: 0, m: 1, d: 1, days: 30 });
    expect(dateGap(D("2020-02-29"), D("2021-02-28"))).toMatchObject({ y: 1, m: 0, d: 0 });
  });
  it("matches hand-worked values", () => {
    expect(stat("calculators.water-tank", { shape: "box", unit: "1", l: "2", w: "1", h: "1", people: "4", use: "135" }, /Capacity/)).toBe(2000);
    expect(stat("business.overtime-pay", { sal: "26000", days: "26", hrs: "8", ot: "20", x: "2" }, /^Overtime pay/)).toBe(5000);
    expect(stat("calculators.video-file-size", { min: "10", preset: "8", audio: "0", up: "0", limit: "0" }, /File size/)).toBe("600.0 MB");
    expect(stat("health.caffeine-cutoff", { bed: "22:00", cup: "17:00", mg: "100", cups: "1", hl: "5" }, /Still/)).toBe(50);
    expect(stat("health.caffeine-cutoff", { bed: "22:00", cup: "17:00", mg: "100", cups: "1", hl: "5" }, /finish by/)).toBe("12:00 pm");
    expect(stat("calculators.staircase", { rise: "300", riser: "17", tread: "27" }, /risers/)).toBe(18);
    expect(stat("education.reading-planner", { pages: "300", speed: "30", mins: "60", start: "2027-01-01", by: "" }, /finish on/)).toMatch(/10 Jan 2027/);
    expect(stat("health.sleep-debt", { log: "7, 7, 9", need: "8" }, /debt/)).toBe("1 hour");
  });
});

describe("batch N10", () => {
  const run = async (id: string, text = "", v: Record<string, string> = {}, second = "") => TEXT_CONFIGS_N10[id].run(text, v, second);
  it("has complete rows without repeats in every list", async () => {
    for (const [id, c] of Object.entries(TEXT_CONFIGS_N10)) {
      const rows = (await c.run("", {}, "")).table?.rows;
      if (!rows) continue;
      expect(rows.every((r) => r.length === rows[0].length && r.every((x) => x !== "" && x !== undefined)), id).toBe(true);
      expect(new Set(rows.map((r) => r.join("|"))).size, id).toBe(rows.length);
    }
    const places = (await run("education.indian-states-capitals")).table!.rows;
    expect([places.filter((r) => r[2] === "State").length, places.filter((r) => r[2] === "Union territory").length]).toEqual([28, 8]);
    expect((await run("education.greek-alphabet")).table!.rows).toHaveLength(24);
    expect((await run("education.si-prefixes")).table!.rows).toHaveLength(24);
  });
  it("counts to 100 in Hindi", () => {
    expect(HINDI_NUMBERS).toHaveLength(101);
    expect(new Set(HINDI_NUMBERS).size).toBe(101);
    expect([10, 25, 50, 75, 89, 99, 100].map((n) => HINDI_NUMBERS[n])).toEqual(["दस", "पच्चीस", "पचास", "पचहत्तर", "नवासी", "निन्यानवे", "सौ"]);
  });
  it("writes kana", () => {
    expect(romajiToKana("konnichiha")).toBe("こんにちは");
    expect(romajiToKana("gakkou")).toBe("がっこう");
    expect(romajiToKana("tōkyō")).toBe("とうきょう");
    expect(romajiToKana("shin'you zasshi matcha")).toBe("しんよう ざっし まっちゃ");
    expect(romajiToKana("ko-hi-", true)).toBe("コーヒー");
  });
  it("works out letter dates", async () => {
    expect(leaveLetter({ where: "office", from: "2027-01-04", to: "2027-01-06", reason: "sick" })).toContain("from 4 January 2027 to 6 January 2027 (3 days)");
    expect(leaveLetter({ where: "school", from: "2027-01-04", to: "2027-01-04" })).toContain("for this day");
    expect(resignationLetter({ date: "2026-12-22", notice: "30" })).toContain("last working day will be 21 January 2027");
    expect((await run("business.leave-application", "", { from: "2027-01-06", to: "2027-01-04" })).error).toBeTruthy();
  });
  it("checks palindromes, anagrams and acronyms", async () => {
    expect((await run("text.palindrome-anagram", "A man, a plan, a canal: Panama")).stats![0].value).toBe("Yes");
    expect((await run("text.palindrome-anagram", "listen", {}, "Silent")).stats![1].value).toBe("Yes");
    expect((await run("text.acronym-generator", "State Bank of India", { small: "skip", dots: "" })).output).toBe("SBI");
    expect((await run("text.acronym-generator", "State Bank of India", { small: "keep", dots: "." })).output).toBe("S.B.O.I.");
  });
});

describe("batch N11", () => {
  const D = (s: string) => new Date(`${s}T00:00:00Z`);
  const stat = (id: string, v: Record<string, string>, label: RegExp) => CALC_CONFIGS_N11[id].compute(v)!.stats!.find((s) => label.test(s.label))!.value;
  it("matches published sunrise and sunset times within 3 minutes", () => {
    const near = (got: number | null, h: number, m: number) => expect(Math.abs(got! - (h * 60 + m)), `${got} vs ${h}:${m}`).toBeLessThanOrEqual(3);
    const london = sunTimes(D("2024-06-21"), 51.5074, -0.1278, 1);
    near(london.rise, 4, 43); near(london.set, 21, 21);
    const equator = sunTimes(D("2024-03-20"), 0, 0, 0);
    expect(equator.set! - equator.rise!).toBeCloseTo(726.7, 0);
    expect(sunTimes(D("2024-06-21"), 69.65, 18.96, 2).polar).toBe("day");
    expect(sunTimes(D("2024-12-21"), 69.65, 18.96, 1).polar).toBe("night");
  });
  it("finds known full and new moons", () => {
    expect(moonPhase(new Date("2024-04-08T18:21:00Z")).name).toBe("New moon"); // total solar eclipse
    expect(moonPhase(new Date("2025-09-07T18:09:00Z")).name).toBe("Full moon"); // total lunar eclipse
    expect(moonPhase(new Date("2025-09-07T18:09:00Z")).lit).toBeGreaterThan(0.98);
    expect(moonPhase(new Date("2026-12-22T12:00:00Z")).name).toBe("Waxing gibbous"); // two days before the full moon
    expect(moonPhase(new Date("2025-09-10T12:00:00Z")).name).toBe("Waning gibbous");
  });
  it("reads tyre sizes", () => {
    expect(tyreDiameter("205/55 R16")).toBeCloseTo(631.9);
    expect(tyreDiameter("205/55ZR16")).toBeCloseTo(631.9);
    expect(tyreDiameter("big")).toBeNull();
  });
  it("applies the government retirement rule", () => {
    const at = (dob: string) => stat("date-time.retirement-date", { dob, age: "60", rule: "month" }, /Retirement date/);
    expect(at("1970-06-15")).toMatch(/30 Jun 2030/);
    expect(at("1970-06-01")).toMatch(/31 May 2030/);
    expect(at("1970-01-01")).toMatch(/31 Dec 2029/);
  });
  it("matches hand-worked values", () => {
    expect(stat("finance.credit-utilization", { limit: "200000", used: "80000", goal: "30" }, /Pay before/)).toBe(20000);
    expect(stat("finance.rental-yield", { price: "1000000", rent: "5000", vac: "0", cost: "10000" }, /Net/)).toBe(5);
    expect(stat("finance.education-loan", { p: "100000", r: "12", course: "12", grace: "0", n: "12", pay: "false" }, /when EMIs start/)).toBeCloseTo(112000);
    expect(stat("business.reorder-point", { sales: "10", lead: "5", max: "15", late: "8", stock: "200" }, /Reorder/)).toBe(120);
    expect(stat("business.online-seller-profit", { sp: "118", gst: "18", cost: "50", com: "10", fix: "0", ship: "0", pack: "0", ret: "0", rship: "0" }, /Average/)).toBeCloseTo(38.2);
    expect(stat("health.medicine-refill", { have: "30", dose: "1", times: "2", start: "2027-01-01", buf: "5", pack: "10", for: "30" }, /Last full/)).toMatch(/15 Jan 2027/);
    expect(stat("calculators.rainwater-harvesting", { area: "100", rain: "1000", c: "0.85", use: "500" }, /collect/)).toBe(85000);
    expect(stat("calculators.wallpaper", { per: "5.3", h: "2.4", rw: "53", rl: "10", rep: "0", price: "0" }, /Rolls/)).toBe(3);
    expect(stat("health.race-time-predictor", { d: "5", h: "0", m: "20", s: "0" }, /10 km/)).toBe("41:42");
  });
});

describe("batch N12", () => {
  it("has complete rows and unique first columns in every list", async () => {
    for (const [id, c] of Object.entries(TEXT_CONFIGS_N12)) {
      const rows = (await c.run("", {}, "")).table?.rows;
      if (!rows) continue;
      expect(rows.length, id).toBeGreaterThan(7);
      expect(rows.filter((r) => r.length !== 3 || r.some((x) => !x)), id).toEqual([]);
      expect(new Set(rows.map((r) => r[0])).size, id).toBe(rows.length);
    }
  });
  it("matches the red cell compatibility chart", () => {
    expect(BLOOD_GROUPS.filter((g) => canGive("O-", g))).toHaveLength(8);
    expect(BLOOD_GROUPS.filter((g) => canGive(g, "AB+"))).toHaveLength(8);
    expect(BLOOD_GROUPS.filter((g) => canGive(g, "O-"))).toEqual(["O-"]);
    expect(BLOOD_GROUPS.filter((g) => canGive("A-", g))).toEqual(["A-", "A+", "AB-", "AB+"]);
    expect(canGive("A+", "B+")).toBe(false);
  });
  it("works out a child's possible groups", () => {
    expect(childGroups("O-", "O-")).toEqual(["O-"]);
    expect(childGroups("AB-", "O-")).toEqual(["A-", "B-"]);
    expect(childGroups("AB+", "AB+")).toEqual(["A-", "A+", "B-", "B+", "AB-", "AB+"]);
    expect(childGroups("A+", "B+")).toHaveLength(8);
  });
  it("writes wishes with and without names", () => {
    for (const o of ["birthday", "wedding", "anniversary", "exam", "job", "baby", "thanks", "recovery", "condolence", "festival"]) {
      for (const w of [...wishes(o), ...wishes(o, "Asha", "Ravi")]) expect(w).not.toMatch(/[{}]|\s[,.!]|,[.!]/);
    }
    expect(wishes("birthday", "Asha", "Ravi")[0]).toMatch(/^Happy birthday, Asha!.*\n– Ravi$/);
  });
});
