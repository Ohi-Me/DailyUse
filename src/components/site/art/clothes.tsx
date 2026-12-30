/** What the people in the portraits wear, and the hair and beards that more than one of them has. */
import { useId } from "react";
import type { Paint, Tone } from "@/lib/look";
import { Both, GOLD, GOLD_DARK, Line } from "./parts";

/* ------------------------------------------------------------------ clothes */
export const SHOULDERS = {
  woman: "M9.5 64c0-7.6 5.2-11.4 13.2-12.9 2-.4 3.8-1.1 4.9-2.3h8.8c1.1 1.2 2.9 1.9 4.9 2.3 8 1.5 13.2 5.3 13.2 12.9Z",
  man: "M6 64c0-8.2 5.6-12.2 14.8-13.7 2.5-.4 4.5-1.2 5.6-2.6h11.2c1.1 1.4 3.1 2.2 5.6 2.6C52.4 51.8 58 55.8 58 64Z",
  kid: "M13 64c0-6.6 4.6-10 11.4-11.4 1.7-.4 3.1-.9 3.9-1.8h7.4c.8.9 2.2 1.4 3.9 1.8C46.4 54 51 57.4 51 64Z",
};
export const Torso = ({ of, fill }: { of: keyof typeof SHOULDERS; fill: string }) => <path d={SHOULDERS[of]} fill={fill} />;

/** Sleeves separated from the body by two soft seams. */
export const Arms = ({ of, c }: { of: keyof typeof SHOULDERS; c: string }) => (
  <Both>
    <Line d={of === "kid" ? "M20.5 64c0-2.5-.4-4.6-1.3-6.3" : of === "man" ? "M16.2 64c0-3.2-.4-5.8-1.4-7.9" : "M17.8 64c0-3-.4-5.4-1.3-7.4"} c={c} w={1} />
  </Both>
);

/** Round neck: skin above, a band below. */
export const RoundNeck = ({ p, y = 0, w = 0, band }: { p: Paint; y?: number; w?: number; band?: string }) => (
  <g transform={`translate(0 ${y})`}>
    <path d={`M${26.6 - w} 46.9v.9c.3 3.9 2.3 6 ${5.4 + w} 6s${5.1 + w}-2.1 ${5.4 + w}-6v-.9Z`} fill={p.skin.base} />
    <Line d={`M${26.3 - w} 48.3c.4 3.9 2.4 6 ${5.7 + w} 6s${5.3 + w}-2.1 ${5.7 + w}-6`} c={band ?? p.wear.dark} w={1.7} />
  </g>
);

/** Shirt collar with two points, and skin in its opening. */
export const Collar = ({ p, y = 0 }: { p: Paint; y?: number }) => (
  <g transform={`translate(0 ${y})`}>
    <path d="M26.2 46.8h11.6L32 53.2Z" fill={p.skin.base} />
    <path d="M26.3 46.3 32 52.4l5.7-6.1 3.9 3.9-5.3 6.7L32 52.4l-4.3 4.5-5.3-6.7Z" fill="#fff" />
    <path d="m32 52.4-4.3 4.5.5 1.2L32 54.2l3.8 3.9.5-1.2Z" fill="#d9dbe6" />
  </g>
);

/** School tie, over the collar. */
export const Tie = ({ c, dark }: { c: string; dark: string }) => (
  <>
    <path d="M30.6 58.2h2.8L34.8 64h-5.6Z" fill={c} />
    <path d="M30 55.3h4l.6 1.5-1.2 1.9h-2.8l-1.2-1.9Z" fill={dark} />
  </>
);

/** Two white stripes that stop at the edge of the shirt. */
export function Stripes() {
  const id = useId();
  return (
    <>
      <clipPath id={id}>
        <path d={SHOULDERS.kid} />
      </clipPath>
      <path d="M10 60.6c6-1.7 13.3-2.6 22-2.6s16 .9 22 2.6M10 65c6-1.4 13.3-2.2 22-2.2s16 .8 22 2.2" clipPath={`url(#${id})`} fill="none" stroke="#fff" strokeWidth="1.9" />
    </>
  );
}

