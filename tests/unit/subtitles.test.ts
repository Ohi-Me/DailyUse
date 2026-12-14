import { describe, expect, it } from "vitest";
import { cleanCueText, detectFormat, mergeCues, parseSubs, parseTime, shiftCues, textToCues, writeSubs } from "@/engines/text/subtitles";

const SRT = "1\n00:00:01,000 --> 00:00:03,500\n<i>Hello</i> there.\n\n2\n00:00:04,000 --> 00:00:06,000\nJOHN: [door slams] Who's that?\n";

describe("subtitles", () => {
  it("parses times and formats", () => {
    expect(parseTime("01:02:03,456")).toBe(3723456);
    expect(parseTime("02:03.5")).toBe(123500);
    expect(detectFormat("WEBVTT\n\n00:01.000 --> 00:02.000\nhi")).toBe("vtt");
    expect(detectFormat("[00:12.00]Line")).toBe("lrc");
    expect(detectFormat("0:00:01.000,0:00:02.000\nhi")).toBe("sbv");
  });
  it("round-trips SRT through VTT, SBV and LRC", () => {
    const cues = parseSubs(SRT);
    expect(cues).toHaveLength(2);
    expect(cues[0]).toEqual({ start: 1000, end: 3500, text: "<i>Hello</i> there." });
    const vtt = writeSubs(cues, "vtt");
    expect(vtt.startsWith("WEBVTT\n\n00:00:01.000 --> 00:00:03.500")).toBe(true);
    expect(parseSubs(vtt)).toEqual(cues);
    expect(parseSubs(writeSubs(cues, "sbv"), "sbv")).toEqual(cues);
    expect(writeSubs(cues, "lrc").split("\n")[0]).toBe("[00:01.00]<i>Hello</i> there.");
    expect(parseSubs("[00:01.00]One\n[00:03.50]Two")[0]).toEqual({ start: 1000, end: 3500, text: "One" });
  });
  it("shifts, cleans and merges", () => {
    const cues = parseSubs(SRT);
    expect(shiftCues(cues, -1500)[0]).toMatchObject({ start: 0, end: 2000 });
    expect(shiftCues(cues, 0, 25, 23.976)[1].start).toBeCloseTo(4170.8, 0);
    expect(cleanCueText(cues[1].text, { tags: true, sounds: true, speakers: true, music: true, caps: false })).toBe("Who's that?");
    expect(cleanCueText("HELLO THERE. I AM HERE", { tags: false, sounds: false, speakers: false, music: false, caps: true })).toBe("Hello there. I am here");
    expect(mergeCues(cues, [{ start: 900, end: 3000, text: "Bonjour." }])[0].text).toBe("<i>Hello</i> there.\nBonjour.");
  });
  it("makes cues from text", () => {
    const c = textToCues("First sentence here. Second one!", 15);
    expect(c).toHaveLength(2);
    expect(c[0].start).toBe(0);
    expect(c[1].start).toBeGreaterThan(c[0].end);
  });
});
