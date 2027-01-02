/**
 * Audio, video and GIF tools on the shared file template. The browser decodes media (decodeAudioData, <video>);
 * src/engines/audio/wav.ts does the sample maths and WAV output; gifenc (MIT) encodes GIFs.
 */
import type { Pcm } from "@/engines/audio/wav";
import { ToolError } from "@/engines/types";
import { formatBytes } from "@/lib/files";
import { num } from "../parts/fields";
import type { FileToolConfig } from "../templates/file-types";
import { fColor, fNum, fSelect, fSeg, fText, fToggle, showIf } from "./files-pdf";

const wav = () => import("@/engines/audio/wav");
const AUDIO = ["mp3", "wav", "ogg", "oga", "opus", "m4a", "aac", "flac", "weba", "webm", "mp4", "m4v", "mov", "3gp"];
const VIDEO = ["mp4", "webm", "mov", "m4v", "ogv", "mkv"];
const base = (f: File) => f.name.replace(/\.[^.]+$/, "") || "audio";

/** Decodes any audio (or a video's soundtrack) the browser can play into planar PCM. WAV is read directly. */
async function decodeAudio(f: File): Promise<Pcm> {
  const buf = await f.arrayBuffer();
  const { decodeWav } = await wav();
  if (/\.wav$/i.test(f.name)) { try { return decodeWav(new Uint8Array(buf)); } catch { /* fall through to the browser */ } }
  try {
    const ctx = new OfflineAudioContext(1, 1, 44100);
    const ab = await ctx.decodeAudioData(buf);
    return { sampleRate: ab.sampleRate, channels: Array.from({ length: ab.numberOfChannels }, (_, i) => ab.getChannelData(i).slice()) };
  } catch {
    throw new ToolError(`“${f.name}” couldn't be decoded`, "This browser can't read that audio format, or the file has no sound track.");
  }
}

/** Resamples and/or changes speed (and pitch, like a tape) through an OfflineAudioContext. */
async function render(a: Pcm, rate: number, speed = 1): Promise<Pcm> {
  const n = a.channels[0]?.length ?? 0;
  if (!n) return { sampleRate: rate, channels: a.channels };
  const len = Math.max(1, Math.ceil((n * rate) / a.sampleRate / speed));
  const ctx = new OfflineAudioContext(a.channels.length, len, rate);
  const b = ctx.createBuffer(a.channels.length, n, a.sampleRate);
  a.channels.forEach((c, i) => b.copyToChannel(c as Float32Array<ArrayBuffer>, i));
  const s = ctx.createBufferSource();
  s.buffer = b;
  s.playbackRate.value = speed;
  s.connect(ctx.destination);
  s.start();
  const out = await ctx.startRendering();
  return { sampleRate: rate, channels: Array.from({ length: out.numberOfChannels }, (_, i) => out.getChannelData(i).slice()) };
}

async function wavOut(a: Pcm, name: string, bits: 16 | 24 | 32 = 16) {
  const { encodeWav } = await wav();
  const data = encodeWav(a, bits);
  return { name: `${name}.wav`, blob: new Blob([data as BlobPart], { type: "audio/wav" }) };
}

const time = async (s: string | undefined, label: string, fallback: number) => {
  const { parseTime } = await wav();
  if (!s?.trim()) return fallback;
  const t = parseTime(s);
  if (Number.isNaN(t)) throw new ToolError(`${label} should look like 1:23 or 83.5`);
  return t;
};

const dur = async (a: Pcm) => { const w = await wav(); return w.formatTime(w.duration(a)); };

const toBlob = (c: HTMLCanvasElement, type: string, q = 0.9) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new ToolError("The browser couldn't encode the image"))), type, q));

