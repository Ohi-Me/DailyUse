/**
 * Shared pieces of the portraits, drawn for DailyUse on a 64 by 64 grid with the light coming from the upper left.
 * Groups with ch- classes move: ch-turn turns the face a little, ch-look moves the eyes, ch-eyes blinks.
 */
import { useId } from "react";
import type { Paint } from "@/lib/look";

export const INK = "#2a2230";
export const GOLD = "#e3ab3c";
export const GOLD_DARK = "#b9801f";
export const CREAM = "#fbf6ec";

/** Eyes of the animals and other creatures. */
export function Eyes({ x = 7.5, y = 35, r = 2.6, fill = INK }: { x?: number; y?: number; r?: number; fill?: string }) {
  return (
    <g className="ch-eyes" style={{ transformOrigin: `32px ${y}px` }}>
      <g className="ch-look">
        {[32 - x, 32 + x].map((cx) => (
          <g key={cx}>
            <ellipse cx={cx} cy={y} rx={r} ry={r * 1.12} fill={fill} />
            <circle cx={cx + r * 0.35} cy={y - r * 0.4} r={r * 0.32} fill="#fff" />
          </g>
        ))}
      </g>
    </g>
  );
}

export const Smile = ({ y = 46, w = 4 }: { y?: number; w?: number }) => (
  <path d={`M${32 - w} ${y}q${w / 2} ${w * 0.8} ${w} 0q${w / 2} ${w * 0.8} ${w} 0`} fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
);

/** A line. Most folds, strands and seams are one of these. */
export const Line = ({ d, c, w = 1, o }: { d: string; c: string; w?: number; o?: number }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={w} strokeOpacity={o} strokeLinecap="round" strokeLinejoin="round" />
);

/** The same drawing on the right as on the left. */
export const Both = ({ children }: { children: React.ReactNode }) => (
  <>
    {children}
    <g transform="matrix(-1 0 0 1 64 0)">{children}</g>
  </>
);

/** Round curls along an arc, from one angle to another (degrees, 270 is the top). */
export function Curls({ x = 32, y, rx, ry, r, from, to, n, fill }: { x?: number; y: number; rx: number; ry: number; r: number; from: number; to: number; n: number; fill: string }) {
  return (
    <g fill={fill}>
      {Array.from({ length: n }, (_, i) => {
        const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
        return <circle key={i} cx={(x + rx * Math.cos(a)).toFixed(1)} cy={(y + ry * Math.sin(a)).toFixed(1)} r={r} />;
      })}
    </g>
  );
}

/** A plait: pairs of leaves that get smaller towards the tie. */
export function Plait({ at, tone, tie }: { at: [number, number][]; tone: { base: string; dark: string; light: string }; tie: string }) {
  const end = at[at.length - 1];
  return (
    <g>
      <path d={`M${end[0] - 1.4} ${end[1] + 3.2}c-.9 2.4-.6 4.3.7 5.8.3-.9.5-1.5.8-1.9.3.4.5 1 .8 1.9 1.3-1.5 1.5-3.4.5-5.8Z`} fill={tone.base} />
      {at.map(([x, y], i) => {
        const s = 1 - i * 0.06;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M.4-2.8c-3 .1-4.7 2.3-3.7 5.6C-.3 2.8 1.3.8.4-2.8Z" fill={tone.base} />
            <path d="M-.4-2.8c3 .1 4.7 2.3 3.7 5.6C.3 2.8-1.3.8-.4-2.8Z" fill={tone.dark} />
            <path d="M-2.5-.3c.3-.8.9-1.3 1.7-1.5" fill="none" stroke={tone.light} strokeWidth=".7" strokeLinecap="round" />
          </g>
        );
      })}
      <rect x={end[0] - 1.9} y={end[1] + 2} width="3.8" height="1.9" rx=".9" fill={tie} />
    </g>
  );
}

