/** Animals, drawn for DailyUse with the same light as the people. What they wear takes the visitor's own colour. */
import { useId } from "react";
import type { Paint } from "@/lib/look";
import { Both, Eyes, Glasses, GOLD, GOLD_DARK, INK, Line } from "./parts";

export type Beast = (p: Paint) => React.ReactNode;

/** A head whose markings stay inside its outline, with shade down the far side. */
export function Head({ d, base, dark, children }: { d: string; base: string; dark: string; children?: React.ReactNode }) {
  const id = useId();
  return (
    <>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={base} />
      <g clipPath={`url(#${id})`}>
        {children}
        <path d="M46.5 6c4.5 15 1.5 34-13.5 47h26V6Z" fill={dark} opacity=".24" />
      </g>
    </>
  );
}

/** Eyes, cheeks and whatever else turns with the face. */
export function Face({ p, x = 7.4, y = 33, r = 2.5, fill, cheek, children }: { p: Paint; x?: number; y?: number; r?: number; fill?: string; cheek?: [number, number]; children?: React.ReactNode }) {
  return (
    <g className="ch-turn">
      {cheek && (
        <Both>
          <ellipse cx={cheek[0]} cy={cheek[1]} rx="3" ry="2.1" fill="#ff8d7c" opacity=".42" />
        </Both>
      )}
      {children}
      <Eyes x={x} y={y} r={r} fill={fill} />
      {p.glasses && <Glasses x={x} y={y} r={Math.min(x - 1.2, r + 3)} />}
    </g>
  );
}

export const Body = ({ fill }: { fill: string }) => <path d="M10.5 64c0-8.4 6-12.6 14.5-13.8h14c8.5 1.2 14.5 5.4 14.5 13.8Z" fill={fill} />;

/** Nose with a shine, and a small mouth under it. */
const Snout = ({ y = 0, fill, line = INK }: { y?: number; fill: string; line?: string }) => (
  <g transform={`translate(0 ${y})`}>
    <Line d="M32 42.5v2.2c-.8 1.9-3.1 2.4-4.9 1.1M32 44.7c.8 1.9 3.1 2.4 4.9 1.1" c={line} w={1.15} />
    <path d="M29.3 38.9h5.4c1 0 1.4 1.1.7 1.7l-2.6 2.5c-.5.4-1.1.4-1.6 0l-2.6-2.5c-.7-.6-.3-1.7.7-1.7Z" fill={fill} />
    <Line d="M30.2 40h1.7" c="#fff" w={0.85} o={0.6} />
  </g>
);

/* ------------------------------------------------------------------ things to wear */
export const Scarf = ({ p }: { p: Paint }) => (
  <>
    <path d="m38 55 7-1.5 3.2 10.5h-8.4Z" fill={p.wear.dark} />
    <Line d="m41.3 60.3 5-1.1" c={p.wear.light} w={1.1} />
    <path d="M16.5 49c4.3 2.7 9.5 4 15.5 4s11.2-1.3 15.5-4c2.3 1.4 2.7 5 .8 7-4.3 2.8-9.7 4.2-16.3 4.2S20 58.8 15.7 56c-1.9-2-1.5-5.6.8-7Z" fill={p.wear.base} />
    <Line d="M18.3 52c4 2.2 8.6 3.3 13.7 3.3" c={p.wear.light} w={1.2} o={0.85} />
    <Line d="m22.3 55.5-1 2.5M29 57.3l-.3 2M36.3 57l.5 2M42.7 55l1.2 2.2" c={p.wear.dark} w={0.95} o={0.7} />
  </>
);

const BowTie = ({ p, y = 56 }: { p: Paint; y?: number }) => (
  <g transform={`translate(32 ${y})`}>
    {[-1, 1].map((s) => (
      <g key={s} transform={`scale(${s} 1)`}>
        <path d="M.8 0c3.2-3.9 8.1-4.8 9.4-2.5.8 1.6.8 3.6 0 5.2C8.9 5 4 3.9.8 0Z" fill={p.wear.base} />
        <Line d="m2.7-.4 4-1.4M2.7.6l3.5 1.3" c={p.wear.dark} w={0.85} />
      </g>
    ))}
    <rect x="-2" y="-2.3" width="4" height="4.6" rx="1.4" fill={p.wear.dark} />
  </g>
);

