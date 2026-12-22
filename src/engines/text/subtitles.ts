/** Subtitle parsing and writing: SRT, WebVTT, SBV (YouTube) and LRC (lyrics), plus timing shifts, cleaning,
 * bilingual merging and making cues from plain text. Times are in milliseconds. */

export interface Cue { start: number; end: number; text: string }
export type SubFormat = "srt" | "vtt" | "sbv" | "lrc";

const pad = (n: number, w = 2) => String(Math.trunc(n)).padStart(w, "0");
/** Parse 01:02:03,456 / 02:03.456 / 0:02:03.456 / [02:03.45] style times. */
export function parseTime(s: string): number {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?$/.exec(s.trim());
  if (!m) return NaN;
  const ms = m[4] ? Number(m[4].padEnd(3, "0")) : 0;
  return ((Number(m[1] ?? 0) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + ms;
}
export function formatTime(ms: number, fmt: SubFormat): string {
  ms = Math.max(0, Math.round(ms));
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  if (fmt === "srt") return `${pad(h)}:${pad(m)}:${pad(s)},${pad(r, 3)}`;
  if (fmt === "vtt") return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(r, 3)}`;
  if (fmt === "sbv") return `${h}:${pad(m)}:${pad(s)}.${pad(r, 3)}`;
  return `${pad(h * 60 + m)}:${pad(s)}.${pad(Math.floor(r / 10))}`;
}

export function detectFormat(src: string): SubFormat {
  const t = src.replace(/^﻿/, "").trimStart();
  if (/^WEBVTT/.test(t)) return "vtt";
  if (/^\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]/m.test(t) && !/-->/.test(t)) return "lrc";
  if (/^\d+:\d{2}:\d{2}\.\d{3},\d+:\d{2}:\d{2}\.\d{3}$/m.test(t)) return "sbv";
  return "srt";
}

export function parseSubs(src: string, format: SubFormat = detectFormat(src)): Cue[] {
  const text = src.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const cues: Cue[] = [];
  if (format === "lrc") {
    const lines: { t: number; text: string }[] = [];
    for (const line of text.split("\n")) {
      const tags = [...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
      if (!tags.length) continue;
      const body = line.replace(/\[[^\]]*\]/g, "").trim();
      for (const g of tags) lines.push({ t: (Number(g[1]) * 60 + Number(g[2])) * 1000 + (g[3] ? Number(g[3].padEnd(3, "0")) : 0), text: body });
    }
    lines.sort((a, b) => a.t - b.t);
    lines.forEach((l, i) => { if (l.text) cues.push({ start: l.t, end: lines[i + 1]?.t ?? l.t + 4000, text: l.text }); });
    return cues;
  }
  for (const block of text.split(/\n{2,}/)) {
    const lines = block.split("\n").filter((l, i) => i > 0 || l.trim());
    const ti = lines.findIndex((l) => (format === "sbv" ? /^\d+:\d{2}:\d{2}\.\d{3},/.test(l) : /-->/.test(l)));
    if (ti < 0) continue;
    const [a, b] = format === "sbv" ? lines[ti].split(",") : lines[ti].split("-->").map((x) => x.trim().split(/\s+/)[0]);
    const start = parseTime(a), end = parseTime(b);
    const body = lines.slice(ti + 1).join("\n").trim();
    if (Number.isFinite(start) && Number.isFinite(end) && body) cues.push({ start, end, text: body });
  }
  return cues;
}

export function writeSubs(cues: Cue[], format: SubFormat): string {
  if (format === "srt") return cues.map((c, i) => `${i + 1}\n${formatTime(c.start, "srt")} --> ${formatTime(c.end, "srt")}\n${c.text}`).join("\n\n") + "\n";
  if (format === "vtt") return `WEBVTT\n\n${cues.map((c) => `${formatTime(c.start, "vtt")} --> ${formatTime(c.end, "vtt")}\n${c.text}`).join("\n\n")}\n`;
  if (format === "sbv") return cues.map((c) => `${formatTime(c.start, "sbv")},${formatTime(c.end, "sbv")}\n${c.text}`).join("\n\n") + "\n";
  return cues.map((c) => `[${formatTime(c.start, "lrc")}]${c.text.replace(/\n/g, " ")}`).join("\n") + "\n";
}

/** Shift by offset ms, then optionally scale (for frame-rate changes: from fps → to fps). */
export function shiftCues(cues: Cue[], offsetMs: number, fromFps = 0, toFps = 0, fromMs = 0): Cue[] {
  const k = fromFps > 0 && toFps > 0 ? fromFps / toFps : 1;
  return cues.map((c) => c.start < fromMs ? c : { ...c, start: Math.max(0, c.start * k + offsetMs), end: Math.max(0, c.end * k + offsetMs) });
}

export interface CleanOptions { tags: boolean; sounds: boolean; speakers: boolean; music: boolean; caps: boolean }
export function cleanCueText(t: string, o: CleanOptions): string {
  let s = t;
  if (o.tags) s = s.replace(/<[^>]+>/g, "").replace(/\{\\[^}]*\}/g, "");
  if (o.sounds) s = s.replace(/\[[^\]]*\]|\([^)]*\)/g, "");
  if (o.music) s = s.replace(/[♪♫♬]+[^\n]*?[♪♫♬]+|[♪♫♬#]+/g, "");
  if (o.speakers) s = s.replace(/^(?:-\s*)?[A-Z][A-Z0-9 .'-]{1,30}:\s*/gm, (m) => (m.startsWith("-") ? "- " : ""));
  if (o.caps) s = s.split("\n").map((l) => (/[a-z]/.test(l) || !/[A-Z]{2}/.test(l) ? l : l.toLowerCase().replace(/(^|[.!?]\s+|^-\s*)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase()).replace(/\bi\b/g, "I"))).join("\n");
  return s.split("\n").map((l) => l.replace(/\s{2,}/g, " ").trim()).filter((l) => l && l !== "-").join("\n");
}

/** Pair each cue of A with the overlapping text of B (bilingual subtitles). */
export function mergeCues(a: Cue[], b: Cue[]): Cue[] {
  return a.map((c) => {
    const over = b.filter((d) => d.start < c.end && d.end > c.start).map((d) => d.text.replace(/\n/g, " "));
    return { ...c, text: over.length ? `${c.text}\n${over.join(" ")}` : c.text };
  });
}

/** Turn plain text into timed cues by reading speed (characters per second), splitting long sentences. */
export function textToCues(text: string, cps = 15, gapMs = 120, maxChars = 84, startMs = 0): Cue[] {
  const parts: string[] = [];
  for (const para of text.replace(/\r\n?/g, "\n").split(/\n+/).map((p) => p.trim()).filter(Boolean)) {
    const sentences = para.match(/[^.!?…]+[.!?…]*["”’)]?\s*/g) ?? [para];
    for (const sent of sentences.map((x) => x.trim()).filter(Boolean)) {
      if (sent.length <= maxChars) { parts.push(sent); continue; }
      let cur = "";
      for (const w of sent.split(/\s+/)) { if ((cur + " " + w).trim().length > maxChars && cur) { parts.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
      if (cur) parts.push(cur);
    }
  }
  let t = startMs;
  return parts.map((p) => {
    const dur = Math.min(7000, Math.max(1200, (p.length / cps) * 1000));
    const c = { start: t, end: t + dur, text: wrapTwo(p) };
    t += dur + gapMs;
    return c;
  });
}
/** Break a cue into at most two balanced lines at a space near the middle (if longer than 42 characters). */
export function wrapTwo(s: string, max = 42): string {
  if (s.length <= max) return s;
  const mid = s.length / 2;
  let best = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? s : `${s.slice(0, best)}\n${s.slice(best + 1)}`;
}
