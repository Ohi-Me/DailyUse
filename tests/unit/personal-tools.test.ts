import { describe, expect, it } from "vitest";
import {
  answerStats, coverLetter, coverLetterHtml, cycleStats, dayPhase, directiveHint, EMPTY_COVER, keywords, missingKeywords,
  parsePeriodBackup, periodCsv, practiceSummary, resumeChecks, resumeHtml, resumeText, SAMPLE_RESUME, EMPTY_RESUME, FRESHER_ORDER,
} from "@/engines/text/personal";

describe("answer writing", () => {
  it("counts words against the limit", () => {
    const a = answerStats("one two three", 150);
    expect(a.words).toBe(3);
    expect(a.status).toBe("short");
    const long = answerStats(Array(170).fill("word").join(" "), 150);
    expect(long.percent).toBe(113);
    expect(long.status).toBe("long");
    expect(answerStats(Array(150).fill("w").join(" "), 150).status).toBe("good");
  });
  it("finds directive words and key terms", () => {
    expect(directiveHint("Critically analyse the role of women")?.word).toBe("Critically analyse");
    expect(directiveHint("What will you do and why?")?.word).toBe("Case study");
    expect(keywords("Examine the causes of urban flooding in Indian cities")).toEqual(["causes", "urban", "flooding", "cities"]);
    const s = answerStats("Urban floods happen because drains are blocked.\n\nCities grew fast.\n\nThus planning matters.", 150, "Examine the causes of urban flooding in cities");
    expect(s.covered).toContain("urban");
    expect(s.covered).toContain("flooding");
    expect(s.missing).toContain("causes");
    expect(s.paragraphs).toBe(3);
  });
  it("summarises practice history", () => {
    const today = new Date(2026, 11, 21, 10);
    const rec = (date: string, words: number, seconds: number, selfScore?: number) => ({ id: date, date, paper: "GS1", question: "q", answer: "", words, limit: 150, seconds, allowed: 420, selfScore });
    const s = practiceSummary([rec("2026-12-21T09:00", 150, 400, 6), rec("2026-12-20T09:00", 200, 500, 4), rec("2026-12-18T09:00", 140, 300)], today);
    expect(s).toEqual({ total: 3, onTime: 2, withinLimit: 2, streak: 2, avgScore: 5 });
  });
});

describe("resume", () => {
  it("renders a printable, escaped page", () => {
    const html = resumeHtml({ ...SAMPLE_RESUME, name: "A <b>" }, "modern", "#336699");
    expect(html).toContain("A &lt;b&gt;");
    expect(html).toContain("<h2>Experience</h2>");
    expect(html).toContain("<li>Mentored 2 interns; both joined full time</li>");
    expect(html.indexOf("<h2>Experience</h2>")).toBeLessThan(html.indexOf("<h2>Education</h2>"));
    const fresher = resumeHtml({ ...SAMPLE_RESUME, order: FRESHER_ORDER });
    expect(fresher.indexOf("<h2>Education</h2>")).toBeLessThan(fresher.indexOf("<h2>Experience</h2>"));
    expect(resumeHtml(EMPTY_RESUME)).not.toContain("<h2>");
  });
  it("gives a plain-text version", () => {
    const t = resumeText(SAMPLE_RESUME);
    expect(t.split("\n")[0]).toBe("Ananya Rao");
    expect(t).toContain("EXPERIENCE\nSoftware Engineer, Example Payments Pvt Ltd, Bengaluru (Jul 2022 – Present)");
  });
  it("checks common problems", () => {
    expect(resumeChecks(SAMPLE_RESUME)).toEqual([]);
    const bad = resumeChecks({ ...EMPTY_RESUME, email: "x", experience: [{ role: "Dev", org: "X", start: "", end: "", bullets: "Responsible for testing\nWorked on UI\nHelped team" }] });
    expect(bad.some((m) => m.includes("weak phrase"))).toBe(true);
    expect(bad.some((m) => m.includes("no numbers"))).toBe(true);
    expect(bad.some((m) => m.includes("valid email"))).toBe(true);
  });
  it("lists job keywords missing from the resume", () => {
    const m = missingKeywords(SAMPLE_RESUME, "We need Kafka, Kafka streams, Go and Terraform. Kubernetes is a plus.");
    expect(m[0]).toBe("kafka");
    expect(m).toContain("terraform");
    expect(m).not.toContain("kubernetes");
  });
});