const Bandana = ({ p }: { p: Paint }) => (
  <>
    <path d="M17.5 49.5c4 2.7 8.8 4 14.5 4s10.5-1.3 14.5-4l1.5 3.7C43.7 57 38.7 60.5 32 64.5 25.3 60.5 20.3 57 16 53.2Z" fill={p.wear.base} />
    <Line d="M17.3 51.3c4.2 2.7 9.1 4 14.7 4s10.5-1.3 14.7-4" c={p.wear.dark} w={1.3} />
    <path d="M26 58h.01M32 58.7h.01M38 58h.01M29 61.3h.01M35 61.3h.01" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
  </>
);

const Collar = ({ p, children }: { p: Paint; children: React.ReactNode }) => (
  <>
    <path d="M18.5 50c4 2.6 8.5 3.9 13.5 3.9S41.5 52.6 45.5 50l1.3 3.4c-4.3 3-9.2 4.5-14.8 4.5s-10.5-1.5-14.8-4.5Z" fill={p.wear.base} />
    <Line d="M19.5 52.3c3.9 2.3 8 3.4 12.5 3.4" c={p.wear.light} w={0.95} o={0.85} />
    <g transform="translate(32 59.3)">{children}</g>
  </>
);

/** Headphones with a soft band. */
const Headphones = ({ p }: { p: Paint }) => (
  <>
    <path d="M13 34C12.5 19 20 10.5 32 10.5S51.5 19 51 34" fill="none" stroke={p.wear.base} strokeWidth="3.6" strokeLinecap="round" />
    <path d="M17.3 22.5c2.3-5.2 6.5-8.7 12.2-9.6" fill="none" stroke={p.wear.light} strokeWidth="1.2" strokeLinecap="round" />
    <Both>
      <rect x="7.8" y="28.5" width="8.4" height="14" rx="4" fill={p.wear.dark} />
      <rect x="7.8" y="28.5" width="5.2" height="14" rx="2.6" fill={p.wear.base} />
      <Line d="M9.7 32.3v4" c={p.wear.light} w={1.1} />
    </Both>
  </>
);

/* ------------------------------------------------------------------ the animals */
const ROUND = "M32 17.5c-11.6 0-18.6 6.7-18.6 16.6 0 10.2 7.6 16.7 18.6 16.7s18.6-6.5 18.6-16.7c0-9.9-7-16.6-18.6-16.6Z";
const STRIPE = "#4a2f2b";

