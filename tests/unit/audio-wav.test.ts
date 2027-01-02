import { describe, expect, it } from "vitest";
import { applyGain, concat, decodeWav, encodeWav, fade, formatTime, noise, normalize, parseTime, peak, remix, reverse, rms, slice, tone, trimSilence, waveformPeaks } from "@/engines/audio/wav";

const ramp = (n: number) => Float32Array.from({ length: n }, (_, i) => i / n - 0.5);

describe("audio wav engine", () => {
  it("round-trips 16, 24 and 32-bit WAV", () => {
    const a = { sampleRate: 8000, channels: [ramp(100), ramp(100).reverse()] };
    for (const bits of [16, 24, 32] as const) {
      const wav = encodeWav(a, bits);
      expect(String.fromCharCode(...wav.subarray(0, 4))).toBe("RIFF");
      expect(wav.length).toBe(44 + 100 * 2 * (bits / 8));
      const back = decodeWav(wav);
      expect(back.sampleRate).toBe(8000);
      expect(back.channels).toHaveLength(2);
      expect(Math.abs(back.channels[1][3] - a.channels[1][3])).toBeLessThan(bits === 16 ? 1e-4 : 1e-6);
    }
  });
  it("rejects non-WAV data", () => {
    expect(() => decodeWav(new Uint8Array(20))).toThrow(/Not a WAV/);
  });
  it("slices, fades, reverses and remixes", () => {
    const a = { sampleRate: 10, channels: [Float32Array.from([1, 1, 1, 1, 1, 1, 1, 1, 1, 1]), Float32Array.from({ length: 10 }, () => 0)] };
    expect(slice(a, 0.2, 0.5).channels[0]).toHaveLength(3);
    const f = fade({ sampleRate: 10, channels: [new Float32Array(10).fill(1)] }, 0.5, 0);
    expect(f.channels[0][0]).toBe(0);
    expect(f.channels[0][9]).toBe(1);
    expect(reverse({ sampleRate: 1, channels: [Float32Array.from([1, 2, 3])] }).channels[0][0]).toBe(3);
    expect(remix(a, "mono").channels[0][0]).toBeCloseTo(0.5);
    expect(remix(a, "swap").channels[0][0]).toBe(0);
    expect(remix({ sampleRate: 1, channels: [Float32Array.from([1])] }, "stereo").channels).toHaveLength(2);
  });
  it("normalises peak and clips gain", () => {
    const a = { sampleRate: 1, channels: [Float32Array.from([0.1, -0.25])] };
    normalize(a, 0);
    expect(peak(a)).toBeCloseTo(1);
    applyGain(a, 4);
    expect(peak(a)).toBe(1);
    expect(rms({ sampleRate: 1, channels: [Float32Array.from([1, -1])] })).toBe(1);
  });
  it("concatenates with a gap and spreads mono", () => {
    const m = { sampleRate: 4, channels: [Float32Array.from([1, 1])] };
    const s = { sampleRate: 4, channels: [Float32Array.from([2]), Float32Array.from([3])] };
    const c = concat([m, s], 0.5);
    expect(c.channels).toHaveLength(2);
    expect([...c.channels[1]]).toEqual([1, 1, 0, 0, 3]);
    expect(() => concat([m, { sampleRate: 8, channels: [new Float32Array(1)] }])).toThrow();
  });
  it("trims leading/trailing silence and shortens inner gaps", () => {
    const rate = 1000;
    const x = new Float32Array(3000);
    x.fill(0.5, 500, 1000);
    x.fill(0.5, 2000, 2500);
    const outer = trimSilence({ sampleRate: rate, channels: [x] });
    expect(outer.audio.channels[0].length).toBe(2000);
    const inner = trimSilence({ sampleRate: rate, channels: [x] }, { inner: true, keepGapSec: 0.2 });
    expect(inner.audio.channels[0].length).toBe(1200);
    expect(trimSilence({ sampleRate: rate, channels: [new Float32Array(100)] }).audio.channels[0].length).toBe(0);
  });
  it("generates tones and noise at the asked level", () => {
    const t = tone(1000, 0.1, { sampleRate: 8000, volume: 0.5 });
    expect(t.channels[0]).toHaveLength(800);
    expect(peak(t)).toBeCloseTo(0.5, 2);
    for (const k of ["white", "pink", "brown"] as const) expect(peak(noise(k, 0.5, { sampleRate: 8000, volume: 0.5, seed: 1 }))).toBeCloseTo(0.5, 2);
    expect(waveformPeaks(t, 10)).toHaveLength(10);
  });
  it("parses and formats times", () => {
    expect(parseTime("1:23.5")).toBe(83.5);
    expect(parseTime("1:02:03")).toBe(3723);
    expect(parseTime("90")).toBe(90);
    expect(parseTime("abc")).toBeNaN();
    expect(formatTime(83.5)).toBe("1:23.50");
    expect(formatTime(3723)).toBe("1:02:03");
  });
});
