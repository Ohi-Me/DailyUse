/** Children in their favourite clothes, and people from stories, drawn for DailyUse. */
import { Arms, PARTED_KID, RoundNeck, Shine, TIED, Torso } from "./clothes";
import { Both, Curls, GOLD, GOLD_DARK, Line } from "./parts";
import type { Draw } from "./people";

/** A few tufts of hair that show under a hood. */
const TUFTS = "M17.3 32c-1.2-11.3 4.7-17.5 14.7-17.5S47.9 20.7 46.7 32c-1.5-4.1-3.5-6.8-6.1-8.1-1.8.9-3.7 1-5.6.3-.9.8-2 1.3-3.4 1.4.2-.8.1-1.6-.2-2.3-3.7 1.7-7.5 1.9-11.2.6-1.4 1.9-2.4 4.6-2.9 8.1Z";

/** The edge of a hood: one ring around the whole face. */
const RING = "M32 12.9c-10.1 0-16.6 6.5-16.6 17.8 0 11.2 6.9 19.4 16.6 19.4s16.6-8.2 16.6-19.4c0-11.3-6.5-17.8-16.6-17.8Z";
const Rim = ({ c }: { c: string }) => <path d={RING} fill="none" stroke={c} strokeWidth="4.4" />;

/** Hair beside the cheeks, inside the hood. */
const Locks = ({ c }: { c: string }) => (
  <Both>
    <path d="M17 28.5c-.7 6.3.7 11.8 4.2 16.5 1.1-5.2.5-10.5-1.7-15.9Z" fill={c} />
  </Both>
);

/** A flower with five round petals. */
const Flower = ({ x, y, c, r = 2.5 }: { x: number; y: number; c: string; r?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 72, 144, 216, 288].map((a) => (
      <circle key={a} cy={-r * 0.62} r={r * 0.56} transform={`rotate(${a})`} fill={c} />
    ))}
    <circle r={r * 0.42} fill="#ffd668" />
  </g>
);

const Spark = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <path d="M0-2.8Q.4-.4 2.8 0 .4.4 0 2.8-.4.4-2.8 0-.4-.4 0-2.8Z" transform={`translate(${x} ${y}) scale(${s})`} fill="#ffd668" />;