export const ANIMALS = {
  tiger: (p) => (
    <>
      <Both>
        <circle cx="17.5" cy="19.7" r="6.5" fill="#e98a2c" />
        <circle cx="18.2" cy="20.4" r="3.6" fill="#ffe0c2" />
      </Both>
      <Body fill="#e98a2c" />
      <Bandana p={p} />
      <Head d={ROUND} base="#faa148" dark="#b9560f">
        <Both>
          <path d="M12 35.5c4.5.3 8.3 2.6 9.7 6.3 1.2 3.3.5 6.7-1.7 9.2C15 47 12 41.5 12 35.5Z" fill="#fff3e2" />
          <ellipse cx="24.5" cy="28" rx="3.5" ry="2.2" fill="#fff3e2" />
          <path d="M25.8 17.5c2.3 2 3.3 4.3 3 7.2-2.2-1.7-3.3-4.2-3-7.2Z" fill={STRIPE} />
          <path d="M11.5 30.3c3.3-.7 6-.1 8.2 1.7-2.8.9-5.5.8-8.2-.2ZM12 36.7c3.1-1.4 5.8-1.6 8.2-.5-2.2 1.7-4.7 2.5-7.6 2.3Z" fill={STRIPE} />
        </Both>
        <path d="M32 16.5c1.5 3.4 1.5 6.7 0 10-1.5-3.3-1.5-6.6 0-10Z" fill={STRIPE} />
        <ellipse cx="32" cy="44.2" rx="9.7" ry="6.7" fill="#fff8ee" />
      </Head>
      <Face p={p} cheek={[20.7, 40]}>
        <Snout fill="#d65a6c" />
        <path d="M26.2 42.3h.01M25 44.5h.01M37.8 42.3h.01M39 44.5h.01" stroke="#d9a36c" strokeWidth="1.1" strokeLinecap="round" />
      </Face>
    </>
  ),
  lion: (p) => (
    <>
      <Body fill="#d99a37" />
      <g transform="translate(0 1)">
        {Array.from({ length: 14 }, (_, i) => (
          <ellipse key={i} cx="32" cy="12.3" rx="6" ry="8.3" transform={`rotate(${(i * 360) / 14} 32 33)`} fill="#94491f" />
        ))}
        {Array.from({ length: 14 }, (_, i) => (
          <ellipse key={i} cx="32" cy="15.3" rx="5.4" ry="7" transform={`rotate(${((i + 0.5) * 360) / 14} 32 33)`} fill="#bf6a2b" />
        ))}
      </g>
      <Both>
        <circle cx="20.3" cy="21.5" r="4.7" fill="#e9a73f" />
        <circle cx="20.7" cy="22" r="2.5" fill="#ffd9b4" />
      </Both>
      <Head d="M32 19.5c-9.6 0-15.6 5.7-15.6 14.5 0 9.3 6.3 15.3 15.6 15.3S47.6 43.3 47.6 34c0-8.8-6-14.5-15.6-14.5Z" base="#f7bd57" dark="#b26d14">
        <Both>
          <ellipse cx="25" cy="28.3" rx="3.2" ry="2" fill="#fff0cf" />
        </Both>
        <path d="M29.7 19c.2 6.5-.5 12-2 17.5h8.6c-1.5-5.5-2.2-11-2-17.5Z" fill="#ffd486" opacity=".8" />
        <ellipse cx="32" cy="43.7" rx="8.7" ry="6.2" fill="#fff6e4" />
      </Head>
      <Face p={p} x={6.9} y={33} r={2.4} cheek={[22, 39.3]}>
        <Snout fill="#a4513e" />
        <path d="M27 42.3h.01M26 44.3h.01M37 42.3h.01M38 44.3h.01" stroke="#d0a059" strokeWidth="1.1" strokeLinecap="round" />
      </Face>
      <BowTie p={p} y={56.7} />
    </>
  ),
  elephant: (p) => (
    <>
      <Both>
        <path d="M20 21.5C11.5 13.8 3 18.8 2.5 30.2 2.2 40.5 9 47.5 17.5 43.7Z" fill="#8ba1ba" />
        <path d="M18.3 25.3C12.3 20 6.5 23.3 6.2 31.3c-.2 7 4.2 11.5 10.1 8.9Z" fill="#f5bfc7" />
      </Both>
      <Body fill="#8ba1ba" />
      {[[16.9, 52.6], [20.6, 55.7], [24.9, 58], [29.6, 59.2], [34.4, 59.2], [39.1, 58], [43.4, 55.7], [47.1, 52.6]].map(([x, y], i) => (
        <g key={x} fill={i % 2 ? "#f6a93b" : "#ef8a2c"}>
          <circle cx={x} cy={y} r="2.7" />
          <circle cx={x} cy={y} r="1.1" fill="#ffd37a" />
        </g>
      ))}
      <path d="M23 42h18c.2 4.5 1.5 7.5 4 9.7H19c2.5-2.2 3.8-5.2 4-9.7Z" fill="#7d93ac" />
      <Head d="M32 13.5c-9.9 0-15.7 6.8-15.7 16.2 0 8.5 3.8 14.6 9.2 17.6h13c5.4-3 9.2-9.1 9.2-17.6 0-9.4-5.8-16.2-15.7-16.2Z" base="#adc0d2" dark="#566f8d">
        <path d="M23.8 12h16.4c.6 7-2.2 12.5-8.2 16.3C26 24.5 23.2 19 23.8 12Z" fill={p.wear.base} />
        <Line d="M24.3 15.5c.4 5.3 3 9.4 7.7 12.5 4.7-3.1 7.3-7.2 7.7-12.5" c={GOLD} w={1.5} />
        <path d="m32 16.2 2.3 3.3-2.3 3.3-2.3-3.3Z" fill={GOLD} />
      </Head>
      <Face p={p} x={8.2} y={32} r={2.4} cheek={[22, 38.3]} />
      <Both>
        <path d="M24.2 43.3c-1.3 2.3-1.7 4.7-1 7.3 1.9-1.3 3-3.3 3.4-6Z" fill="#fffaf0" />
      </Both>
      <path d="M25.7 37c0-5 2.5-8 6.3-8s6.3 3 6.3 8c-1.7 3.8-3.5 7-3.8 10-.2 2.9.1 5.2 1.8 5.5 1.8.3 1.7-1.9 3.7-1.9 1.7 0 2.9 1.8 2 3.7-2.5 5.3-10.7 4.3-13.4-1.4-2-4.2-2.7-10.1-2.9-15.9Z" fill="#bccddc" />
      <Line d="M27.7 39.5c2.9 1 5.8 1 8.7.1M28.2 43.8c2.3.8 4.6.8 6.9.2M29.1 48c1.8.5 3.7.4 5.5-.1" c="#8ba1ba" w={0.95} />
    </>
  ),
  peacock: (p) => (
    <>
      {[-80, 80, -57, 57, -34, 34, -11.5, 11.5].map((a) => (
        <g key={a} transform={`rotate(${a} 32 46) translate(1.6 2.3) scale(.95)`}>
          <path d="M32 46c-5.7-10-8.6-20.5-8.3-29.3C24 8.5 27.3 4 32 4s8 4.5 8.3 12.7C40.6 25.5 37.7 36 32 46Z" fill="#1c9474" />
          <Line d="M32 22v22" c="#157258" w={1} />
          <ellipse cx="32" cy="13" rx="5" ry="6" fill="#f3c44f" />
          <ellipse cx="32" cy="13.6" rx="3.7" ry="4.5" fill="#33b8c9" />
          <ellipse cx="32" cy="14.3" rx="2.1" ry="2.7" fill="#20408f" />
        </g>
      ))}
      <path d="M15.5 64c.5-8.5 6-11 8.3-16.5 1.1-2.7 1.3-6 1.3-9.5h13.8c0 3.5.2 6.8 1.3 9.5C42.5 53 48 55.5 48.5 64Z" fill="#2a62c8" />
      <path d="M36 39c1 3 1.5 6 2.7 9C41 53.5 44.5 57 45 64h3.5C48 55.5 42.5 53 40.2 47.5c-1.1-2.7-1.3-6-1.3-9.5Z" fill="#17448f" opacity=".6" />
      <Line d="M32 21v-5.5M30.3 20.5l-1.1-3.2M33.7 20.5l1.1-3.2" c="#5b93f2" w={1.1} />
      <circle cx="32" cy="14.7" r="1.5" fill="#8ae6ee" />
      <circle cx="29" cy="16.5" r="1.05" fill="#8ae6ee" />
      <circle cx="35" cy="16.5" r="1.05" fill="#8ae6ee" />
      <Head d="M32 19.5c-7.2 0-11.5 4.5-11.5 11.3 0 7.2 4.7 11.7 11.5 11.7s11.5-4.5 11.5-11.7c0-6.8-4.3-11.3-11.5-11.3Z" base="#3a78e0" dark="#123b86">
        <Line d="M23.3 27c1-2.7 2.9-4.3 5.7-5" c="#7fb0fa" w={1.2} o={0.9} />
      </Head>
      <g className="ch-turn">
        <Both>
          <path d="M22 30.7c.5-3 2.5-4.5 5.2-4.3 2.5.2 3.6 2.3 3.3 4.9-.3 2.7-2 4.3-4.5 4.2-2.7-.1-4.3-2-4-4.8Z" fill="#fff" />
        </Both>
        <path d="M28.5 35.3c2.2-1.4 4.8-1.4 7 0-.2 2.5-1.6 4.7-3.5 6.2-1.9-1.5-3.3-3.7-3.5-6.2Z" fill="#f5b53d" />
        <Line d="M28.9 36.5c2 .8 4.2.8 6.2 0" c="#c98420" w={0.8} />
      </g>
      <Face p={p} x={5.7} y={31} r={2.1} />
      <Line d="M23.3 50c2.2 3 5 4.5 8.7 4.5s6.5-1.5 8.7-4.5" c={GOLD} w={1.5} />
      <path d="M32 53.5c2.2 1.7 3.3 3.5 3.3 5.3 0 1.9-1.4 3.2-3.3 3.2s-3.3-1.3-3.3-3.2c0-1.8 1.1-3.6 3.3-5.3Z" fill={p.wear.base} stroke={GOLD} strokeWidth="1" />
    </>
  ),
  owl: (p) => (
    <>
      <Both>
        <path d="M17 26c-2.9-5.3-3.7-10.5-2.3-15.5 4 1.2 7.8 3.7 11 7.3Z" fill="#7d5236" />
      </Both>
      <path d="M32 15c-12 0-19.3 8-19.3 20.3V64h38.6V35.3C51.3 23 44 15 32 15Z" fill="#a2704a" />
      <Both>
        <path d="M12.7 40c5.5 5 7.3 13 5.3 24h-5.3Z" fill="#7d5236" />
      </Both>
      <path d="M20.5 64c-.5-10 3.5-16.5 11.5-16.5S44 54 43.5 64Z" fill="#f4dcb4" />
      <Line d="M25.7 55c.9 1.5 2.2 1.5 3.1 0 .9 1.5 2.3 1.5 3.2 0 .9 1.5 2.3 1.5 3.2 0 .9 1.5 2.2 1.5 3.1 0M24.2 60c.9 1.5 2.2 1.5 3.1 0 .9 1.5 2.3 1.5 3.2 0M33.5 60c.9 1.5 2.3 1.5 3.2 0 .9 1.5 2.2 1.5 3.1 0" c="#c99a68" w={1.1} />
      <g className="ch-turn">
        <path d="M32 27.5c-2.5-5-8-6.3-12.3-3.5-4.5 3-5.3 9.5-2 13.7 3.3 4.1 9.3 4.5 12.3 1.3l2 2 2-2c3 3.2 9 2.8 12.3-1.3 3.3-4.2 2.5-10.7-2-13.7-4.3-2.8-9.8-1.5-12.3 3.5Z" fill="#fbeccf" />
        <Both>
          <circle cx="23.3" cy="31.7" r="6" fill="#f5b83f" />
          <circle cx="23.3" cy="31.7" r="6" fill="none" stroke="#dc9423" strokeWidth=".9" />
        </Both>
        <path d="M29.3 35.5c1.7-1 3.7-1 5.4 0 0 2.9-.9 5.2-2.7 7-1.8-1.8-2.7-4.1-2.7-7Z" fill="#e98a34" />
      </g>
      <Face p={p} x={8.7} y={31.7} r={3.9} />
      <path d="M22.5 13.5v5.2c5.7 2.9 13.3 2.9 19 0v-5.2Z" fill={p.wear.dark} />
      <path d="M32 4.5 51 11.3 32 18.2 13 11.3Z" fill={p.wear.base} />
      <Line d="M18.5 11.3 32 6.3" c={p.wear.light} w={1.1} o={0.9} />
      <Line d="M32 11.3c5.3-.3 10.2.3 14.7 2v6.2" c={GOLD} w={1.2} />
      <path d="M45.3 19h2.8l.8 5.5h-4.4Z" fill={GOLD} />
    </>
  ),
  fox: (p) => (
    <>
      <Both>
        <path d="M13.8 9.3c5.2 1.7 9.5 5 12.7 9.7l-12.7 12c-2.4-6.5-2.5-14 0-21.7Z" fill="#e8662f" />
        <path d="M13.8 9.3c2 .7 4 1.6 5.8 2.8l-7.2 6.6c.2-3 .7-6.2 1.4-9.4Z" fill="#4a3038" />
        <path d="M16.3 15.5c2.7 1.2 4.9 3 6.6 5.4l-6.9 6c-1-3.7-.9-7.5.3-11.4Z" fill="#ffd9bf" />
      </Both>
      <Body fill="#d9531f" />
      <Scarf p={p} />
      <Head d="M32 17c-11 0-19.7 6-20.7 16.3C17 42.7 25 51.5 32 51.5s15-8.8 20.7-18.2C51.7 23 43 17 32 17Z" base="#f47c3f" dark="#b63f12">
        <path d="M11 33.5c7.5-.7 13.3 1.7 17.3 6.3 1.4 1.6 2.6 2.4 3.7 2.4s2.3-.8 3.7-2.4c4-4.6 9.8-7 17.3-6.3C47 43 39 52 32 52S17 43 11 33.5Z" fill="#fff6ec" />
        <path d="M32 17c1.2 2.8 1.2 5.6 0 8.5-1.2-2.9-1.2-5.7 0-8.5Z" fill="#ffa877" />
      </Head>
      <Face p={p} x={8.6} y={33.5} r={2.5} cheek={[19, 39.7]}>
        <Line d="M32 47v1c-.7 1.3-2.2 1.7-3.7.9M32 48c.7 1.3 2.2 1.7 3.7.9" c={INK} w={1.05} />
        <ellipse cx="32" cy="44.7" rx="3.3" ry="2.5" fill={INK} />
        <Line d="M30.3 43.7c.5-.5 1.1-.7 1.8-.7" c="#fff" w={0.85} o={0.65} />
      </Face>
    </>
  ),
  panda: (p) => (
    <>
      <Both>
        <circle cx="16" cy="18.5" r="7.3" fill="#34313d" />
        <Line d="M12.5 17c.5-1.5 1.5-2.6 3-3.1" c="#6a6476" w={1.1} />
      </Both>
      <Body fill="#34313d" />
      <path d="M22.5 64c0-6.5 3.7-10 9.5-10s9.5 3.5 9.5 10Z" fill="#fdfcfa" />
      <Head d={ROUND} base="#fefdfb" dark="#9a93ab" />
      <Face p={p} x={8.2} y={33.3} r={2.1} cheek={[19.3, 42]}>
        <Both>
          <ellipse cx="23.3" cy="34" rx="5.5" ry="6.9" transform="rotate(26 23.3 34)" fill="#34313d" />
          <ellipse cx="23.8" cy="33.2" rx="3.2" ry="3.5" fill="#fdfcfa" />
        </Both>
        <Snout fill="#34313d" y={0.7} />
      </Face>
      <Headphones p={p} />
    </>
  ),
  monkey: (p) => (
    <>
      <Both>
        <circle cx="12.3" cy="35" r="7.6" fill="#7a4c33" />
        <circle cx="12.7" cy="35.3" r="4.4" fill="#f1c49b" />
      </Both>
      <Body fill="#7a4c33" />
      <path d="M23 64c0-6 3.5-9.5 9-9.5s9 3.5 9 9.5Z" fill="#f1c49b" />
      <Head d={ROUND} base="#955f41" dark="#4b2917" />
      <g className="ch-turn">
        <path d="M32 27.4c-3.7-3.3-13.7-1.7-13.3 6.9.2 4 2.2 5 2.2 7 0 5.7 5.3 8.7 11.1 8.7s11.1-3 11.1-8.7c0-2 2-3 2.2-7 .4-8.6-9.6-10.2-13.3-6.9Z" fill="#f8d6b1" />
        <path d="M30.5 40.3h.01M33.5 40.3h.01" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M26.3 43.2c3.7 1.2 7.7 1.2 11.4 0-.7 3.3-2.7 5-5.7 5s-5-1.7-5.7-5Z" fill="#6d2330" />
        <path d="M27 43.4c3.3 1 6.7 1 10 0l-.6 1.5c-2.9.7-5.9.7-8.8 0Z" fill="#fff" />
      </g>
      <Face p={p} x={6.6} y={33.7} r={2.5} cheek={[22, 39]} />
      <path d="M15.3 27.5C13.5 15.5 20 9.5 32 9.5s18.5 6 16.7 18c-5.2-2.5-10.8-3.7-16.7-3.7s-11.5 1.2-16.7 3.7Z" fill={p.wear.base} />
      <path d="M35.5 9.7c6.2 2.3 9.3 7.5 9.3 15.5 1.3.6 2.6 1.3 3.9 2.3 1.7-11.2-3.3-17.2-13.2-17.8Z" fill={p.wear.dark} opacity=".5" />
      <Line d="M19.3 20c1.2-3.7 3.7-6.1 7.4-7.2" c={p.wear.light} w={1.3} o={0.9} />
      <path d="M14.3 27.8c5-3.7 11-5.5 17.7-5.5s12.7 1.8 17.7 5.5c1.5 1.3.7 2.9-1.3 2.5-10.8-2.2-22-2.2-32.8 0-2 .4-2.8-1.2-1.3-2.5Z" fill={p.wear.dark} />
      <circle cx="32" cy="9.7" r="1.5" fill={p.wear.dark} />
      <path d="m32 13 1.1 2.2 2.4.3-1.7 1.7.4 2.4-2.2-1.1-2.2 1.1.4-2.4-1.7-1.7 2.4-.3Z" fill="#fff" />
    </>
  ),
  rabbit: (p) => (
    <>
      <path d="M20.5 23C15.3 14.3 15 3.5 19.8 1.9c4.7-1.5 8.7 7.3 9 17.6Z" fill="#fbf7fa" />
      <path d="M22 19.5c-3-6.3-3.7-13-1.5-13.9 2.3-.9 4.7 5 5 12Z" fill="#f7b2bf" />
      <path d="M34.7 20c.1-8.5 2.7-15.7 7-16.7 3.3-.7 5.5 1.7 5.3 6L44.5 24Z" fill="#fbf7fa" />
      <path d="M37.3 19.5c.3-6.5 2.1-11.5 4.5-12.2 1.5-.4 2.5.7 2.5 2.7l-2 11Z" fill="#f7b2bf" />
      <path d="M41.5 3.4c6.7-1.7 12.7 2.5 14.3 10.3.8 4-1.7 6.3-4.5 4.6-4-2.5-6-7-9.3-8.8-2-1.1-2.3-5.5-.5-6.1Z" fill="#eadde8" />
      <Line d="M43.5 5.5c4.3-.2 7.8 2.2 9.7 6.7" c="#fbf7fa" w={1.1} />
      <Body fill="#ece1ea" />
      <path d="M21.5 51c3 2 6.5 3 10.5 3s7.5-1 10.5-3c1.3 4 1.7 8.3 1.3 13H20.2c-.4-4.7 0-9 1.3-13Z" fill={p.wear.base} />
      <path d="M27.5 58.5h9V64h-9Z" fill={p.wear.dark} />
      <Both>
        <circle cx="24.5" cy="55.3" r="1.15" fill={GOLD} />
      </Both>
      <Head d="M32 18.5c-10.7 0-17.7 6.2-17.7 15.7 0 9.9 7 16.6 17.7 16.6s17.7-6.7 17.7-16.6c0-9.5-7-15.7-17.7-15.7Z" base="#fefbfd" dark="#b39bb0" />
      <Face p={p} x={7.7} y={33.3} r={2.6} cheek={[20.5, 40]}>
        <path d="M30 45h1.85v3.3c0 .5-.4.8-.9.8s-.95-.3-.95-.8ZM32.15 45H34v3.3c0 .5-.45.8-.95.8s-.9-.3-.9-.8Z" fill="#fff" stroke="#c3adbe" strokeWidth=".6" strokeLinejoin="round" />
        <Snout fill="#e97f95" y={-1} />
        <Line d="M24.5 41.3 17 39.7M24.3 43.5l-7.3.7M39.5 41.3l7.5-1.6M39.7 43.5l7.3.7" c="#cdbccb" w={0.8} />
      </Face>
      <g transform="translate(22 19.5) rotate(-14)">
        <path d="M0 0c-2.8-3.7-6.9-4.5-8-2.3-.7 1.6-.7 3.5 0 5C-6.9 5-2.8 3.7 0 0ZM0 0c2.8-3.7 6.9-4.5 8-2.3.7 1.6.7 3.5 0 5C6.9 5 2.8 3.7 0 0Z" fill={p.wear.base} />
        <Line d="m-2 0-3.7-1.1M2 0l3.7-1.1" c={p.wear.dark} w={0.8} />
        <circle r="1.8" fill={p.wear.dark} />
      </g>
    </>
  ),
  cat: (p) => (
    <>
      <Both>
        <path d="M14 10.3c5.3 1.5 9.7 4.9 13 9.7L14.5 31.5c-2.5-6.5-2.7-14-.5-21.2Z" fill="#6f7a90" />
        <path d="M16.3 15.5c2.7 1.2 5 3 6.8 5.5l-6.6 6c-1-3.7-1.1-7.5-.2-11.5Z" fill="#f4b1bb" />
      </Both>
      <Body fill="#5c667a" />
      <Head d="M32 18.3c-11.8 0-19.2 6-19.2 15.7 0 10 7.7 16.7 19.2 16.7S51.2 44 51.2 34c0-9.7-7.4-15.7-19.2-15.7Z" base="#808ba1" dark="#3a4254">
        <path d="M32 17c1.3 3 1.3 5.9 0 8.8-1.3-2.9-1.3-5.8 0-8.8ZM26.5 17.7c2 1.9 2.8 4 2.6 6.5-1.9-1.5-2.8-3.7-2.6-6.5ZM37.5 17.7c-2 1.9-2.8 4-2.6 6.5 1.9-1.5 2.8-3.7 2.6-6.5Z" fill="#5c667a" />
        <Both>
          <path d="M11.5 33.5c2.9-.4 5.2.1 7 1.4-2.4.8-4.7.7-7-.1ZM12.5 39.3c2.6-1.1 4.9-1.2 6.9-.4-1.9 1.4-4 2-6.3 1.9Z" fill="#5c667a" />
        </Both>
        <path d="M32 40c-5.7 0-9 2.3-9 5.7 0 3.5 3.5 6 9 6s9-2.5 9-6c0-3.4-3.3-5.7-9-5.7Z" fill="#f3f5f9" />
      </Head>
      <g className="ch-turn">
        <Both>
          <path d="M18.2 33.2c1-3 3-4.5 5.7-4.5s4.7 1.7 5.3 4.7c-.9 2.7-2.7 4.1-5.3 4.1s-4.6-1.4-5.7-4.3Z" fill="#d6ec82" />
          <path d="M18.2 33.2c1-3 3-4.5 5.7-4.5s4.7 1.7 5.3 4.7" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
        </Both>
      </g>
      <Face p={p} x={8.2} y={33.3} r={2.4}>
        <Snout fill="#ee8fa1" />
        <Line d="M24 42.7 15.5 41M24 45l-8.3.9M40 42.7l8.5-1.7M40 45l8.3.9" c="#eef1f7" w={0.85} />
      </Face>
      <Collar p={p}>
        <circle r="3" fill={GOLD} />
        <path d="M-2.8-.3h5.6M0 .7v1.8" stroke={GOLD_DARK} strokeWidth=".9" strokeLinecap="round" />
        <circle cx="-1" cy="-1.5" r=".6" fill="#fff" opacity=".8" />
      </Collar>
    </>
  ),
  dog: (p) => (
    <>
      <Body fill="#f3e2ca" />
      <Head d={ROUND} base="#fffaf1" dark="#a8895f">
        <Both>
          <path d="M11 34c0-10.5 7-17.5 17.5-17.5 1.5 5.7 1 12-1.7 17-3 5.5-9.3 7.3-14.3 5Z" fill="#cf8a4c" />
        </Both>
        <ellipse cx="32" cy="43.5" rx="10" ry="7" fill="#fff" />
      </Head>
      <Both>
        <path d="M20.5 18c-7.7-2-14 4.3-14.3 14.7-.2 7.3 2.3 12.8 6 12.8 4.2 0 6.3-6.5 7.3-14.5.6-4.7.9-8.7 1-13Z" fill="#9c5f2f" />
        <Line d="M11 27c.8-2.7 2.2-4.5 4.3-5.5" c="#c58850" w={1.2} />
      </Both>
      <Face p={p} x={7.4} y={32.3} r={2.6} cheek={[21.3, 40]}>
        <path d="M29.3 45.5h5.4v3.7c0 1.7-1.1 2.9-2.7 2.9s-2.7-1.2-2.7-2.9Z" fill="#f2808d" />
        <Line d="M32 46.5v2.7" c="#cf5a6b" w={0.8} />
        <Line d="M32 41.5v3c-1.2 2-4 2.5-6.2.8M32 44.5c1.2 2 4 2.5 6.2.8" c={INK} w={1.2} />
        <path d="M28.3 37.2h7.4c1.3 0 1.9 1.4 1 2.3l-3.6 3.3c-.6.6-1.6.6-2.2 0l-3.6-3.3c-.9-.9-.3-2.3 1-2.3Z" fill={INK} />
        <Line d="M29.7 38.5h2.2" c="#fff" w={0.95} o={0.6} />
      </Face>
      <Collar p={p}>
        <circle r="3.1" fill={GOLD} />
        <path d="M0 1.7c-1.5-1-2-1.8-1.5-2.5.4-.5 1.1-.5 1.5.1.4-.6 1.1-.6 1.5-.1.5.7 0 1.5-1.5 2.5Z" fill="#fff" />
      </Collar>
    </>
  ),
  penguin: (p) => (
    <>
      <path d="M32 13c-10.7 0-16.7 7-16.7 17 0 5.7-1 9.2-2.5 13.3-2.2 6-2.7 13-2.4 20.7h43.2c.3-7.7-.2-14.7-2.4-20.7-1.5-4.1-2.5-7.6-2.5-13.3 0-10-6-17-16.7-17Z" fill="#39435e" />
      <path d="M42.5 17.5c3.7 3.3 5.2 7.5 5.2 12.5 0 5.7 1 9.2 2.5 13.3 2.2 6 2.7 13 2.4 20.7h-7C46 46 46.5 31 42.5 17.5Z" fill="#232b41" opacity=".6" />
      <path d="M32 28c-2.5-4.5-11.7-4.3-12.2 3.7-.3 5.3 2.7 8 2.5 11.6-.3 4.2-3.7 9-3.8 20.7h27c-.1-11.7-3.5-16.5-3.8-20.7-.2-3.6 2.8-6.3 2.5-11.6-.5-8-9.7-8.2-12.2-3.7Z" fill="#fbfcff" />
      <Face p={p} x={6.7} y={33} r={2.5} cheek={[22.8, 38.8]}>
        <path d="M27.7 37c2.7-1.9 5.9-1.9 8.6 0 .2 2.7-2.3 5-4.3 5s-4.5-2.3-4.3-5Z" fill="#f7a63a" />
        <Line d="M28 37.8c2.7.9 5.3.9 8 0" c="#cf7a1c" w={0.85} />
      </Face>
      <circle cx="32" cy="7.3" r="4.5" fill="#fffaf0" />
      <Line d="M29.5 6.5c.6-1 1.4-1.5 2.5-1.5M33 9.5c1.2-.1 2.1-.6 2.7-1.5" c="#ddd3c2" w={0.9} />
      <path d="M16.3 25C15.5 15.5 21.3 10 32 10s16.5 5.5 15.7 15Z" fill={p.wear.base} />
      <Line d="M23.5 22c0-3.7 1-6.7 3-9M32 22V12.5M40.5 22c0-3.7-1-6.7-3-9" c={p.wear.dark} w={1} o={0.7} />
      <rect x="14.2" y="21.5" width="35.6" height="6.6" rx="3.3" fill={p.wear.light} />
      <Line d="M19.5 23.5v2.7M24.5 23.5v2.7M29.5 23.5v2.7M34.5 23.5v2.7M39.5 23.5v2.7M44.5 23.5v2.7" c={p.wear.base} w={1.1} />
    </>
  ),
} satisfies Record<string, Beast>;
