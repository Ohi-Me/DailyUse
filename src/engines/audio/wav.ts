/**
 * Pure audio processing on planar Float32 channels (the shape Web Audio's AudioBuffer uses): WAV encode/decode,
 * trimming, fades, gain, normalising, reversing, channel mixing, silence detection, statistics, waveform peaks,
 * tones and noise. Decoding compressed formats (MP3, AAC, Ogg…) is left to the browser's decodeAudioData.
 */

export interface Pcm { sampleRate: number; channels: Float32Array[] }

export const duration = (a: Pcm) => (a.channels[0]?.length ?? 0) / a.sampleRate;

/** PCM → RIFF/WAVE. 16-bit integer (default), 24-bit integer or 32-bit float, channels interleaved. */
export function encodeWav(a: Pcm, bits: 16 | 24 | 32 = 16): Uint8Array {
  const ch = a.channels.length;
  const n = a.channels[0]?.length ?? 0;
  const bytes = bits / 8;
  const dataLen = n * ch * bytes;
  const out = new Uint8Array(44 + dataLen);
  const dv = new DataView(out.buffer);
  const str = (off: number, s: string) => [...s].forEach((c, i) => (out[off + i] = c.charCodeAt(0)));
  str(0, "RIFF");
  dv.setUint32(4, 36 + dataLen, true);
  str(8, "WAVE");
  str(12, "fmt ");
  dv.setUint32(16, 16, true);
  dv.setUint16(20, bits === 32 ? 3 : 1, true);
  dv.setUint16(22, ch, true);
  dv.setUint32(24, a.sampleRate, true);
  dv.setUint32(28, a.sampleRate * ch * bytes, true);
  dv.setUint16(32, ch * bytes, true);
  dv.setUint16(34, bits, true);
  str(36, "data");
  dv.setUint32(40, dataLen, true);
  let off = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < ch; c++) {
      const s = Math.max(-1, Math.min(1, a.channels[c][i] || 0));
      if (bits === 16) dv.setInt16(off, Math.round(s < 0 ? s * 0x8000 : s * 0x7fff), true);
      else if (bits === 24) {
        const v = Math.round(s < 0 ? s * 0x800000 : s * 0x7fffff);
        out[off] = v & 0xff; out[off + 1] = (v >> 8) & 0xff; out[off + 2] = (v >> 16) & 0xff;
      } else dv.setFloat32(off, s, true);
      off += bytes;
    }
  }
  return out;
}

/** Reads PCM WAV files (8/16/24/32-bit integer and 32/64-bit float), skipping unknown chunks. */
export function decodeWav(buf: Uint8Array): Pcm {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const tag = (off: number) => String.fromCharCode(buf[off], buf[off + 1], buf[off + 2], buf[off + 3]);
  if (buf.length < 12 || tag(0) !== "RIFF" || tag(8) !== "WAVE") throw new Error("Not a WAV file");
  let off = 12, fmt = 0, ch = 0, rate = 0, bits = 0;
  while (off + 8 <= buf.length) {
    const id = tag(off), size = dv.getUint32(off + 4, true);
    if (id === "fmt ") {
      fmt = dv.getUint16(off + 8, true); ch = dv.getUint16(off + 10, true); rate = dv.getUint32(off + 12, true); bits = dv.getUint16(off + 22, true);
      if (fmt === 0xfffe) fmt = dv.getUint16(off + 32, true);
    } else if (id === "data") {
      if (!ch || !rate) throw new Error("WAV header is missing");
      const bytes = bits / 8;
      const n = Math.floor(Math.min(size, buf.length - off - 8) / (bytes * ch));
      const channels = Array.from({ length: ch }, () => new Float32Array(n));
      let p = off + 8;
      for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++, p += bytes) {
        channels[c][i] =
          fmt === 3 ? (bits === 64 ? dv.getFloat64(p, true) : dv.getFloat32(p, true))
          : bits === 8 ? (buf[p] - 128) / 128
          : bits === 16 ? dv.getInt16(p, true) / 0x8000
          : bits === 24 ? (((buf[p] | (buf[p + 1] << 8) | (buf[p + 2] << 16)) << 8) >> 8) / 0x800000
          : dv.getInt32(p, true) / 0x80000000;
      }
      return { sampleRate: rate, channels };
    }
    off += 8 + size + (size & 1);
  }
  throw new Error("WAV has no audio data");
}