/** Small white blossoms, as worn in the hair. */
export const Blossoms = ({ at, r = 1.45 }: { at: [number, number][]; r?: number }) => (
  <>
    {at.map(([x, y]) => (
      <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cy={-r * 0.62} rx={r * 0.5} ry={r * 0.66} transform={`rotate(${a})`} fill="#fffaf0" />
        ))}
        <circle r={r * 0.36} fill="#f1c24e" />
      </g>
    ))}
  </>
);

/** Shape of each kind of head, and where its features sit. */
export const HEADS = {
  woman: {
    face: "M19.6 26c0-8.6 5.3-14 12.4-14s12.4 5.4 12.4 14c0 4.6-1 8.6-3.2 12-2.3 3.6-5.6 6.2-9.2 6.2s-6.9-2.6-9.2-6.2c-2.2-3.4-3.2-7.4-3.2-12Z",
    neck: "M27.6 39.5h8.8v10.3c0 2.5-8.8 2.5-8.8 0Z",
    chin: "M27.6 40c1.3 1.7 2.7 2.6 4.4 2.6s3.1-.9 4.4-2.6v5.3c-1.2 1.7-2.7 2.6-4.4 2.6s-3.2-.9-4.4-2.6Z",
    ear: [19.3, 29.8, 2.1, 3.3],
    eye: [5.8, 28.7, 1.75],
    brow: 24,
    nose: 33.2,
    mouth: 37.3,
    cheek: [7.3, 34, 2.7],
  },
  man: {
    face: "M19.4 25.5c0-8.5 5.4-13.5 12.6-13.5s12.6 5 12.6 13.5v5.5c0 3.9-1 7-3.3 9.5-2.5 2.7-5.8 4.2-9.3 4.2s-6.8-1.5-9.3-4.2c-2.3-2.5-3.3-5.6-3.3-9.5Z",
    neck: "M26.4 39.5h11.2v10c0 2.9-11.2 2.9-11.2 0Z",
    chin: "M26.4 40c1.7 1.9 3.5 2.9 5.6 2.9s3.9-1 5.6-2.9v5.3c-1.6 1.9-3.5 2.9-5.6 2.9s-4-1-5.6-2.9Z",
    ear: [19, 29.8, 2.3, 3.5],
    eye: [5.8, 28.6, 1.7],
    brow: 23.8,
    nose: 33.4,
    mouth: 37.8,
    cheek: [7.5, 34.3, 2.6],
  },
  kid: {
    face: "M17.4 31c0-9.6 6.3-15.5 14.6-15.5S46.6 21.4 46.6 31c0 9-6.3 15.3-14.6 15.3S17.4 40 17.4 31Z",
    neck: "M28.3 43h7.4v8.6c0 2-7.4 2-7.4 0Z",
    chin: "M28.3 43c1 1.1 2.3 1.7 3.7 1.7s2.7-.6 3.7-1.7v4.3c-1 1.2-2.3 1.8-3.7 1.8s-2.7-.6-3.7-1.8Z",
    ear: [17.2, 33.6, 2.3, 3.2],
    eye: [6.5, 33.2, 2.15],
    brow: 27.2,
    nose: 37.3,
    mouth: 40.2,
    cheek: [8.7, 38.3, 3],
  },
  baby: {
    face: "M14.6 34.5c0-10.3 7.6-17 17.4-17s17.4 6.7 17.4 17c0 8.2-7.2 13.7-17.4 13.7S14.6 42.7 14.6 34.5Z",
    neck: "M28 46h8v7h-8Z",
    chin: "M28 47.2c2.5 1.2 5.5 1.2 8 0v3h-8Z",
    ear: [14.6, 36, 2.5, 3.2],
    eye: [7.3, 36, 2.35],
    brow: 30,
    nose: 39.7,
    mouth: 42.1,
    cheek: [10.2, 41, 3.4],
  },
} as const;
export type HeadKind = keyof typeof HEADS;

export type Mouth = "smile" | "lips" | "grin" | "laugh" | "gap" | "teeth" | "none";