describe("cover letter", () => {
  const base = { ...EMPTY_COVER, name: "Ravi Kumar", company: "Acme", role: "Data Analyst", manager: "Ms. Sharma", skills: "SQL, Python, Power BI", achievements: "Built a sales dashboard used by 40 managers\nCut report time by 6 hours a week", whyCompany: "its focus on rural credit", years: "2", currentRole: "a business analyst" };
  it("builds a formal letter", () => {
    const l = coverLetter(base);
    expect(l.startsWith("Dear Ms. Sharma,")).toBe(true);
    expect(l).toContain("position of Data Analyst at Acme");
    expect(l).toContain("2 years of experience as a business analyst, with strong skills in SQL, Python and Power BI");
    expect(l).toContain("• Cut report time by 6 hours a week");
    expect(l).toContain("because of its focus on rural credit.");
    expect(l.endsWith("Yours sincerely,\nRavi Kumar")).toBe(true);
  });
  it("handles fresher and warm tone, and prints", () => {
    const l = coverLetter({ ...base, stage: "fresher", tone: "warm", manager: "", currentRole: "B.Tech CSE, 2026" });
    expect(l.startsWith("Dear Hiring Manager,")).toBe(true);
    expect(l).toContain("As a recent graduate (B.Tech CSE, 2026)");
    expect(l).toContain("Warm regards,");
    expect(coverLetterHtml({ ...base, date: "2026-12-21" })).toContain("21 December 2026");
  });
});

describe("period tracker", () => {
  const e = [{ start: "2026-09-01", end: "2026-09-05" }, { start: "2026-09-29", end: "2026-10-03" }, { start: "2026-10-28", end: "2026-11-01" }, { start: "2026-11-26", end: "2026-11-30" }];
  it("averages cycles and predicts", () => {
    const s = cycleStats(e, "2026-12-05");
    expect(s.cycles).toEqual([28, 29, 29]);
    expect(s.average).toBe(29);
    expect(s.periodLength).toBe(5);
    expect(s.regular).toBe(true);
    expect(s.cycleDay).toBe(10);
    expect(s.next[0]).toEqual({ start: "2026-12-25", ovulation: "2026-12-11", fertileFrom: "2026-12-06", fertileTo: "2026-12-12" });
    expect(s.late).toBe(0);
  });
  it("flags late periods and skips implausible gaps", () => {
    const s = cycleStats([...e, { start: "2026-04-01" }], "2027-01-05");
    expect(s.cycles).toEqual([28, 29, 29]);
    expect(s.late).toBe(11);
    expect(s.notes.some((n) => n.includes("left out"))).toBe(true);
    expect(s.notes.some((n) => n.includes("later than predicted"))).toBe(true);
  });
  it("uses the fallback with one entry, colours days", () => {
    const s = cycleStats([{ start: "2026-12-01" }], "2026-12-03");
    expect(s.average).toBeNull();
    expect(s.next[0].start).toBe("2026-12-29");
    expect(dayPhase("2026-12-02", [{ start: "2026-12-01" }], s)).toBe("period");
    expect(dayPhase("2026-12-15", [{ start: "2026-12-01" }], s)).toBe("ovulation");
    expect(dayPhase("2026-12-30", [{ start: "2026-12-01" }], s)).toBe("predicted");
  });
  it("exports and re-imports", () => {
    expect(periodCsv([{ start: "2026-12-01", end: "2026-12-04", flow: "heavy", symptoms: ["cramps"], note: 'a "b"' }])).toBe('Start,End,Length (days),Flow,Symptoms,Note\n2026-12-01,2026-12-04,4,heavy,"cramps","a ""b"""');
    expect(parsePeriodBackup('{"entries":[{"start":"2026-12-01","flow":"x"},{"start":"bad"}]}')).toEqual([{ start: "2026-12-01", end: undefined, flow: undefined, symptoms: undefined, note: undefined }]);
    expect(() => parsePeriodBackup("{}")).toThrow();
  });
});