export function slice(a: Pcm, startSec: number, endSec: number): Pcm {
  const n = a.channels[0]?.length ?? 0;
  const s = Math.max(0, Math.min(n, Math.round(startSec * a.sampleRate)));
  const e = Math.max(s, Math.min(n, Math.round(endSec * a.sampleRate)));
  return { sampleRate: a.sampleRate, channels: a.channels.map((c) => c.slice(s, e)) };
}

/** Linear fade in and out over the given seconds, in place. */
export function fade(a: Pcm, inSec: number, outSec: number): Pcm {
  const n = a.channels[0]?.length ?? 0;
  const fi = Math.min(n, Math.round(inSec * a.sampleRate)), fo = Math.min(n, Math.round(outSec * a.sampleRate));
  for (const c of a.channels) {
    for (let i = 0; i < fi; i++) c[i] *= i / fi;
    for (let i = 0; i < fo; i++) c[n - 1 - i] *= i / fo;
  }
  return a;
}

export const dbToGain = (db: number) => 10 ** (db / 20);
export const gainToDb = (g: number) => (g > 0 ? 20 * Math.log10(g) : -Infinity);

export function applyGain(a: Pcm, gain: number): Pcm {
  for (const c of a.channels) for (let i = 0; i < c.length; i++) c[i] = Math.max(-1, Math.min(1, c[i] * gain));
  return a;
}

export function peak(a: Pcm): number {
  let p = 0;
  for (const c of a.channels) for (let i = 0; i < c.length; i++) p = Math.max(p, Math.abs(c[i]));
  return p;
}

export function rms(a: Pcm): number {
  let sum = 0, n = 0;
  for (const c of a.channels) { for (let i = 0; i < c.length; i++) sum += c[i] * c[i]; n += c.length; }
  return n ? Math.sqrt(sum / n) : 0;
}

/** Scales so the loudest sample reaches targetDb (e.g. -1 dBFS). Silent audio is returned unchanged. */
export function normalize(a: Pcm, targetDb = -1): Pcm {
  const p = peak(a);
  return p > 0 ? applyGain(a, dbToGain(targetDb) / p) : a;
}

export function reverse(a: Pcm): Pcm {
  for (const c of a.channels) c.reverse();
  return a;
}

/** Channel layouts: mono mix, left only, right only, swap, or duplicate mono to stereo. */
export function remix(a: Pcm, mode: "mono" | "left" | "right" | "swap" | "stereo"): Pcm {
  const [l, r = l] = a.channels;
  if (mode === "mono") {
    const m = new Float32Array(l.length);
    for (const c of a.channels) for (let i = 0; i < c.length; i++) m[i] += c[i] / a.channels.length;
    return { sampleRate: a.sampleRate, channels: [m] };
  }
  if (mode === "left") return { sampleRate: a.sampleRate, channels: [l.slice()] };
  if (mode === "right") return { sampleRate: a.sampleRate, channels: [r.slice()] };
  if (mode === "swap") return { sampleRate: a.sampleRate, channels: [r, l] };
  return { sampleRate: a.sampleRate, channels: a.channels.length === 1 ? [l, l.slice()] : a.channels };
}

/** Joins clips (same sample rate) with optional silence between; mono clips are spread to all channels. */
export function concat(clips: Pcm[], gapSec = 0): Pcm {
  if (!clips.length) throw new Error("Nothing to join");
  const rate = clips[0].sampleRate;
  const ch = Math.max(...clips.map((c) => c.channels.length));
  const gap = Math.round(gapSec * rate);
  const total = clips.reduce((s, c) => s + c.channels[0].length, 0) + gap * (clips.length - 1);
  const channels = Array.from({ length: ch }, () => new Float32Array(total));
  let at = 0;
  for (const c of clips) {
    if (c.sampleRate !== rate) throw new Error("All clips must share a sample rate");
    for (let k = 0; k < ch; k++) channels[k].set(c.channels[Math.min(k, c.channels.length - 1)], at);
    at += c.channels[0].length + gap;
  }
  return { sampleRate: rate, channels };
}

/**
 * Removes silence at the start and end, and optionally shortens silent gaps inside to at most keepGapSec.
 * Silence = 10 ms windows whose loudest sample is below thresholdDb.
 */