/** Stand-up collar of a kurta or a Nehru jacket. */
export const StandCollar = ({ p }: { p: Paint }) => (
  <>
    <path d="M25.5 45.5c1.7 1.3 3.9 2 6.5 2s4.8-.7 6.5-2l1.3 4.2c-2.1 2.5-4.7 3.8-7.8 3.8s-5.7-1.3-7.8-3.8Z" fill={p.wear.dark} />
    <path d="M31.1 47.4h1.8L32 50.2Z" fill={p.skin.dark} />
    <Line d="M32 50.2v3.3" c={p.wear.base} w={0.7} />
  </>
);

export const Lapels = ({ c, dark }: { c: string; dark: string }) => (
  <Both>
    <path d="M25.8 47.7 32 61.5V64h-1.2l-8.2-7.6 2.4-1.5-3.3-3.7c1.7-.6 3.2-1.7 4.1-3.5Z" fill={c} />
    <Line d="M25 54.9 32 63" c={dark} w={0.7} o={0.6} />
  </Both>
);

export const Buttons = ({ at, c = GOLD, r = 0.75 }: { at: number[]; c?: string; r?: number }) => (
  <>
    {at.map((y) => (
      <circle key={y} cx="32" cy={y} r={r} fill={c} />
    ))}
  </>
);

/** A bell-shaped earring, as worn with a sari. */
export const Jhumka = ({ y = 34.3 }: { y?: number }) => (
  <Both>
    <g transform={`translate(18.8 ${y})`}>
      <circle r=".95" fill={GOLD} />
      <path d="M-2.3 3.9c0-1.7 1-2.7 2.3-2.7s2.3 1 2.3 2.7Z" fill={GOLD} />
      <path d="M-2.3 3.9h4.6" stroke={GOLD_DARK} strokeWidth=".7" strokeLinecap="round" />
      <path d="M-1.5 5.2h.01M0 5.5h.01M1.5 5.2h.01" stroke={GOLD} strokeWidth="1" strokeLinecap="round" />
    </g>
  </Both>
);

export const Stud = ({ y = 33, c = GOLD }: { y?: number; c?: string }) => (
  <Both>
    <circle cx="19" cy={y} r=".9" fill={c} />
  </Both>
);

export const Shine = ({ d, t, w = 1.1 }: { d: string; t: Tone; w?: number }) => <Line d={d} c={t.light} w={w} o={0.75} />;

/* ------------------------------------------------------------------ hair outlines used more than once */
export const PARTED = "M32 10.4c-9.5 0-15.2 5.9-15.2 14.9 0 3 .5 5.5 1.5 7.5.6-7.2 5.1-12.9 13.7-16 8.6 3.1 13.1 8.8 13.7 16 1-2 1.5-4.5 1.5-7.5 0-9-5.7-14.9-15.2-14.9Z";
export const PARTED_KID = "M32 13.3c-10 0-16.4 6.4-16.4 16.4 0 2.1.3 4 .9 5.6 1.2-7.5 6.5-13.2 15.5-16 9 2.8 14.3 8.5 15.5 16 .6-1.6.9-3.5.9-5.6 0-10-6.4-16.4-16.4-16.4Z";
/** Hair combed back, seen around the ears. */
export const TIED = "M32 10.8c-9.5 0-14.9 5.6-14.9 14.7 0 2.5.3 4.6.9 6.4h28c.6-1.8.9-3.9.9-6.4C46.9 16.4 41.5 10.8 32 10.8Z";
/** Full beard following the jaw, with room for a smile. */
export const BEARD = "M18.5 28.5c1.1 3.4 2.5 5.3 4.4 6 2.5-1.4 5.5-2 9.1-2s6.6.6 9.1 2c1.9-.7 3.3-2.6 4.4-6v19h-27Z";
/** Short beard, lighter than the hair, with clear skin around the lips. Drawn with the even-odd rule. */
export const STUBBLE = "M18.5 28.5c.7 4.4 2.2 7.2 4.6 8.3 2-1.3 4.9-1.9 8.9-1.9s6.9.6 8.9 1.9c2.4-1.1 3.9-3.9 4.6-8.3v19h-27ZM27.2 37.9c0 2.7 1.8 4.4 4.8 4.4s4.8-1.7 4.8-4.4c-1.4-.7-3-1-4.8-1s-3.4.3-4.8 1Z";
export const MOUSTACHE = "M32 35c-2.2-1.3-5.9-.7-8 2.3 2.9.5 5.8.3 8-.9 2.2 1.2 5.1 1.4 8 .9-2.1-3-5.8-3.6-8-2.3Z";