export const DRESS_UP = {
  "girl-raincoat": (p) => ({
    head: "kid",
    mouth: "laugh",
    lashes: true,
    ears: false,
    back: (
      <>
        <path d="M32 6.8C19 6.8 10.9 15.5 10.9 29c0 10.3 3.8 18.8 10.6 26h21c6.8-7.2 10.6-15.7 10.6-26C53.1 15.5 45 6.8 32 6.8Z" fill={p.wear.base} />
        <path d="M36 7.1c10.7 1.5 17.1 9.7 17.1 21.9 0 10.3-3.8 18.8-10.6 26h-5C51.5 42 50 18.5 36 7.1Z" fill={p.wear.dark} opacity=".45" />
        <path d="M32 11.5c-10.2 0-17 6.9-17 18.4 0 7.7 2.5 13.5 6.6 17.6h20.8c4.1-4.1 6.6-9.9 6.6-17.6 0-11.5-6.8-18.4-17-18.4Z" fill={p.wear.dark} />
      </>
    ),
    clothes: (
      <>
        <Torso of="kid" fill={p.wear.base} />
        <Arms of="kid" c={p.wear.dark} />
        <path d="M21.5 50.3c2.9 3.5 6.4 5.2 10.5 5.2s7.6-1.7 10.5-5.2l-2.5-3H24Z" fill={p.wear.dark} />
        <Line d="M32 55.5V64" c={p.wear.dark} w={1.05} />
        <path d="M28.7 59.3h6.6M28.7 62.8h6.6" stroke="#fffaf0" strokeWidth="1.7" strokeLinecap="round" />
      </>
    ),
    hair: TUFTS,
    strands: <Shine d="M21.3 21.5c1.9-2.9 4.9-4.7 9-5.3" t={p.hair} />,
    front: (
      <>
        <Locks c={p.hair.base} />
        <Rim c={p.wear.base} />
        <Line d="M16.9 24c1.7-5.1 5.3-8.5 10.5-9.9" c={p.wear.light} w={1.35} />
        <path d="M22.5 10.3c-.9 1.2-1.3 2-1.3 2.6 0 .8.6 1.3 1.3 1.3s1.3-.5 1.3-1.3c0-.6-.4-1.4-1.3-2.6ZM42.3 8.9c-.9 1.2-1.3 2-1.3 2.6 0 .8.6 1.3 1.3 1.3s1.3-.5 1.3-1.3c0-.6-.4-1.4-1.3-2.6ZM49.7 21.7c-.9 1.2-1.3 2-1.3 2.6 0 .8.6 1.3 1.3 1.3s1.3-.5 1.3-1.3c0-.6-.4-1.4-1.3-2.6Z" fill="#e4f4ff" />
      </>
    ),
  }),
  "boy-dino": (p) => ({
    head: "kid",
    mouth: "gap",
    ears: false,
    back: (
      <>
        <g fill="#ffd668" stroke="#ffd668" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M28 8.5 32 1.4l4 7.1Z" />
          <Both>
            <path d="m14.9 17.5-5.2-4.7 7.5-1.4ZM11.5 29.5l-6.2-3.2 6.7-3.5Z" />
          </Both>
        </g>
        <path d="M32 6.3C18.8 6.3 10.6 15.2 10.6 28.8c0 10.5 3.9 19.1 10.9 26.2h21c7-7.1 10.9-15.7 10.9-26.2C53.4 15.2 45.2 6.3 32 6.3Z" fill={p.wear.base} />
        <path d="M37 6.7c10.3 1.7 16.4 10 16.4 22.1 0 10.5-3.9 19.1-10.9 26.2h-5C51.7 42 50.5 18 37 6.7Z" fill={p.wear.dark} opacity=".45" />
        <path d="M32 11.5c-10.2 0-17 6.9-17 18.4 0 7.7 2.5 13.5 6.6 17.6h20.8c4.1-4.1 6.6-9.9 6.6-17.6 0-11.5-6.8-18.4-17-18.4Z" fill={p.wear.dark} />
      </>
    ),
    clothes: (
      <>
        <Torso of="kid" fill={p.wear.base} />
        <Arms of="kid" c={p.wear.dark} />
        <path d="M23.5 64c.2-5.7 3-9.3 8.5-9.3s8.3 3.6 8.5 9.3Z" fill="#fff1cd" />
        <Line d="M25.2 58.7c4.5 1 9.1 1 13.6 0M24 62.5c5.3 1 10.7 1 16 0" c="#e3c78e" w={1} />
      </>
    ),
    hair: TUFTS,
    strands: <Shine d="M21.3 21.5c1.9-2.9 4.9-4.7 9-5.3" t={p.hair} />,
    front: (
      <>
        <Rim c={p.wear.base} />
        <g fill="#fff">
          {[[32, 15, 0], [25.3, 16.5, -26], [38.7, 16.5, 26], [20.1, 20.7, -51], [43.9, 20.7, 51]].map(([x, y, a]) => (
            <path key={x} d="M-2.1-.8h4.2L0 3Z" transform={`translate(${x} ${y}) rotate(${a})`} />
          ))}
        </g>
        <Both>
          <circle cx="21.7" cy="8.8" r="4.7" fill={p.wear.base} />
          <circle cx="21.7" cy="8.8" r="3" fill="#fff" />
          <circle cx="22.3" cy="9.2" r="1.6" fill="#2a2230" />
          <circle cx="22.9" cy="8.5" r=".55" fill="#fff" />
        </Both>
      </>
    ),
  }),
  "girl-ponytail": (p) => ({
    head: "kid",
    mouth: "laugh",
    lashes: true,
    back: (
      <>
        <path d="M35.5 15.5c1.7-7.3 7.7-12 14.3-10.6 7.9 1.7 11.3 10.2 8.6 19.7-1.1 3.8-3.3 6.9-6.3 8.9.6-3.5.3-6.6-1-9.3-.5 2.8-1.7 5-3.5 6.7.1-6.3-3.2-12.2-12.1-15.4Z" fill={p.hair.base} />
        <path d="M54 7.2c4.7 3.4 6.5 10 4.4 17.4-1.1 3.8-3.3 6.9-6.3 8.9.6-3.5.3-6.6-1-9.3 4.5-4.8 5.5-10.7 2.9-17Z" fill={p.hair.dark} />
        <Line d="M42 11.8c2.9-2.9 6.3-3.4 9.3-1.4M44.9 14.9c2-.7 3.9-.2 5.3 1.4" c={p.hair.light} w={1.15} o={0.8} />
      </>
    ),
    clothes: (
      <>
        <Torso of="kid" fill={p.wear.base} />
        <Both>
          <path d="M14.2 57.7c2.2-2.7 5.6-4.4 10.2-5.1l1.3-.4-.2 2.7c-4.4.5-7.9 2-10.4 4.6Z" fill="#fff" />
          <Line d="M20.8 64c0-1.7-.2-3.2-.7-4.5" c={p.wear.dark} />
        </Both>
        <RoundNeck p={p} y={2.6} w={-1.6} band="#fff" />
        <path d="m32 57.3 1.3 2.5 2.8.4-2 2 .5 2.8-2.6-1.3-2.6 1.3.5-2.8-2-2 2.8-.4Z" fill="#fff" />
      </>
    ),
    hair: "M17 33.5C15.3 21 21 13 32 13s16.7 8 15 20.5c-1.1-5-3.2-8.6-6.5-10.9-3.3-2.2-7-3.3-11.3-3.2-5.7 1.8-9.7 6.3-12.2 14.1Z",
    strands: (
      <>
        <Shine d="M20.3 24.3c2.8-5 7.4-8 13.8-9" t={p.hair} />
        <Line d="M44.7 25c-1.5-4.6-4-8-7.6-10.2M39.9 21c-1.7-2.7-4-4.7-6.8-6" c={p.hair.dark} w={0.9} />
        <ellipse cx="37.9" cy="13" rx="3.4" ry="2.8" transform="rotate(38 37.9 13)" fill={p.wear.base} />
        <Line d="M36.3 11.3c1.3.5 2.4 1.3 3.3 2.5" c={p.wear.light} w={0.95} />
        <g transform="translate(21.3 21) rotate(-52)">
          <rect x="-3" y="-1" width="6" height="2" rx="1" fill={p.wear.light} />
        </g>
      </>
    ),
  }),
  "toddler-bunny": (p) => ({
    head: "baby",
    mouth: "teeth",
    brow: 1,
    ears: false,
    back: (
      <>
        <Both>
          <path d="M24.5 17.5C18.3 14 15 8.5 15.6 1.7 21.7 2.3 26.3 6.7 28.3 14Z" fill={p.wear.light} />
          <path d="M24.7 14.8c-3.7-2.3-5.9-5.5-6.3-9.3 3.4 1 6 3.7 7.5 7.9Z" fill={p.wear.base} />
        </Both>
        <path d="M32 10.5C17.5 10.5 8 20 8 33.7c0 9.3 4.7 16.8 13 21.8h22c8.3-5 13-12.5 13-21.8C56 20 46.5 10.5 32 10.5Z" fill={p.wear.light} />
        <path d="M38.5 11.2C49.5 13.5 56 21.7 56 33.7c0 9.3-4.7 16.8-13 21.8h-3C53 43 52 24 38.5 11.2Z" fill={p.wear.base} opacity=".35" />
      </>
    ),
    clothes: (
      <>
        <path d="M14.5 64c.5-7.3 5.7-11.7 17.5-11.7S49 56.7 49.5 64Z" fill={p.wear.light} />
        <Both>
          <Line d="M30.5 53c-.5 2.3-1.7 4.2-3.5 5.7" c={p.wear.dark} w={1.05} />
          <circle cx="26.3" cy="59.7" r="2" fill="#fffaf5" />
        </Both>
        <Line d="M32 54.5V64" c={p.wear.base} w={0.9} />
      </>
    ),
    front: (
      <>
        <path d="M32 15.2c-11.7 0-19 7.1-19 18.3 0 10 7.6 17 19 17s19-7 19-17c0-11.2-7.3-18.3-19-18.3Z" fill="none" stroke="#fffaf5" strokeWidth="3.6" />
        <Curls y={33} rx={19} ry={17.6} r={2.9} from={0} to={345} n={24} fill="#fffaf5" />
        <Line d="M31.2 19.6c-1.9 3.3.3 6.5 3.2 5.7 2.4-.7 2.2-3.9-.1-4.2" c={p.hair.base} w={1.8} />
      </>
    ),
  }),

  queen: (p) => ({
    head: "woman",
    mouth: "lips",
    lashes: true,
    back: (
      <>
        <Curls y={53.5} rx={20} ry={16.5} r={2.7} from={188} to={352} n={12} fill="#fffaf0" />
        <path d="M11.5 54c.3-10.3 8.1-17.5 20.5-17.5S52.2 43.7 52.5 54L40 57H24Z" fill="#fffaf0" />
        <Line d="M29 51 14.7 46.7M29.5 49.5 19.7 40.5M34.5 49.5l9.8-9M35 51l14.3-4.3" c="#e2d6c2" w={0.95} />
        <ellipse cx="32" cy="11.5" rx="10" ry="7.5" fill={p.hair.dark} />
        <path d={TIED} fill={p.hair.dark} />
      </>
    ),
    clothes: (
      <>
        <Torso of="woman" fill={p.wear.base} />
        <Arms of="woman" c={p.wear.dark} />
        <path d="M24 49.9c1.3 5.7 4 8.6 8 8.6s6.7-2.9 8-8.6l-3.6-1.9v-1h-8.8v1Z" fill={p.skin.base} />
        <Line d="M23.5 50.3c1.4 6.3 4.3 9.5 8.5 9.5s7.1-3.2 8.5-9.5" c={GOLD} w={1.5} />
        <Line d="M27.3 49.3c.8 2.9 2.4 4.3 4.7 4.3s3.9-1.4 4.7-4.3" c={GOLD} w={1.05} />
        <circle cx="32" cy="54.3" r="1.6" fill={GOLD} />
        <circle cx="32" cy="54.3" r=".85" fill={p.wear.light} />
      </>
    ),
    hair: "M18.5 28.5c-1-10.9 4.2-17 13.5-17s14.5 6.1 13.5 17c-2.5-6-6.9-9.3-13.5-9.9-6.6.6-11 3.9-13.5 9.9Z",
    strands: (
      <>
        <Shine d="M20.5 21.5c1.2-2.5 3-4.3 5.4-5.4" t={p.hair} />
        <Line d="M30.7 18.5c-3.3.5-6.2 1.9-8.5 4.2M33.3 18.5c3.3.5 6.2 1.9 8.5 4.2" c={p.hair.dark} w={0.85} />
      </>
    ),
    front: (
      <>
        <path d="M20 15.7 17.7 5l6.7 4.3L32 1.7l7.6 7.6L46.3 5 44 15.7c-7.7-2-16.3-2-24 0Z" fill={GOLD} />
        <path d="M37 6.7 39.6 9.3 46.3 5 44 15.7c-1.7-.4-3.4-.8-5.1-1Z" fill={GOLD_DARK} opacity=".4" />
        <path d="M20 15.7c7.7-2 16.3-2 24 0l-.6 3.2c-7.3-1.8-15.5-1.8-22.8 0Z" fill={GOLD_DARK} />
        <g fill="#fff6dc">
          <circle cx="17.7" cy="4.7" r="1.45" />
          <circle cx="32" cy="1.9" r="1.6" />
          <circle cx="46.3" cy="4.7" r="1.45" />
        </g>
        <path d="m32 6.9 2.1 3-2.1 3-2.1-3Z" fill={p.wear.base} />
        <Both>
          <circle cx="25" cy="11.9" r="1.25" fill={p.wear.light} />
          <circle cx="18.9" cy="34.3" r=".95" fill={GOLD} />
          <circle cx="18.9" cy="37" r="1.5" fill="#fffaf0" />
        </Both>
      </>
    ),
  }),
  fairy: (p) => ({
    head: "kid",
    mouth: "smile",
    lashes: true,
    ears: false,
    back: (
      <>
        <Both>
          <path d="M27.5 45.5C14 46.5 4 38.7 2 25.3c-.5-3.6 2.4-5.5 5.7-4.1 9.9 4.1 17 12.3 19.8 24.3Z" fill="#b9e0ff" stroke="#fff" strokeWidth=".9" />
          <path d="M27 48c-9.7-2.7-18.3.4-21.7 8.5-1 2.5.4 4.5 2.9 4.8C17 62.3 24 57 27 48Z" fill="#dccbff" stroke="#fff" strokeWidth=".9" />
          <Line d="M7 26c6 3.5 11.2 8.5 15.5 15M5.7 31c3.5 1.3 7 3.3 10.3 6M10 57.3c4-3 8.5-5.2 13.5-6.5" c="#fff" w={0.95} />
        </Both>
        <path d="M32 12.5c-11.5 0-18 7.1-18.2 18-.1 6.3-1.3 11.2-3.5 15.5 3.3 4.1 8 5.5 13.1 4.7h17.2c5.1.8 9.8-.6 13.1-4.7-2.2-4.3-3.4-9.2-3.5-15.5-.2-10.9-6.7-18-18.2-18Z" fill={p.hair.dark} />
      </>
    ),
    clothes: (
      <>
        <Torso of="kid" fill={p.wear.base} />
        <Both>
          <path d="M32 58c-1.5-4-4.5-6.3-8.5-6.7-3.5 1.3-5.9 3.7-7 7 4.3 2.9 11 2.9 15.5-.3Z" fill={p.wear.light} />
          <Line d="M29.3 56.5c-2-2-4.5-3.2-7.5-3.5" c={p.wear.dark} w={0.8} o={0.6} />
        </Both>
        <path d="M28.3 49v2.3L32 56l3.7-4.7V49Z" fill={p.skin.base} />
        <Flower x={32} y={57} c="#ffb1cb" r={2} />
      </>
    ),
    hair: PARTED_KID,
    strands: <Shine d="M19.3 26.5c1.5-4 4.3-6.7 8.3-8.2" t={p.hair} />,
    front: (
      <>
        <Both>
          <path d="M17 28.5c-.5 6.3-1.9 11.5-4.2 15.7 2.9 2.2 5.7 2.1 8-.4-.5-5-1.7-10.1-3.8-15.3Z" fill={p.hair.base} />
          <path d="M18.7 31.5c-2.9-2.9-6.3-4.3-10-4.1 1.1 5 4.5 8.5 10.2 10.2Z" fill={p.skin.base} />
          <Line d="M11.7 29.5c2.2.7 4 2.1 5.3 4.2" c={p.skin.dark} w={0.9} />
        </Both>
        <path d="M17.5 24.5c3.3-5.7 8.1-8.6 14.5-8.6s11.2 2.9 14.5 8.6" fill="none" stroke="#4aa883" strokeWidth="1.5" strokeLinecap="round" />
        <Flower x={18.9} y={21.9} c="#ffd0df" />
        <Flower x={25} y={17} c="#fff" />
        <Flower x={32} y={15.2} c="#ff9fbe" r={3} />
        <Flower x={39} y={17} c="#fff" />
        <Flower x={45.1} y={21.9} c="#ffd0df" />
        <Spark x={52.5} y={15} />
        <Spark x={10.5} y={16.5} s={0.75} />
      </>
    ),
  }),
  ninja: (p) => ({
    head: "kid",
    mouth: "none",
    ears: false,
    high: true,
    back: (
      <>
        <g transform="rotate(32 46 32)">
          <rect x="44" y="10" width="4" height="18" rx="1.5" fill="#2a2230" />
          <Line d="m44.5 13.5 3 2M44.5 17.5l3 2M44.5 21.5l3 2" c={GOLD} w={0.95} />
          <ellipse cx="46" cy="27.5" rx="4.7" ry="1.7" fill={GOLD} />
          <rect x="44.3" y="28.5" width="3.4" height="24" fill="#40384a" />
        </g>
        <path d="M46.5 24.5c4.7-2.3 8.9-2.2 12.7.4-2.9 1.3-5 2.9-6.2 4.9.3 2.3-.2 4.8-1.7 7.5-3.3-3.3-5-7.5-4.8-12.8Z" fill="#b83a34" />
      </>
    ),
    clothes: (
      <>
        <Torso of="kid" fill={p.wear.base} />
        <Arms of="kid" c={p.wear.dark} />
        <path d="M39.7 50.5 25.5 64h6.2l11-11.7Z" fill={p.wear.dark} />
        <path d="M24.3 50.5 38.5 64h-6.2l-11-11.7Z" fill={p.wear.light} opacity=".75" />
      </>
    ),
    front: (
      <>
        <path d="M16.7 36.3c4.8 2.5 9.9 3.7 15.3 3.7s10.5-1.2 15.3-3.7c.7 9.2-5.7 15.4-15.3 15.4s-16-6.2-15.3-15.4Z" fill={p.wear.base} />
        <Line d="M20 42.3c3.8 1.8 7.8 2.7 12 2.7M23.3 47c2.8 1.1 5.7 1.6 8.7 1.6M44.5 42c-1.5.8-3 1.4-4.6 1.9" c={p.wear.dark} w={1.05} o={0.85} />
        <path d="M32 10.5c-11.9 0-18.6 7.6-17.9 21.3.1 3.3.9 6.2 2.5 8.7l1.9-3.3c-.9-2.5-1.2-5-.9-7.4 4.5-3.7 9.3-5.5 14.4-5.5s9.9 1.8 14.4 5.5c.3 2.4 0 4.9-.9 7.4l1.9 3.3c1.6-2.5 2.4-5.4 2.5-8.7.7-13.7-6-21.3-17.9-21.3Z" fill={p.wear.base} />
        <path d="M38 11.1c8.4 2 12.5 9.3 11.9 20.7-.1 3.3-.9 6.2-2.5 8.7l-1.9-3.3c1.9-9 0-18.7-7.5-26.1Z" fill={p.wear.dark} opacity=".5" />
        <path d="M14.7 23.7c5.1-3.8 10.9-5.7 17.3-5.7s12.2 1.9 17.3 5.7l.6 5.3c-5.4-3.7-11.3-5.5-17.9-5.5S19.5 25.3 14.1 29Z" fill="#d8483f" />
        <path d="M26 18.7c4-.9 8-.9 12 0l.5 5.5c-4.3-.9-8.7-.9-13 0Z" fill="#e6ebf5" />
        <path d="m32 19 .9 1.7 1.9.5-1.9.6L32 23.5l-.9-1.7-1.9-.6 1.9-.5Z" fill="#7d89a8" />
        <Line d="M19.5 17.5c2-2.9 4.9-4.7 8.7-5.4" c={p.wear.light} w={1.25} />
      </>
    ),
  }),
} satisfies Record<string, Draw>;