function MouthArt({ kind, y, lip }: { kind: Mouth; y: number; lip: string }) {
  const t = `translate(32 ${y})`;
  switch (kind) {
    case "lips":
      return (
        <g transform={t}>
          <path d="M-3.9.1c1.5-.9 2.7-1.4 3.5-.8.3.2.5.2.8 0 .8-.6 2-.1 3.5.8C2.7 2 1.4 2.8 0 2.8S-2.7 2-3.9.1Z" fill={lip} />
          <Line d="M-3.9.1C-1.5.9 1.5.9 3.9.1" c={INK} w={0.5} o={0.45} />
        </g>
      );
    case "grin":
      return (
        <g transform={t}>
          <path d="M-4.6-.9c3 .8 6.2.8 9.2 0C4.3 2.3 2.5 3.9 0 3.9S-4.3 2.3-4.6-.9Z" fill="#6d2330" />
          <path d="M-4.5-.8c3 .8 6 .8 9 0L4.2.8C1.5 1.4-1.5 1.4-4.2.8Z" fill="#fff" />
          <path d="M-2.2 3.2c1.3-1.1 3.1-1.1 4.4 0-1.2.9-3.2.9-4.4 0Z" fill="#e4737c" />
        </g>
      );
    case "laugh":
    case "gap":
    case "teeth":
      return (
        <g transform={t}>
          <path d="M-3.9-.7h7.8C3.7 2.6 2.2 4 0 4s-3.7-1.4-3.9-4.7Z" fill="#6d2330" stroke="#6d2330" strokeWidth=".6" strokeLinejoin="round" />
          <path d={kind === "gap" ? "M-3.3-.7h2.7v1.6h-2.3ZM1-.7h2.3L2.9.9H1Z" : kind === "teeth" ? "M-1.5-.7h1.35v1.4h-1.35ZM.15-.7H1.5V.7H.15Z" : "M-3.2-.7h6.4L2.9.6h-5.8Z"} fill="#fff" />
          <path d="M-2 3.2c1.2-1.3 2.8-1.3 4 0-1.2.9-2.8.9-4 0Z" fill="#e4737c" />
        </g>
      );
    case "smile":
      return <g transform={t}><Line d="M-3.7-.2C-1.7 2 1.7 2 3.7-.2" c={lip} w={1.35} /></g>;
    default:
      return null;
  }
}

/** Round glasses on eyes that sit x to each side of the middle, with arms reaching out to `to`. */
export function Glasses({ x, y, r, to, c = "#3a3247" }: { x: number; y: number; r: number; to?: number; c?: string }) {
  return (
    <g fill="none" stroke={c} strokeWidth="1.05" strokeLinecap="round">
      {[-1, 1].map((s) => (
        <circle key={s} cx={32 + s * x} cy={y + 0.2} r={r} fill="#fff" fillOpacity=".16" />
      ))}
      <path d={`M${32 - x + r} ${y}q${x - r}-1.1 ${2 * (x - r)} 0`} />
      {to !== undefined && <path d={`M${32 - x - r} ${y - 0.6}L${to} ${y - 1.2}M${32 + x + r} ${y - 0.6}L${64 - to} ${y - 1.2}`} />}
    </g>
  );
}

export interface PersonArt {
  head: HeadKind;
  /** Hair behind everything else. */
  back?: React.ReactNode;
  clothes: React.ReactNode;
  /** The outline of the hair over the forehead. It also throws a soft shadow on the face. */
  hair?: string;
  /** Its colour, when it is a cap or a cloth instead of hair. */
  hairFill?: string;
  /** Strands and shine on that hair. */
  strands?: React.ReactNode;
  /** Beard and moustache, under the eyes and nose. */
  beard?: React.ReactNode;
  /** On the face and turning with it: a bindi, freckles, a mask. */
  mark?: React.ReactNode;
  /** In front of everything: earrings, plaits, hats. */
  front?: React.ReactNode;
  mouth?: Mouth;
  lashes?: boolean;
  /** How thick the eyebrows are; 0 leaves them out. */
  brow?: number;
  browColour?: string;
  ears?: boolean;
  /** The clothes come up to the chin, so its shadow falls behind them. */
  high?: boolean;
  /** Colour of the glasses, when worn. */
  frame?: string;
  /** Over the eyes and moving with them, such as an eye patch. */
  over?: React.ReactNode;
}