/** Loads a video so frames can be drawn; the caller revokes it via the returned cleanup. */
async function openVideo(f: File) {
  const v = document.createElement("video");
  v.muted = true;
  v.preload = "auto";
  v.playsInline = true;
  const url = URL.createObjectURL(f);
  v.src = url;
  /** Resolves on the first of the events, or false after ms (so a stalled decoder never hangs the tool). */
  const wait = (events: string[], ms: number) => new Promise<boolean>((res) => {
    const off = () => { clearTimeout(timer); events.forEach((e) => v.removeEventListener(e, on)); };
    const on = () => { off(); res(true); };
    const timer = setTimeout(() => { off(); res(false); }, ms);
    events.forEach((e) => v.addEventListener(e, on));
  });
  const failed = () => new ToolError(`“${f.name}” couldn't be opened`, "This browser can't play that video format. MP4 (H.264) and WebM work everywhere.");
  const loaded = await Promise.race([wait(["loadeddata"], 20000), new Promise<boolean>((res) => { v.onerror = () => res(false); })]);
  if (!loaded) { URL.revokeObjectURL(url); throw failed(); }
  if (!v.videoWidth) { URL.revokeObjectURL(url); throw new ToolError("The file has no video track"); }
  // Browser-recorded WebM files often store no duration; seeking far past the end makes the browser work it out.
  if (!Number.isFinite(v.duration)) {
    const found = wait(["durationchange", "seeked"], 10000);
    v.currentTime = 1e7;
    await found;
    if (!Number.isFinite(v.duration)) v.currentTime = 0;
  }
  if (!Number.isFinite(v.duration) || v.duration <= 0) { URL.revokeObjectURL(url); throw new ToolError("The video's length couldn't be read", "Try re-saving it as MP4."); }
  const seek = async (t: number) => {
    const target = Math.min(Math.max(0, t), Math.max(0, v.duration - 0.001));
    if (Math.abs(v.currentTime - target) < 1e-4 && v.readyState >= 2) return;
    const done = wait(["seeked"], 10000);
    v.currentTime = target;
    if (!(await done)) throw new ToolError("The video stopped responding while seeking", "Try a shorter clip or re-save the video as MP4.");
  };
  return { v, seek, close: () => { v.removeAttribute("src"); v.load(); URL.revokeObjectURL(url); } };
}

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) throw new ToolError("Canvas isn't available in this browser");
  return { c, g };
};

async function gifFrames(frames: (g: CanvasRenderingContext2D, i: number) => Promise<void>, count: number, w: number, h: number, delayMs: number, loop: boolean, progress: (m: string) => void, signal: AbortSignal) {
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const gif = GIFEncoder();
  const { g } = canvas(w, h);
  for (let i = 0; i < count; i++) {
    if (signal.aborted) throw new ToolError("Cancelled");
    progress(`Frame ${i + 1} of ${count}`);
    await frames(g, i);
    const { data } = g.getImageData(0, 0, w, h);
    const palette = quantize(data, 256);
    gif.writeFrame(applyPalette(data, palette), w, h, { palette, delay: delayMs, repeat: loop ? 0 : -1 });
  }
  gif.finish();
  return new Blob([gif.bytes() as BlobPart], { type: "image/gif" });
}

const BITS = fSeg("bits", "Bit depth", [["16", "16-bit"], ["24", "24-bit"], ["32", "32-bit float"]]);
const bitsOf = (v: Record<string, string>) => (Number(v.bits) || 16) as 16 | 24 | 32;

