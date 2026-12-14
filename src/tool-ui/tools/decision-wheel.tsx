"use client";

import { RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, SwitchRow } from "../parts/controls";
import { useStoredState } from "../parts/live";

const COLORS = ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#3b82f6", "#ef4444", "#8b5cf6", "#14b8a6", "#f97316", "#84cc16"];
const DEFAULT = "Pizza\nBiryani\nBurger\nDosa\nSalad\nNoodles";

/** Unbiased index in [0, n) from the browser's cryptographic RNG. */
function fairIndex(n: number): number {
  const lim = Math.floor(0x100000000 / n) * n;
  const a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= lim);
  return a[0] % n;
}

/** Spin-the-wheel picker. The winner is chosen fairly first; the animation only shows it. */
export default function DecisionWheel() {
  const [text, setText] = useStoredState<string>("decision-wheel", DEFAULT);
  const [removeWinner, setRemoveWinner] = useState(false);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const options = text.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 100);

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const S = c.width, r = S / 2 - 4, n = Math.max(1, options.length);
    g.clearRect(0, 0, S, S);
    g.save();
    g.translate(S / 2, S / 2);
    g.rotate(angle);
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 2 * Math.PI, a1 = ((i + 1) / n) * 2 * Math.PI;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r, a0, a1);
      g.fillStyle = options.length ? COLORS[i % COLORS.length] : "#ccc";
      if (options.length > 1 && i === n - 1 && n % COLORS.length === 1) g.fillStyle = COLORS[4];
      g.fill();
      g.strokeStyle = "#fff";
      g.lineWidth = 2;
      g.stroke();
      if (options[i]) {
        g.save();
        g.rotate((a0 + a1) / 2);
        g.fillStyle = "#fff";
        g.font = `600 ${n > 24 ? 22 : n > 12 ? 28 : 36}px system-ui, sans-serif`;
        g.textAlign = "right";
        g.textBaseline = "middle";
        const label = options[i].length > 16 ? `${options[i].slice(0, 15)}…` : options[i];
        g.fillText(label, r - 24, 0);
        g.restore();
      }
    }
    g.restore();
    g.beginPath();
    g.arc(S / 2, S / 2, 36, 0, 2 * Math.PI);
    g.fillStyle = "#fff";
    g.fill();
  }, [angle, options]);

  const spin = () => {
    if (options.length < 2 || spinning) return;
    const i = fairIndex(options.length);
    const n = options.length;
    // The pointer sits at the top (−90°). Land the middle of slice i under it, plus a few full turns.
    const sliceMid = ((i + 0.5) / n) * 2 * Math.PI;
    const jitter = ((fairIndex(1000) / 1000) - 0.5) * (2 * Math.PI / n) * 0.7;
    const target = -Math.PI / 2 - sliceMid - jitter;
    const start = angle;
    const end = target + 2 * Math.PI * (6 + Math.ceil((start - target) / (2 * Math.PI)));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ms = reduce ? 1 : 4200;
    const t0 = performance.now();
    setSpinning(true);
    setWinner(null);
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setAngle(start + (end - start) * (1 - Math.pow(1 - k, 4)));
      if (k < 1) requestAnimationFrame(step);
      else {
        setSpinning(false);
        setWinner(options[i]);
        if (removeWinner) setText(options.filter((_, j) => j !== i).join("\n"));
      }
    };
    requestAnimationFrame(step);
  };

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-full max-w-[420px]">
          <div aria-hidden="true" className="absolute top-0 left-1/2 z-10 -translate-x-1/2 -translate-y-1 border-x-[14px] border-t-[24px] border-x-transparent border-t-foreground" />
          <canvas ref={canvas} width={840} height={840} className="aspect-square w-full" role="img" aria-label={`Wheel with ${options.length} options`} />
        </div>
        <Button size="lg" onClick={spin} disabled={options.length < 2 || spinning} className="min-w-40"><RotateCw aria-hidden="true" /> {spinning ? "Spinning…" : "Spin"}</Button>
        <p aria-live="polite" className="min-h-8 text-center text-2xl font-semibold">{winner && <>🎉 {winner}</>}</p>
      </div>
      <div className="space-y-3">
        <Field label={`Options (${options.length})`} hint="One per line, up to 100.">
          {(id) => <textarea id={id} value={text} onChange={(e) => setText(e.target.value)} rows={12} className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />}
        </Field>
        <SwitchRow label="Remove the winner after each spin" checked={removeWinner} onChange={setRemoveWinner} />
        <p className="text-xs text-muted-foreground">The result is picked with your browser&apos;s secure random generator before the wheel moves, so every option has an equal chance.</p>
      </div>
    </div>
  );
}
