"use client";

import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { highlight, type TokenKind } from "@/engines/text/highlight";
import { Field, NativeSelect, SwitchRow } from "../parts/controls";

const SAMPLE = 'function greet(name) {\n  // Say hello politely\n  const time = new Date().getHours();\n  return time < 12 ? `Good morning, ${name}` : "Hello, " + name;\n}';
const THEMES: Record<string, { label: string; bg: string; fg: string; line: string } & Record<TokenKind, string>> = {
  night: { label: "Night", bg: "#1e1e2e", fg: "#cdd6f4", line: "#6c7086", plain: "#cdd6f4", keyword: "#cba6f7", string: "#a6e3a1", number: "#fab387", comment: "#7f849c", call: "#89b4fa" },
  ocean: { label: "Ocean", bg: "#0f2433", fg: "#d6e6f0", line: "#4d6b80", plain: "#d6e6f0", keyword: "#5cc8ff", string: "#9be7a0", number: "#ffc46b", comment: "#6d8ba0", call: "#f2a6ff" },
  paper: { label: "Paper (light)", bg: "#ffffff", fg: "#24292f", line: "#9aa2ab", plain: "#24292f", keyword: "#a0246e", string: "#0a5c2e", number: "#8a4600", comment: "#6b737c", call: "#1f4fb8" },
};
const BACKDROPS: Record<string, { label: string; stops: string[] | null }> = {
  violet: { label: "Violet", stops: ["#7c3aed", "#ec4899"] },
  sunset: { label: "Sunset", stops: ["#f97316", "#facc15"] },
  teal: { label: "Teal", stops: ["#0ea5e9", "#10b981"] },
  slate: { label: "Slate", stops: ["#334155", "#0f172a"] },
  none: { label: "Transparent", stops: null },
};

function draw(canvas: HTMLCanvasElement, o: { code: string; theme: string; backdrop: string; size: number; pad: number; numbers: boolean; title: string }) {
  const ctx = canvas.getContext("2d")!, t = THEMES[o.theme], scale = 2;
  const font = `${o.size}px ui-monospace, "Cascadia Code", Menlo, Consolas, "Courier New", monospace`, lh = Math.round(o.size * 1.6);
  const lines = highlight(o.code.replace(/\t/g, "  ").replace(/\s+$/, "") || " ");
  ctx.font = font;
  const gutter = o.numbers ? ctx.measureText(String(lines.length)).width + o.size * 1.5 : 0;
  const widest = Math.max(ctx.measureText(o.title).width + 140, ...lines.map((l) => ctx.measureText(l.map((x) => x.text).join("")).width));
  const inner = 24, bar = 44, w = Math.ceil(widest + gutter + inner * 2), h = bar + lines.length * lh + inner;
  const W = w + o.pad * 2, H = h + o.pad * 2;
  if (W * scale > 16000 || H * scale > 16000) return false;
  canvas.width = W * scale; canvas.height = H * scale;
  ctx.scale(scale, scale);
  const stops = BACKDROPS[o.backdrop].stops;
  if (stops) { const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, stops[0]); g.addColorStop(1, stops[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  ctx.save();
  if (o.pad >= 16) { ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 24 * scale; ctx.shadowOffsetY = 8 * scale; }
  ctx.fillStyle = t.bg; ctx.beginPath(); ctx.roundRect(o.pad, o.pad, w, h, 12); ctx.fill();
  ctx.restore();
  ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(o.pad + 24 + i * 20, o.pad + 22, 6, 0, Math.PI * 2); ctx.fill(); });
  ctx.font = font; ctx.textBaseline = "middle";
  if (o.title) { ctx.fillStyle = t.line; ctx.textAlign = "center"; ctx.fillText(o.title, o.pad + w / 2, o.pad + 22); }
  lines.forEach((tokens, i) => {
    const y = o.pad + bar + i * lh + lh / 2;
    if (o.numbers) { ctx.textAlign = "right"; ctx.fillStyle = t.line; ctx.fillText(String(i + 1), o.pad + inner + gutter - o.size * 1.5, y); }
    ctx.textAlign = "left";
    let x = o.pad + inner + gutter;
    for (const tok of tokens) { ctx.fillStyle = t[tok.kind]; ctx.fillText(tok.text, x, y); x += ctx.measureText(tok.text).width; }
  });
  return true;
}

/** Turns code into a shareable PNG with colours, a window frame and a backdrop, drawn on a canvas. */
export default function CodeToImage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [code, setCode] = useState(SAMPLE);
  const [title, setTitle] = useState("greet.js");
  const [theme, setTheme] = useState("night");
  const [backdrop, setBackdrop] = useState("violet");
  const [size, setSize] = useState("16");
  const [pad, setPad] = useState("48");
  const [numbers, setNumbers] = useState(true);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    if (canvas.current) setOk(draw(canvas.current, { code, theme, backdrop, size: Number(size), pad: Number(pad), numbers, title: title.trim() }));
  }, [code, theme, backdrop, size, pad, numbers, title]);

  const blob = () => new Promise<Blob>((res, rej) => canvas.current!.toBlob((b) => (b ? res(b) : rej(new Error("no image"))), "image/png"));
  const download = async () => {
    const url = URL.createObjectURL(await blob()), a = document.createElement("a");
    a.href = url; a.download = `${(title.trim() || "code").replace(/[^\w.-]+/g, "-")}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const copy = async () => {
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob() })]); toast.success("Image copied"); }
    catch { toast.error("Your browser blocked copying images. Use Download instead."); }
  };
  const pick = (label: string, value: string, set: (v: string) => void, options: [string, string][]) => (
    <Field label={label}>{(id) => <NativeSelect id={id} value={value} onChange={(e) => set(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</NativeSelect>}</Field>
  );

  return (
    <div className="space-y-5">
      <Field label="Code">{(id) => <Textarea id={id} rows={8} spellCheck={false} className="font-mono text-sm" value={code} onChange={(e) => setCode(e.target.value)} />}</Field>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Field label="Title">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        {pick("Theme", theme, setTheme, Object.entries(THEMES).map(([k, v]) => [k, v.label]))}
        {pick("Backdrop", backdrop, setBackdrop, Object.entries(BACKDROPS).map(([k, v]) => [k, v.label]))}
        {pick("Text size", size, setSize, [["14", "Small"], ["16", "Medium"], ["20", "Large"], ["26", "Extra large"]])}
        {pick("Space around", pad, setPad, [["0", "None"], ["24", "Small"], ["48", "Medium"], ["80", "Large"]])}
      </div>
      <SwitchRow label="Line numbers" checked={numbers} onChange={setNumbers} />
      {!ok && <p role="alert" className="text-sm text-destructive">That is too much code for one image. Use a smaller text size or fewer lines.</p>}
      <div className="overflow-auto rounded-xl border bg-muted/40 p-3"><canvas ref={canvas} role="img" aria-label="Preview of the code image" className="mx-auto h-auto max-w-full" /></div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={download} disabled={!ok}><Download aria-hidden="true" /> Download PNG</Button>
        <Button variant="outline" onClick={copy} disabled={!ok}>Copy image</Button>
      </div>
    </div>
  );
}