export const FILE_CONFIGS_MEDIA: Record<string, FileToolConfig> = {
  "audio.convert-to-wav": {
    accept: AUDIO, multiple: true, perFile: true, maxSizeMB: 500, action: "Convert to WAV", inputLabel: "Choose audio files (MP3, M4A, OGG, FLAC…)",
    fields: [fSelect("rate", "Sample rate", [["keep", "Keep original"], ["44100", "44.1 kHz (CD)"], ["48000", "48 kHz (video)"], ["22050", "22.05 kHz"], ["16000", "16 kHz (speech)"], ["8000", "8 kHz (phone)"]]), fSeg("ch", "Channels", [["keep", "Keep"], ["mono", "Mono"], ["stereo", "Stereo"]]), BITS],
    run: async ([f], v) => {
      const w = await wav();
      let a = await decodeAudio(f);
      if (v.ch === "mono" || v.ch === "stereo") a = w.remix(a, v.ch);
      if (v.rate !== "keep") a = await render(a, Number(v.rate));
      return { files: [await wavOut(a, base(f), bitsOf(v))], stats: [{ label: "Length", value: await dur(a) }, { label: "Format", value: `${a.sampleRate / 1000} kHz · ${a.channels.length === 1 ? "mono" : "stereo"}` }] };
    },
  },
  "audio.trim": {
    accept: AUDIO, maxSizeMB: 500, action: "Trim audio", inputLabel: "Choose an audio file",
    fields: [fText("start", "Start (m:ss or seconds)", "0:00", "0:15"), fText("end", "End (blank = to the end)", "", "1:30"), fNum("fadeIn", "Fade in", "0", { min: 0, max: 30, step: 0.1, suffix: "s" }), fNum("fadeOut", "Fade out", "0", { min: 0, max: 30, step: 0.1, suffix: "s" }), BITS],
    hint: "Good for ringtones: pick a 20–30 second clip and add a short fade.",
    run: async ([f], v) => {
      const w = await wav();
      const a = await decodeAudio(f);
      const total = w.duration(a);
      const s = await time(v.start, "Start", 0), e = await time(v.end, "End", total);
      if (s >= total) throw new ToolError(`The audio is only ${w.formatTime(total)} long`);
      if (e <= s) throw new ToolError("End must be after start");
      const out = w.fade(w.slice(a, s, e), num(v.fadeIn) || 0, num(v.fadeOut) || 0);
      return { files: [await wavOut(out, `${base(f)}-trimmed`, bitsOf(v))], stats: [{ label: "Clip", value: `${w.formatTime(s)} → ${w.formatTime(Math.min(e, total))}` }, { label: "Length", value: await dur(out) }] };
    },
  },
  "audio.volume": {
    accept: AUDIO, multiple: true, perFile: true, maxSizeMB: 500, action: "Change volume", inputLabel: "Choose audio files",
    fields: [fNum("db", "Change by", "6", { min: -40, max: 30, step: 0.5, suffix: "dB", hint: "+6 dB is about twice as loud, -6 dB about half" }), BITS],
    run: async ([f], v) => {
      const w = await wav();
      const a = await decodeAudio(f);
      const db = num(v.db) || 0;
      const before = w.peak(a);
      w.applyGain(a, w.dbToGain(db));
      const clipped = before * w.dbToGain(db) > 1;
      return { files: [await wavOut(a, `${base(f)}-${db >= 0 ? "louder" : "quieter"}`, bitsOf(v))], stats: [{ label: "Change", value: `${db > 0 ? "+" : ""}${db} dB` }], note: clipped ? "Some peaks were clipped. Use Normalize Audio to make it as loud as possible without distortion." : undefined };
    },
  },
  "audio.normalize": {
    accept: AUDIO, multiple: true, perFile: true, maxSizeMB: 500, action: "Normalize", inputLabel: "Choose audio files",
    fields: [fNum("target", "Peak level", "-1", { min: -20, max: 0, step: 0.5, suffix: "dBFS" }), BITS],
    hint: "Makes quiet recordings as loud as possible without clipping, and evens out a set of files.",
    run: async ([f], v) => {
      const w = await wav();
      const a = await decodeAudio(f);
      const before = w.gainToDb(w.peak(a));
      if (!Number.isFinite(before)) throw new ToolError(`“${f.name}” is silent`);
      w.normalize(a, Math.min(0, num(v.target) || -1));
      return { files: [await wavOut(a, `${base(f)}-normalized`, bitsOf(v))], stats: [{ label: "Peak", value: `${before.toFixed(1)} → ${w.gainToDb(w.peak(a)).toFixed(1)} dBFS` }] };
    },
  },
  "audio.fade": {
    accept: AUDIO, maxSizeMB: 500, action: "Apply fade", inputLabel: "Choose an audio file",
    fields: [fNum("in", "Fade in", "2", { min: 0, max: 60, step: 0.1, suffix: "s" }), fNum("out", "Fade out", "3", { min: 0, max: 60, step: 0.1, suffix: "s" }), BITS],
    run: async ([f], v) => {
      const w = await wav();
      const a = await decodeAudio(f);
      const total = w.duration(a);
      const fi = Math.min(total, num(v.in) || 0), fo = Math.min(total, num(v.out) || 0);
      w.fade(a, fi, fo);
      return { files: [await wavOut(a, `${base(f)}-faded`, bitsOf(v))], stats: [{ label: "Fades", value: `${fi}s in · ${fo}s out` }, { label: "Length", value: w.formatTime(total) }] };
    },
  },
  "audio.reverse": {
    accept: AUDIO, maxSizeMB: 500, action: "Reverse", inputLabel: "Choose an audio file",
    run: async ([f]) => {
      const w = await wav();
      const a = w.reverse(await decodeAudio(f));
      return { files: [await wavOut(a, `${base(f)}-reversed`)], stats: [{ label: "Length", value: await dur(a) }] };
    },
  },
  "audio.merge": {
    accept: AUDIO, multiple: true, minFiles: 2, reorder: true, maxSizeMB: 500, action: "Join audio", inputLabel: "Choose audio files to join",
    fields: [fNum("gap", "Silence between clips", "0", { min: 0, max: 30, step: 0.1, suffix: "s" }), fNum("cross", "Fade each clip in/out", "0", { min: 0, max: 5, step: 0.1, suffix: "s" }), BITS],
    hint: "Clips are joined in the order listed; drag to reorder.",
    run: async (files, v, ctx) => {
      const w = await wav();
      const clips: Pcm[] = [];
      for (const [i, f] of files.entries()) {
        ctx.progress(`Decoding ${i + 1} of ${files.length}`);
        clips.push(await decodeAudio(f));
      }
      const rate = Math.max(...clips.map((c) => c.sampleRate));
      const same = await Promise.all(clips.map((c) => (c.sampleRate === rate ? c : render(c, rate))));
      const fd = num(v.cross) || 0;
      if (fd) same.forEach((c) => w.fade(c, fd, fd));
      const out = w.concat(same, num(v.gap) || 0);
      return { files: [await wavOut(out, "joined", bitsOf(v))], stats: [{ label: "Clips", value: String(files.length) }, { label: "Length", value: await dur(out) }] };
    },
  },
  "audio.channels": {
    accept: AUDIO, multiple: true, perFile: true, maxSizeMB: 500, action: "Convert channels", inputLabel: "Choose audio files",
    fields: [fSelect("mode", "Change to", [["mono", "Stereo → mono (mix both)"], ["left", "Keep left channel only"], ["right", "Keep right channel only"], ["swap", "Swap left and right"], ["stereo", "Mono → stereo"]])],
    run: async ([f], v) => {
      const w = await wav();
      const a = await decodeAudio(f);
      if (a.channels.length === 1 && v.mode !== "stereo") throw new ToolError(`“${f.name}” is already mono`, "Choose Mono → stereo to duplicate it to two channels.");
      const out = w.remix(a, v.mode as "mono");
      return { files: [await wavOut(out, `${base(f)}-${v.mode}`)], stats: [{ label: "Channels", value: `${a.channels.length} → ${out.channels.length}` }] };
    },
  },
  "audio.remove-silence": {
    accept: AUDIO, maxSizeMB: 500, action: "Remove silence", inputLabel: "Choose a recording",
    fields: [fNum("thr", "Silence threshold", "-45", { min: -80, max: -10, step: 1, suffix: "dB", hint: "Raise it (e.g. -35) for noisy recordings" }), fToggle("inner", "Also shorten pauses inside", "true"), showIf(fNum("keep", "Keep pauses up to", "0.4", { min: 0, max: 5, step: 0.1, suffix: "s" }), (v) => v.inner === "true"), BITS],
    run: async ([f], v) => {
      const w = await wav();
      const a = await decodeAudio(f);
      const { audio, removedSec } = w.trimSilence(a, { thresholdDb: num(v.thr) || -45, inner: v.inner === "true", keepGapSec: num(v.keep) || 0 });
      if (!audio.channels[0].length) throw new ToolError("The whole file is below the silence threshold", "Lower the threshold, e.g. to -60 dB.");
      return { files: [await wavOut(audio, `${base(f)}-tight`, bitsOf(v))], stats: [{ label: "Length", value: `${w.formatTime(w.duration(a))} → ${w.formatTime(w.duration(audio))}` }, { label: "Silence removed", value: `${removedSec.toFixed(1)} s` }] };
    },
  },
  "audio.speed": {
    accept: AUDIO, maxSizeMB: 500, action: "Change speed", inputLabel: "Choose an audio file",
    fields: [fNum("speed", "Speed", "1.25", { min: 0.25, max: 4, step: 0.05, suffix: "×" }), BITS],
    hint: "Works like a tape or record: faster also raises the pitch, slower lowers it (nightcore, slowed).",
    run: async ([f], v) => {
      const w = await wav();
      const a = await decodeAudio(f);
      const sp = Math.min(4, Math.max(0.25, num(v.speed) || 1));
      const out = await render(a, a.sampleRate, sp);
      return { files: [await wavOut(out, `${base(f)}-${sp}x`, bitsOf(v))], stats: [{ label: "Length", value: `${w.formatTime(w.duration(a))} → ${w.formatTime(w.duration(out))}` }, { label: "Pitch", value: `${sp >= 1 ? "+" : ""}${(12 * Math.log2(sp)).toFixed(1)} semitones` }] };
    },
  },
  "audio.info": {
    accept: AUDIO, multiple: true, maxSizeMB: 500, action: "Analyse", inputLabel: "Choose audio files",
    run: async (files, _v, ctx) => {
      const w = await wav();
      const lines: string[] = [];
      for (const [i, f] of files.entries()) {
        ctx.progress(`Analysing ${i + 1} of ${files.length}`);
        const a = await decodeAudio(f);
        const d = w.duration(a);
        const p = w.peak(a), r = w.rms(a);
        lines.push(`${f.name}\n  Length       ${w.formatTime(d)} (${d.toFixed(2)} s)\n  Sample rate  ${a.sampleRate.toLocaleString()} Hz (as decoded)\n  Channels     ${a.channels.length === 1 ? "1 (mono)" : a.channels.length === 2 ? "2 (stereo)" : a.channels.length}\n  File size    ${formatBytes(f.size)}\n  Bitrate      ~${d ? Math.round((f.size * 8) / d / 1000) : 0} kbps\n  Peak         ${w.gainToDb(p).toFixed(1)} dBFS${p >= 0.999 ? " (clipping likely)" : ""}\n  Loudness     ${w.gainToDb(r).toFixed(1)} dBFS RMS`);
      }
      return { text: lines.join("\n\n"), textName: "audio-info.txt", stats: [{ label: "Files", value: String(files.length) }] };
    },
  },
  "audio.waveform-image": {
    accept: AUDIO, maxSizeMB: 500, action: "Draw waveform", inputLabel: "Choose an audio file",
    fields: [fNum("w", "Width", "1600", { min: 200, max: 6000, step: 10, suffix: "px" }), fNum("h", "Height", "300", { min: 50, max: 2000, step: 10, suffix: "px" }), fColor("fg", "Wave colour", "#7c3aed"), fColor("bg", "Background", "#ffffff"), fToggle("transparent", "Transparent background"), fSeg("style", "Style", [["wave", "Waveform"], ["bars", "Bars"]])],
    hint: "For podcast artwork, video overlays and social posts.",
    run: async ([f], v) => {
      const w = await wav();
      const a = await decodeAudio(f);
      const W = Math.min(6000, Math.max(200, Math.round(num(v.w) || 1600))), H = Math.min(2000, Math.max(50, Math.round(num(v.h) || 300)));
      const { c, g } = canvas(W, H);
      if (v.transparent !== "true") { g.fillStyle = v.bg || "#fff"; g.fillRect(0, 0, W, H); }
      g.fillStyle = v.fg || "#7c3aed";
      const p = w.peak(a) || 1;
      if (v.style === "bars") {
        const bw = Math.max(2, Math.round(W / 120)), gap = Math.max(1, Math.round(bw / 2));
        const n = Math.floor(W / (bw + gap));
        w.waveformPeaks(a, n).forEach(([lo, hi], i) => {
          const amp = Math.max(2, ((Math.max(-lo, hi) / p) * H) / 1.05);
          g.beginPath();
          g.roundRect(i * (bw + gap), (H - amp) / 2, bw, amp, bw / 2);
          g.fill();
        });
      } else {
        w.waveformPeaks(a, W).forEach(([lo, hi], x) => {
          const y1 = H / 2 - (hi / p) * (H / 2) * 0.95, y2 = H / 2 - (lo / p) * (H / 2) * 0.95;
          g.fillRect(x, y1, 1, Math.max(1, y2 - y1));
        });
      }
      return { files: [{ name: `${base(f)}-waveform.png`, blob: await toBlob(c, "image/png") }], stats: [{ label: "Size", value: `${W} × ${H} px` }] };
    },
  },
  "audio.tone-generator": {
    accept: [], action: "Generate tone", inputLabel: "",
    fields: [fNum("freq", "Frequency", "440", { min: 1, max: 22000, step: 1, suffix: "Hz", hint: "440 Hz is the A above middle C" }), fSeg("wave", "Wave", [["sine", "Sine"], ["square", "Square"], ["triangle", "Triangle"], ["sawtooth", "Sawtooth"]]), fNum("sec", "Length", "5", { min: 0.1, max: 600, step: 0.1, suffix: "s" }), fNum("vol", "Volume", "50", { min: 1, max: 100, step: 1, suffix: "%" })],
    hint: "Test speakers and headphones, tune instruments or check hearing range. Start quietly.",
    run: async (_f, v) => {
      const w = await wav();
      const freq = Math.min(22000, Math.max(1, num(v.freq) || 440)), sec = Math.min(600, Math.max(0.1, num(v.sec) || 5));
      const a = w.tone(freq, sec, { wave: v.wave as "sine", volume: Math.min(100, Math.max(1, num(v.vol) || 50)) / 100 });
      return { files: [await wavOut(a, `tone-${freq}hz-${v.wave}`)], stats: [{ label: "Tone", value: `${freq} Hz ${v.wave}` }, { label: "Length", value: w.formatTime(sec) }] };
    },
  },
  "audio.noise-generator": {
    accept: [], action: "Generate noise", inputLabel: "",
    fields: [fSeg("kind", "Noise", [["pink", "Pink (rain-like)"], ["brown", "Brown (deep, waterfall)"], ["white", "White (static)"]]), fNum("min", "Length", "10", { min: 0.1, max: 60, step: 0.5, suffix: "min" }), fNum("vol", "Volume", "40", { min: 1, max: 100, step: 1, suffix: "%" })],
    hint: "For sleep, focus, masking office noise or calming a baby. 10 minutes is about 50 MB of WAV.",
    run: async (_f, v, ctx) => {
      const w = await wav();
      const min = Math.min(60, Math.max(0.1, num(v.min) || 10));
      ctx.progress("Generating");
      const a = w.noise(v.kind as "pink", min * 60, { volume: Math.min(100, Math.max(1, num(v.vol) || 40)) / 100, sampleRate: 22050 });
      return { files: [await wavOut(a, `${v.kind}-noise-${min}min`)], stats: [{ label: "Noise", value: `${v.kind} · ${w.formatTime(min * 60)}` }] };
    },
  },
  "video.extract-audio": {
    accept: VIDEO, maxSizeMB: 1024, action: "Extract audio", inputLabel: "Choose a video",
    fields: [fSeg("ch", "Channels", [["keep", "Keep"], ["mono", "Mono"]]), BITS],
    hint: "Saves the soundtrack as WAV. Convert it to MP3 elsewhere if you need a smaller file.",
    run: async ([f], v) => {
      const w = await wav();
      let a = await decodeAudio(f);
      if (v.ch === "mono") a = w.remix(a, "mono");
      return { files: [await wavOut(a, base(f), bitsOf(v))], stats: [{ label: "Length", value: await dur(a) }] };
    },
  },
  "video.to-gif": {
    accept: VIDEO, maxSizeMB: 1024, action: "Make GIF", inputLabel: "Choose a video",
    fields: [fText("start", "Start (m:ss or seconds)", "0", "0:05"), fNum("len", "Length", "4", { min: 0.5, max: 30, step: 0.5, suffix: "s" }), fNum("fps", "Frames per second", "10", { min: 1, max: 25, step: 1 }), fNum("width", "Width", "480", { min: 80, max: 1200, step: 10, suffix: "px" }), fToggle("loop", "Loop forever", "true")],
    hint: "Short clips (under 10 s) at 320–480 px make GIFs that share easily.",
    run: async ([f], v, ctx) => {
      const vid = await openVideo(f);
      try {
        const D = vid.v.duration;
        const s = await time(v.start, "Start", 0);
        if (s >= D) throw new ToolError(`The video is only ${D.toFixed(1)} s long`);
        const len = Math.min(30, Math.max(0.5, num(v.len) || 4), D - s);
        const fps = Math.min(25, Math.max(1, Math.round(num(v.fps) || 10)));
        const W = Math.min(1200, Math.max(80, Math.round(num(v.width) || 480)));
        const H = Math.max(2, Math.round((W * vid.v.videoHeight) / vid.v.videoWidth));
        const count = Math.max(1, Math.round(len * fps));
        const blob = await gifFrames(async (g, i) => { await vid.seek(s + i / fps); g.drawImage(vid.v, 0, 0, W, H); }, count, W, H, Math.round(1000 / fps), v.loop === "true", ctx.progress, ctx.signal);
        return { files: [{ name: `${base(f)}.gif`, blob }], stats: [{ label: "GIF", value: `${W} × ${H} px · ${count} frames` }, { label: "Size", value: formatBytes(blob.size) }] };
      } finally { vid.close(); }
    },
  },
  "video.frame-extractor": {
    accept: VIDEO, maxSizeMB: 1024, action: "Extract frames", inputLabel: "Choose a video",
    fields: [fSeg("by", "Take", [["every", "A frame every…"], ["count", "A number of frames"], ["at", "One frame at…"]]), showIf(fNum("every", "Every", "2", { min: 0.1, max: 600, step: 0.1, suffix: "s" }), (v) => v.by === "every"), showIf(fNum("count", "Frames", "12", { min: 1, max: 300, step: 1 }), (v) => v.by === "count"), showIf(fText("at", "Time (m:ss or seconds)", "0:01"), (v) => v.by === "at"), fSeg("fmt", "Format", [["image/jpeg", "JPG"], ["image/png", "PNG"], ["image/webp", "WebP"]])],
    hint: "Grab thumbnails or stills at full video resolution. At most 300 frames.",
    run: async ([f], v, ctx) => {
      const vid = await openVideo(f);
      try {
        const D = vid.v.duration;
        let times: number[];
        if (v.by === "at") { const t = await time(v.at, "Time", 0); if (t > D) throw new ToolError(`The video is only ${D.toFixed(1)} s long`); times = [t]; }
        else if (v.by === "count") { const n = Math.min(300, Math.max(1, Math.round(num(v.count) || 12))); times = Array.from({ length: n }, (_, i) => (D * (i + 0.5)) / n); }
        else { const step = Math.max(0.1, num(v.every) || 2); const n = Math.floor(D / step) + 1; if (n > 300) throw new ToolError(`That makes ${n} frames`, "Choose a longer interval (at most 300 frames)."); times = Array.from({ length: n }, (_, i) => i * step); }
        const { c, g } = canvas(vid.v.videoWidth, vid.v.videoHeight);
        const ext = v.fmt === "image/png" ? "png" : v.fmt === "image/webp" ? "webp" : "jpg";
        const { formatTime } = await wav();
        const out = [];
        for (const [i, t] of times.entries()) {
          if (ctx.signal.aborted) throw new ToolError("Cancelled");
          ctx.progress(`Frame ${i + 1} of ${times.length}`);
          await vid.seek(t);
          g.drawImage(vid.v, 0, 0);
          out.push({ name: `${base(f)}-${String(i + 1).padStart(3, "0")}-${formatTime(t).replace(/[:.]/g, "-")}.${ext}`, blob: await toBlob(c, v.fmt || "image/jpeg", 0.92) });
        }
        return { files: out, stats: [{ label: "Frames", value: String(out.length) }, { label: "Resolution", value: `${c.width} × ${c.height}` }] };
      } finally { vid.close(); }
    },
  },
  "video.contact-sheet": {
    accept: VIDEO, maxSizeMB: 1024, action: "Make contact sheet", inputLabel: "Choose a video",
    fields: [fNum("cols", "Columns", "4", { min: 1, max: 10, step: 1 }), fNum("rows", "Rows", "4", { min: 1, max: 20, step: 1 }), fNum("width", "Sheet width", "1600", { min: 400, max: 4000, step: 10, suffix: "px" }), fToggle("stamp", "Show timestamps", "true")],
    hint: "One image with evenly spaced thumbnails: a quick preview of a whole video.",
    run: async ([f], v, ctx) => {
      const vid = await openVideo(f);
      try {
        const { formatTime } = await wav();
        const cols = Math.min(10, Math.max(1, Math.round(num(v.cols) || 4))), rows = Math.min(20, Math.max(1, Math.round(num(v.rows) || 4)));
        const W = Math.min(4000, Math.max(400, Math.round(num(v.width) || 1600)));
        const pad = 8, head = 48;
        const tw = Math.floor((W - pad * (cols + 1)) / cols), th = Math.round((tw * vid.v.videoHeight) / vid.v.videoWidth);
        const H = head + rows * (th + pad) + pad;
        const { c, g } = canvas(W, H);
        g.fillStyle = "#111";
        g.fillRect(0, 0, W, H);
        g.fillStyle = "#fff";
        g.font = "600 18px system-ui, sans-serif";
        g.fillText(f.name.slice(0, 80), pad, 22);
        g.font = "14px system-ui, sans-serif";
        g.fillStyle = "#bbb";
        g.fillText(`${formatTime(vid.v.duration)} · ${vid.v.videoWidth} × ${vid.v.videoHeight} · ${formatBytes(f.size)}`, pad, 40);
        const n = cols * rows;
        for (let i = 0; i < n; i++) {
          if (ctx.signal.aborted) throw new ToolError("Cancelled");
          ctx.progress(`Frame ${i + 1} of ${n}`);
          const t = (vid.v.duration * (i + 0.5)) / n;
          await vid.seek(t);
          const x = pad + (i % cols) * (tw + pad), y = head + pad + Math.floor(i / cols) * (th + pad);
          g.drawImage(vid.v, x, y, tw, th);
          if (v.stamp === "true") {
            const label = formatTime(Math.floor(t));
            g.font = "600 13px system-ui, sans-serif";
            const lw = g.measureText(label).width + 10;
            g.fillStyle = "rgba(0,0,0,.65)";
            g.fillRect(x + tw - lw - 4, y + th - 22, lw, 18);
            g.fillStyle = "#fff";
            g.fillText(label, x + tw - lw + 1, y + th - 8);
          }
        }
        return { files: [{ name: `${base(f)}-contact-sheet.jpg`, blob: await toBlob(c, "image/jpeg", 0.9) }], stats: [{ label: "Sheet", value: `${W} × ${H} px · ${n} frames` }] };
      } finally { vid.close(); }
    },
  },
  "video.info": {
    accept: VIDEO, multiple: true, maxSizeMB: 8192, action: "Read details", inputLabel: "Choose videos",
    run: async (files) => {
      const { formatTime } = await wav();
      const lines: string[] = [];
      for (const f of files) {
        const vid = await openVideo(f);
        try {
          const { videoWidth: w, videoHeight: h, duration: d } = vid.v;
          const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
          const k = gcd(w, h);
          const label = h >= 2160 ? "4K" : h >= 1440 ? "1440p" : h >= 1080 ? "1080p (Full HD)" : h >= 720 ? "720p (HD)" : h >= 480 ? "480p (SD)" : `${h}p`;
          lines.push(`${f.name}\n  Resolution  ${w} × ${h} (${label}${h > w ? ", portrait" : ""})\n  Aspect      ${w / k}:${h / k}\n  Length      ${formatTime(d)} (${d.toFixed(2)} s)\n  File size   ${formatBytes(f.size)}\n  Bitrate     ~${d ? ((f.size * 8) / d / 1e6).toFixed(2) : 0} Mbps\n  Type        ${f.type || f.name.split(".").pop()}`);
        } finally { vid.close(); }
      }
      return { text: lines.join("\n\n"), textName: "video-info.txt", stats: [{ label: "Videos", value: String(files.length) }] };
    },
  },
  "image.gif-maker": {
    accept: ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif"], multiple: true, minFiles: 2, reorder: true, maxSizeMB: 50, action: "Make GIF", inputLabel: "Choose images (in order)",
    fields: [fNum("delay", "Time per frame", "0.5", { min: 0.02, max: 10, step: 0.01, suffix: "s" }), fNum("width", "Width", "480", { min: 50, max: 1200, step: 10, suffix: "px" }), fSeg("fit", "Different sizes", [["contain", "Fit inside"], ["cover", "Fill & crop"]]), fColor("bg", "Background", "#ffffff"), fToggle("loop", "Loop forever", "true")],
    hint: "The first image sets the shape. Drag to reorder frames.",
    run: async (files, v, ctx) => {
      const bitmaps: ImageBitmap[] = [];
      try {
        for (const f of files) {
          try { bitmaps.push(await createImageBitmap(f)); } catch { throw new ToolError(`“${f.name}” couldn't be read as an image`); }
        }
        const W = Math.min(1200, Math.max(50, Math.round(num(v.width) || 480)));
        const H = Math.max(2, Math.round((W * bitmaps[0].height) / bitmaps[0].width));
        const blob = await gifFrames(async (g, i) => {
          const b = bitmaps[i];
          g.fillStyle = v.bg || "#fff";
          g.fillRect(0, 0, W, H);
          const s = v.fit === "cover" ? Math.max(W / b.width, H / b.height) : Math.min(W / b.width, H / b.height);
          g.drawImage(b, (W - b.width * s) / 2, (H - b.height * s) / 2, b.width * s, b.height * s);
        }, bitmaps.length, W, H, Math.round(Math.max(0.02, num(v.delay) || 0.5) * 1000), v.loop === "true", ctx.progress, ctx.signal);
        return { files: [{ name: "animation.gif", blob }], stats: [{ label: "GIF", value: `${W} × ${H} px · ${bitmaps.length} frames` }, { label: "Size", value: formatBytes(blob.size) }] };
      } finally { bitmaps.forEach((b) => b.close()); }
    },
  },
};