/** Puts a portrait together in the right order, with the same light on every face. */
export function Person({ paint, art }: { paint: Paint; art: PersonArt }) {
  const clip = useId();
  const h = HEADS[art.head], { skin, hair } = paint;
  const [ex, ey, er] = h.eye, [cx, cy, cr] = h.cheek, [ax, ay, arx, ary] = h.ear;
  const brow = art.brow ?? 1.2, young = art.head === "kid" || art.head === "baby";
  return (
    <>
      {art.back}
      <path d={h.neck} fill={art.high ? skin.dark : skin.base} />
      {art.clothes}
      {!art.high && <path d={h.chin} fill={skin.dark} />}
      {art.ears !== false && (
        <Both>
          <ellipse cx={ax} cy={ay} rx={arx} ry={ary} fill={skin.base} />
          <Line d={`M${ax - 0.8} ${ay - 1.4}c1.2.2 1.7 1.3.9 2.5`} c={skin.dark} w={0.8} />
        </Both>
      )}
      <clipPath id={clip}>
        <path d={h.face} />
      </clipPath>
      <path d={h.face} fill={skin.base} />
      <g clipPath={`url(#${clip})`}>
        {/* Soft shade down the far side of the face, and under the hair. */}
        <path d="M41.5 8c3.5 9 3.3 26-6.5 40h16V8Z" fill={skin.dark} opacity=".28" />
        {art.hair && <path d={art.hair} transform="translate(.3 1.5)" fill={skin.dark} opacity=".6" />}
        <g className="ch-turn">
          {[-1, 1].map((s) => (
            <ellipse key={s} cx={32 + s * cx} cy={cy} rx={cr} ry={cr * 0.72} fill={skin.blush} opacity=".38" />
          ))}
        </g>
        {art.beard}
      </g>
      <g className="ch-turn">
        {art.mark}
        {brow > 0 &&
          [-1, 1].map((s) => (
            <path
              key={s}
              d={young ? "M-2 .1C-.9-.9.9-1 2.1.3" : "M-3 .1C-1.2-1.1 1.1-1 3 .8"}
              transform={`matrix(${s} 0 0 1 ${32 + s * ex} ${h.brow})`}
              fill="none"
              stroke={art.browColour ?? hair.dark}
              strokeWidth={brow}
              strokeLinecap="round"
            />
          ))}
        <Line d={young ? `M31.1 ${h.nose}c.5.6 1.3.6 1.8 0` : `M32.5 ${h.nose - 2.2}c.5 1.2 1 2.1.7 2.7-.3.5-1.1.6-1.9.3`} c={skin.dark} w={young ? 1.1 : 1.05} />
        <MouthArt kind={art.mouth ?? "smile"} y={h.mouth} lip={skin.lip} />
        <g className="ch-eyes" style={{ transformOrigin: `32px ${ey}px` }}>
          <g className="ch-look">
            {[-1, 1].map((s) => (
              <g key={s} transform={`translate(${32 + s * ex} ${ey})`}>
                <ellipse rx={er} ry={er * 1.18} fill={INK} />
                <circle cx={er * 0.34} cy={-er * 0.42} r={er * 0.34} fill="#fff" />
                {art.lashes && <path d={young ? "M1.7-1.7l1.3-.9M2.2-.6l1.5-.4" : "M-2-1.1C-1.3-2.6 1-2.9 2.1-1.5l1.2-.8"} transform={`scale(${s} 1)`} fill="none" stroke={INK} strokeWidth={young ? 0.85 : 0.95} strokeLinecap="round" strokeLinejoin="round" />}
              </g>
            ))}
          </g>
        </g>
        {paint.glasses && <Glasses x={ex} y={ey} r={young ? 5.2 : 4.5} to={ax + 0.8} c={art.frame} />}
        {art.over}
      </g>
      {art.hair && <path d={art.hair} fill={art.hairFill ?? hair.base} />}
      {art.strands}
      {art.front}
    </>
  );
}
