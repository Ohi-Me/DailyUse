import { describe, expect, it } from "vitest";
import { AUDIENCES, clockText, greetingAt, phaseAt, skyBody, SLOT_TOOLS, slotAt } from "@/lib/day";
import { readPendingFiles, setPendingFiles } from "@/lib/pending-files";
import { toolsForFiles } from "@/lib/search/client";
import { instantAnswer } from "@/lib/search/instant";
import { isIconName } from "@/registry/icons";
import { tools } from "@/registry";

describe("home page day window", () => {
  it("puts the sun at the horizon at six, at the top at noon, and swaps to the moon", () => {
    expect(skyBody(360)).toMatchObject({ body: "sun", x: 0 });
    expect(skyBody(720)).toMatchObject({ body: "sun", x: 0.5, y: 1 });
    expect(skyBody(1080)).toMatchObject({ body: "moon", x: 0 });
    expect(skyBody(0)).toMatchObject({ body: "moon", x: 0.5, y: 1 });
    expect(skyBody(359).x).toBeCloseTo(1, 1);
  });
  it("names every part of the day", () => {
    expect([300, 480, 1020, 1200, 0].map(phaseAt)).toEqual(["dawn", "day", "dusk", "night", "night"]);
    expect([400, 600, 1100, 1300, 100].map(slotAt)).toEqual(["morning", "work", "evening", "night", "night"]);
    expect([400, 800, 1100, 60].map(greetingAt)).toEqual(["Good morning", "Good afternoon", "Good evening", "Up late"]);
    expect([0, 725, 1439].map(clockText)).toEqual(["12:00 am", "12:05 pm", "11:59 pm"]);
  });
  it("only points at live tools and real icons", () => {
    const live = new Set(tools.map((t) => t.slug));
    const used = [...Object.values(SLOT_TOOLS), ...AUDIENCES].flatMap((g) => g.slugs);
    expect(used.filter((s) => !live.has(s))).toEqual([]);
    expect(AUDIENCES.filter((a) => !isIconName(a.icon)).map((a) => a.icon)).toEqual([]);
    for (const a of AUDIENCES.slice(1)) expect(new Set(a.slugs).size, a.id).toBe(8);
  });
});

describe("instant answers in search", () => {
  it.each([
    ["18% of 2499", "449.82"], ["20% off 1,500", "1200"], ["1200 + 5%", "1260"], ["1000 - 10%", "900"],
    ["12*8", "96"], ["(4+6)/4 =", "2.5"], ["12 x 12", "144"], ["1,00,000 / 4", "25000"], ["0.1+0.2", "0.3"],
  ])("%s", (q, a) => expect(instantAnswer(q)?.copy).toBe(a));
  it.each(["photo to 50kb", "2026-12-22", "22/12/2026", "98765-43210", "50", "12th maths", "1/0", "", "-", "5+"])("ignores %j", (q) =>
    expect(instantAnswer(q)).toBeNull());
});

describe("files dropped on the home page", () => {
  const file = (name: string) => new File(["x"], name);
  it("finds tools that open every dropped file", () => {
    for (const [name, slug] of [["a.pdf", "merge-pdf"], ["b.JPG", "compress-image"], ["c.docx", "word-to-pdf"]]) {
      expect(toolsForFiles([file(name)]).map((r) => r.doc.slug), name).toContain(slug);
    }
    expect(toolsForFiles([file("a.pdf")], "rotate")[0].doc.slug).toBe("rotate-pdf");
    expect(toolsForFiles([file("a.pdf"), file("b.xyz")])).toEqual([]);
  });
  it("hands them over once, then forgets them", () => {
    setPendingFiles([file("a.pdf")], 0);
    expect(readPendingFiles(5_000)).toHaveLength(1);
    expect(readPendingFiles(6_000)).toHaveLength(1);
    expect(readPendingFiles(9_000)).toEqual([]);
    setPendingFiles([file("a.pdf")], 0);
    expect(readPendingFiles(31_000)).toEqual([]);
  });
});
