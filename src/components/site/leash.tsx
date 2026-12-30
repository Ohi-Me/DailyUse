"use client";

import { useEffect, useRef, useState } from "react";

/** Where the file sits, in the picture's own units. */
const HOME = { x: 210, y: 262 };
/** The band gives less the further it is pulled, so the file can never get away. */
const REACH = 215;
const SAYS = ["Try to drag this file out.", "It came back.", "Still here.", "It never leaves your device."];

/** A file tied to its house. However hard it is pulled, it springs back: the site's promise, as a toy. */
export function Leash() {
  const svg = useRef<SVGSVGElement>(null);
  const file = useRef<SVGGElement>(null);
  const band = useRef<SVGPathElement>(null);
  const run = useRef({ x: 0, y: 0, vx: 0, vy: 0, held: false, frame: 0, sx: 0, sy: 0 });
  const [tries, setTries] = useState(0);

  function paint() {
    const { x, y } = run.current, d = Math.hypot(x, y);
    file.current?.setAttribute("transform", `translate(${HOME.x + x} ${HOME.y + y}) rotate(${Math.max(-22, Math.min(22, x * 0.09))})`);
    band.current?.setAttribute("d", `M${HOME.x} ${HOME.y + 40}Q${HOME.x + x * 0.4} ${HOME.y + y * 0.5 + Math.max(6, 60 - d * 0.4)} ${HOME.x + x} ${HOME.y + y}`);
    band.current?.setAttribute("stroke-width", String(Math.max(3, 8 - d * 0.024)));
  }
  function release() {
    const s = run.current;
    cancelAnimationFrame(s.frame);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      s.x = s.y = 0;
      return paint();
    }
    const tick = () => {
      s.vx = (s.vx - s.x * 0.16) * 0.84;
      s.vy = (s.vy - s.y * 0.16) * 0.84;
      s.x += s.vx;
      s.y += s.vy;
      const still = Math.hypot(s.x, s.y) < 0.4 && Math.hypot(s.vx, s.vy) < 0.4;
      if (still) s.x = s.y = 0;
      paint();
      if (!still) s.frame = requestAnimationFrame(tick);
    };
    s.frame = requestAnimationFrame(tick);
  }
  useEffect(() => {
    const s = run.current;
    return () => cancelAnimationFrame(s.frame);
  }, []);

  function pull(e: React.PointerEvent) {
    const s = run.current, box = svg.current?.getBoundingClientRect();
    if (!s.held || !box) return;
    const k = 580 / box.width, dx = (e.clientX - s.sx) * k, dy = (e.clientY - s.sy) * k, d = Math.hypot(dx, dy) || 1;
    const far = REACH * (1 - 1 / (d / REACH + 1)) * 1.45;
    s.x = (dx / d) * far;
    s.y = Math.min(30, (dy / d) * far);
    paint();
  }
  function letGo() {
    const s = run.current;
    if (!s.held) return;
    s.held = false;
    if (Math.hypot(s.x, s.y) > 25) setTries((n) => n + 1);
    release();
  }
  /** Keyboard and plain taps: the file is flung towards the cloud by itself. */
  function fling() {
    const s = run.current;
    if (Math.hypot(s.x, s.y) > 2) return;
    s.vx = 58;
    s.vy = -34;
    setTries((n) => n + 1);
    release();
  }

  return (
    <div className="leash">
      <svg ref={svg} viewBox="34 26 580 374" className="leash-art" aria-hidden="true">
        {/* Evening: a thin moon, a few stars and the hills, which run on past the picture on both sides. */}
        <path d="M86 58a21 21 0 1 0 24 29 24 24 0 0 1-24-29Z" fill="#ffe7ae" />
        <path
          d="M146 62h.01M58 132h.01M404 58h.01M384 118h.01M590 226h.01M446 206h.01M-70 70h.01M-150 190h.01M-260 110h.01M-380 220h.01M-470 60h.01M-590 160h.01M-720 90h.01M1300 80h.01M1390 200h.01M1500 120h.01M1640 60h.01"
          stroke="#8fc9b8"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M-1600 352c240-74 520-100 800-44s710 88 800 30 176-46 290-20 214-44 364-8c150 36 330 44 520-2s420-66 680-26 500 48 746 18v100H-1600Z" fill="#1a524b" />
        <path d="M-1600 356h4200v900h-4200Z" fill="#0f3733" />
        <g className="leash-cloud">
          <path d="M470 150a34 34 0 0 1 4-67 47 47 0 0 1 90-6 38 38 0 0 1 18 73Z" />
          <path d="m506 98 28 28m0-28-28 28" className="leash-no" />
        </g>
        {/* The house, with light from the upper left. */}
        <path d="M270 72h30v72h-30Z" fill="#e0a06a" />
        <path d="M288 72h12v72h-12Z" fill="#c4834f" />
        <path d="M264 62h42v13h-42Z" fill="#ffe7c4" />
        <path d="M92 172h236v184H92Z" fill="#ffe1b6" />
        <path d="M304 172h24v184h-24Z" fill="#f2c78d" />
        <path d="M92 184h236v12H92Z" fill="#e9b577" />
        <path d="M57 176 199 63q11-9 22 0l142 113c7 6 4 12-4 12H61c-8 0-11-6-4-12Z" fill="#ff7f5f" />
        <path d="M221 63l142 113c7 6 4 12-4 12h-46L205 60q8-4 16 3Z" fill="#e9623f" />
        <path d="M112 160q8 9 16 0m22-12q8 9 16 0m-28 24q8 9 16 0m70-4q8 9 16 0m22-16q8 9 16 0m18 18q8 9 16 0m-102-60q8 9 16 0" fill="none" stroke="#c94b2c" strokeWidth="3.5" strokeLinecap="round" opacity=".55" />
        <circle cx="210" cy="124" r="20" fill="#fff4de" />
        <circle cx="210" cy="124" r="14.5" fill="#ffc95c" />
        <path d="M210 109v30M195 124h30" stroke="#fff4de" strokeWidth="4" />
        {/* The room: a tall arched doorway with the lamp on. */}
        <path d="M112 334v-46c0-50 42-88 98-88s98 38 98 88v46Z" fill="#fff4de" />
        <path d="M122 334v-46c0-44 37-78 88-78s88 34 88 78v46Z" fill="#30356e" />
        <path d="M150 222v17" stroke="#c9cdf0" strokeWidth="2.5" />
        <path d="M150 250 128 330h70Z" fill="#ffd77f" opacity=".16" />
        <path d="M137 252c0-8 6-14 13-14s13 6 13 14Z" fill="#ffc02e" />
        <path d="M258 236h24v30h-24Z" fill="#ffc02e" />
        <path d="M262 240h16v22h-16Z" fill="#fff4de" />
        <path d="m263 258 5-7 4 4 3-3 2 6Z" fill="#3aa384" />
        <path d="M122 318h176v16H122Z" fill="#4c5297" />
        <ellipse cx="210" cy="322" rx="56" ry="7" fill="#ff9d86" />
        <path d="M104 334h212v11H104ZM90 345h240v11H90Z" fill="#fff4de" />
        <path d="M90 345h240v4H90Z" fill="#dcbf94" />
        {/* Plants on both sides. */}
        <g strokeLinecap="round">
          <path d="M66 334c-14-6-20-18-18-34 13 5 20 16 18 34ZM66 334c2-22 11-34 26-38 3 18-6 32-26 38Z" fill="#4db596" />
          <path d="M66 336c-6-16-5-30 3-42 8 13 7 28-3 42Z" fill="#83d3b6" />
          <path d="M52 332h28l-4 24H56Z" fill="#e9623f" />
          <path d="M50 330h32v7H50Z" fill="#ff7f5f" />
          <path d="M356 356c-12-2-18-12-14-23 3-8 10-11 16-9 3-12 21-14 27-2 10-3 19 5 18 15-1 9-7 16-17 19Z" fill="#3aa384" />
          <path d="M352 340q6-8 14-5M378 335q8-5 15 2" fill="none" stroke="#83d3b6" strokeWidth="3" />
        </g>
        <path ref={band} d={`M${HOME.x} ${HOME.y + 40}Q${HOME.x} ${HOME.y + 60} ${HOME.x} ${HOME.y}`} className="leash-band" strokeWidth="8" />
        <circle cx={HOME.x} cy={HOME.y + 44} r="9" className="leash-pin" />
        <g
          ref={file}
          transform={`translate(${HOME.x} ${HOME.y})`}
          className="leash-file"
          onPointerDown={(e) => {
            const s = run.current;
            cancelAnimationFrame(s.frame);
            Object.assign(s, { held: true, vx: 0, vy: 0, x: 0, y: 0, sx: e.clientX, sy: e.clientY });
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={pull}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        >
          <path d="M-30-46h42l24 24v62a6 6 0 0 1-6 6h-60a6 6 0 0 1-6-6v-80a6 6 0 0 1 6-6Z" fill="#fff" />
          <path d="M24-34 36-22v62a6 6 0 0 1-6 6H16C26 22 28-6 24-34Z" fill="#e9edfc" />
          <path d="M12-46v18a6 6 0 0 0 6 6h18Z" fill="#b9c6f2" />
          <ellipse cx="-19" cy="8" rx="6" ry="4" fill="#ff9d86" opacity=".6" />
          <ellipse cx="21" cy="8" rx="6" ry="4" fill="#ff9d86" opacity=".6" />
          <circle cx="-11" cy="-4" r="4.5" fill="#232544" />
          <circle cx="13" cy="-4" r="4.5" fill="#232544" />
          <path d="M-9 13q10 9 20 0" fill="none" stroke="#232544" strokeWidth="4" strokeLinecap="round" />
        </g>
      </svg>
      <p className="leash-say">
        <span aria-live="polite">{SAYS[Math.min(tries, SAYS.length - 1)]}</span>
        <button type="button" onClick={fling} className="leash-fling">
          {tries ? "Throw it again" : "Throw it"}
        </button>
      </p>
    </div>
  );
}