export function trimSilence(a: Pcm, o: { thresholdDb?: number; inner?: boolean; keepGapSec?: number } = {}): { audio: Pcm; removedSec: number } {
  const n = a.channels[0]?.length ?? 0;
  const win = Math.max(1, Math.round(0.01 * a.sampleRate));
  const thr = dbToGain(o.thresholdDb ?? -45);
  const mask: boolean[] = [];
  for (let s = 0; s < n; s += win) {
    let p = 0;
    for (const c of a.channels) for (let i = s; i < Math.min(n, s + win); i++) p = Math.max(p, Math.abs(c[i]));
    mask.push(p < thr);
  }
  const first = mask.indexOf(false);
  if (first < 0) return { audio: { sampleRate: a.sampleRate, channels: a.channels.map(() => new Float32Array(0)) }, removedSec: duration(a) };
  const last = mask.lastIndexOf(false);
  const keepGap = Math.round(((o.keepGapSec ?? 0.3) * a.sampleRate) / win);
  const keep: [number, number][] = [];
  let i = first;
  while (i <= last) {
    if (!o.inner || !mask[i]) { keep.push([i * win, Math.min(n, (i + 1) * win)]); i++; continue; }
    let j = i;
    while (j <= last && mask[j]) j++;
    const kept = Math.min(j - i, keepGap);
    const from = i + Math.floor((j - i - kept) / 2);
    if (kept) keep.push([from * win, Math.min(n, (from + kept) * win)]);
    i = j;
  }
  const total = keep.reduce((s, [x, y]) => s + (y - x), 0);
  const channels = a.channels.map((c) => {
    const out = new Float32Array(total);
    let at = 0;
    for (const [x, y] of keep) { out.set(c.subarray(x, y), at); at += y - x; }
    return out;
  });
  return { audio: { sampleRate: a.sampleRate, channels }, removedSec: (n - total) / a.sampleRate };
}

/** Min/max pairs for drawing a waveform `width` columns wide (mono mix). */
export function waveformPeaks(a: Pcm, width: number): [number, number][] {
  const n = a.channels[0]?.length ?? 0;
  const per = Math.max(1, n / width);
  return Array.from({ length: Math.min(width, n) }, (_, x) => {
    let lo = 0, hi = 0;
    for (let i = Math.floor(x * per); i < Math.min(n, Math.floor((x + 1) * per)); i++) {
      let v = 0;
      for (const c of a.channels) v += c[i];
      v /= a.channels.length;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    return [lo, hi];
  });
}

export type Wave = "sine" | "square" | "triangle" | "sawtooth";

/** A test tone, with a short fade at each end so it doesn't click. */
export function tone(freq: number, seconds: number, o: { wave?: Wave; sampleRate?: number; volume?: number } = {}): Pcm {
  const rate = o.sampleRate ?? 44100;
  const n = Math.round(seconds * rate);
  const vol = o.volume ?? 0.5;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const ph = ((i * freq) / rate) % 1;
    const v = o.wave === "square" ? (ph < 0.5 ? 1 : -1) : o.wave === "triangle" ? 1 - 4 * Math.abs(ph - 0.5) : o.wave === "sawtooth" ? 2 * ph - 1 : Math.sin(2 * Math.PI * ph);
    out[i] = v * vol;
  }
  return fade({ sampleRate: rate, channels: [out] }, Math.min(0.01, seconds / 4), Math.min(0.01, seconds / 4));
}

/** Deterministic PRNG (mulberry32) so noise is testable. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** White, pink (Paul Kellet's filter) or brown (integrated) noise, normalised to a peak of `volume`. */
export function noise(kind: "white" | "pink" | "brown", seconds: number, o: { sampleRate?: number; volume?: number; seed?: number } = {}): Pcm {
  const rate = o.sampleRate ?? 44100;
  const n = Math.round(seconds * rate);
  const rand = rng(o.seed ?? Date.now());
  const out = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < n; i++) {
    const w = rand() * 2 - 1;
    if (kind === "white") out[i] = w;
    else if (kind === "pink") {
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      out[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
      b6 = w * 0.115926;
    } else { last = (last + 0.02 * w) / 1.02; out[i] = last; }
  }
  const a = { sampleRate: rate, channels: [out] };
  fade(a, Math.min(0.05, seconds / 4), Math.min(0.05, seconds / 4));
  return normalize(a, gainToDb(o.volume ?? 0.5));
}

/** "1:23.5", "83.5" or "1:02:03" → seconds; NaN if malformed. */
export function parseTime(s: string): number {
  const t = s.trim();
  if (!/^\d+(:\d{1,2}){0,2}(\.\d+)?$/.test(t)) return NaN;
  return t.split(":").reduce((acc, part) => acc * 60 + Number(part), 0);
}

export function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = Math.round((s % 60) * 100) / 100;
  const rs = Number.isInteger(r) ? String(r).padStart(2, "0") : r.toFixed(2).padStart(5, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${rs}` : `${m}:${rs}`;
}
