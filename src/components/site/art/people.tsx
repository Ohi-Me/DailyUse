/** Portraits of people of every age, drawn for DailyUse. Skin, hair and clothes take the visitor's own colours. */
import type { Paint } from "@/lib/look";
import { Arms, BEARD, Buttons, Collar, Jhumka, Lapels, MOUSTACHE, PARTED, PARTED_KID, RoundNeck, Shine, StandCollar, Stripes, STUBBLE, Stud, TIED, Tie, Torso } from "./clothes";
import { Blossoms, Both, CREAM, Curls, GOLD, INK, Line, Plait, type PersonArt } from "./parts";

export type Draw = (p: Paint) => PersonArt;

const KIDS = {
  "girl-plaits": (p) => ({
    head: "kid",
    back: (
      <Both>
        <path d="M17 25c-2.5 4.3-3.5 8.7-3.2 13.3l4.7-1.3c-.3-3.7-.1-7.2.7-10.5Z" fill={p.hair.dark} />
      </Both>
    ),
    mouth: "laugh",
    lashes: true,
    clothes: (
      <>
        <Torso of="kid" fill="#fbf9f5" />
        <Both>
          <path d="M17.6 55.6c1.2-.8 2.6-1.5 4.2-1.9L25.6 64h-6.2Z" fill={p.wear.base} />
          <Line d="m21.8 53.7 3.8 10.3" c={p.wear.dark} w={0.9} />
        </Both>
        <Collar p={p} y={3.6} />
        <Tie c={p.wear.base} dark={p.wear.dark} />
      </>
    ),
    hair: PARTED_KID,
    strands: (
      <>
        <Shine d="M19.3 25.5c1.5-4.4 4.3-7.3 8.3-8.9" t={p.hair} />
        <Line d="M44.8 26.5c-1.3-3.6-3.5-6.1-6.6-7.8" c={p.hair.dark} w={0.9} />
      </>
    ),
    front: (
      <Both>
        <Plait at={[[14.9, 39.4], [14.1, 43.9], [13.6, 48.1]]} tone={p.hair} tie={p.wear.base} />
        <g transform="translate(13.5 51.4)" fill={p.wear.base}>
          <path d="M0 0c-1.7-2.3-4.3-2.5-4.6-.7-.3 1.9 2.3 3 4.6.7ZM0 0c1.7-2.3 4.3-2.5 4.6-.7.3 1.9-2.3 3-4.6.7Z" />
          <circle r="1" fill={p.wear.dark} />
        </g>
      </Both>
    ),
  }),
  "boy-tousled": (p) => ({
    head: "kid",
    mouth: "smile",
    brow: 1.35,
    clothes: (
      <>
        <Torso of="kid" fill={p.wear.base} />
        <Stripes />
        <RoundNeck p={p} y={2.6} w={-1.6} />
      </>
    ),
    hair: "M17.3 33c-3-10.8 1.8-19.9 12.8-20.9 1.7-2 4.6-2.7 7.2-1.7-1.1.5-1.7 1.1-2 1.9 8.9.7 13.8 9 11.4 20.7-1.3-1.9-2.1-4.2-2.4-6.9-2-.5-3.7-1.7-4.8-3.5-1.2 1.5-2.8 2.5-4.8 2.9 0-1.2-.5-2.3-1.4-3.2-2.7 2.9-7.1 4.4-12.5 4.2-1.8 1.5-2.9 3.5-3.5 6.5Z",
    strands: (
      <>
        <Shine d="M20.2 22.5c1.6-3.5 4.4-5.9 8.2-6.9" t={p.hair} />
        <Line d="M33.3 21.2c1.5-1.9 2.4-4 2.6-6.3M39.5 22.3c.5-2 .5-3.9-.1-5.7" c={p.hair.dark} w={0.95} />
      </>
    ),
    mark: (
      <g transform="translate(23 39.5) rotate(-22)">
        <rect x="-3" y="-1.3" width="6" height="2.6" rx="1.3" fill="#f4c18f" />
        <rect x="-1" y="-1.3" width="2" height="2.6" fill="#dd9c66" />
      </g>
    ),
  }),
  "girl-puffs": (p) => ({
    head: "kid",
    mouth: "gap",
    lashes: true,
    back: (
      <Both>
        <Curls x={14.9} y={17.3} rx={5.7} ry={5.7} r={3.7} from={0} to={330} n={12} fill={p.hair.base} />
        <circle cx="14.9" cy="17.3" r="6" fill={p.hair.base} />
        <Line d="M9.8 15.3c.8-2 2.2-3.3 4.1-3.9M12.4 18.3c.4-1.3 1.3-2.2 2.6-2.6" c={p.hair.light} w={0.95} o={0.7} />
      </Both>
    ),
    clothes: (
      <>
        <Torso of="kid" fill="#ffd97c" />
        <RoundNeck p={p} y={2.6} w={-1.6} band="#eebb4c" />
        <path d="M21.4 64c-.3-2.5-.2-5 .3-7.4 3.3 1 6.7 1.5 10.3 1.5s7-.5 10.3-1.5c.5 2.4.6 4.9.3 7.4Z" fill={p.wear.base} />
        <Both>
          <path d="M19.6 54.1c1-.4 2-.7 3-.9l1.2 4.7-2.3.3Z" fill={p.wear.base} />
          <circle cx="22.9" cy="58.3" r="1" fill={GOLD} />
        </Both>
        <path d="M28.6 60.7h6.8V64h-6.8Z" fill={p.wear.dark} />
      </>
    ),
    hair: "M32 14.3c-9 0-14.8 5.4-15.1 14.7 2.5-5.5 7.6-9 15.1-10.4 7.5 1.4 12.6 4.9 15.1 10.4-.3-9.3-6.1-14.7-15.1-14.7Z",
    strands: (
      <>
        <Line d="M32 15.4v2.9" c={p.skin.dark} w={0.8} />
        <Shine d="M20.6 22.3c1.7-2.3 4-3.9 6.9-4.9" t={p.hair} w={0.95} />
        <Both>
          <circle cx="19.5" cy="20.6" r="2" fill={p.wear.light} />
        </Both>
      </>
    ),
  }),
  "boy-curls": (p) => ({
    head: "kid",
    mouth: "laugh",
    back: <Curls y={27} rx={14.8} ry={11.5} r={4.3} from={170} to={370} n={10} fill={p.hair.dark} />,
    clothes: (
      <>
        <Torso of="kid" fill={p.wear.base} />
        <Arms of="kid" c={p.wear.dark} />
        <RoundNeck p={p} y={2.6} w={-1.6} />
        <Both>
          <path d="M18.7 54.9c1.2-.7 2.5-1.2 4-1.6L25 64h-4.3Z" fill="#37437f" />
          <Line d="M22.7 53.3 25 64" c="#28315f" w={0.9} />
        </Both>
      </>
    ),
    hair: "M17.4 30.5c-2.6-1.5-3-4.5-1.3-6.4-.9-2.9.7-5.4 3.4-5.7.3-2.9 2.9-4.6 5.5-3.7 1.3-2.5 4.6-3.2 6.7-1.5 2.2-1.6 5.3-1 6.6 1.3 2.7-.8 5.2.9 5.5 3.6 2.8.2 4.5 2.7 3.7 5.5 1.8 1.9 1.5 5-.9 6.9-.4-2-1.3-3.8-2.8-5.3-2.3 1.2-4.7 1-6.5-.6-1.7 1.7-4.2 2.1-6.3.9-2 1.4-4.6 1.1-6.2-.5-1.6.8-3.3.8-4.9.1-1.3 1.5-2.1 3.3-2.5 5.4Z",
    strands: (
      <>
        <Line d="M20 22.5c-.2-1.8.9-3.2 2.6-3.3M26.3 18.9c0-1.9 1.3-3.1 3.1-3M35 18.5c.5-1.7 2-2.5 3.6-2" c={p.hair.light} w={1} o={0.7} />
        <Line d="M24.3 23.8c1.3.1 2.4-.5 3-1.7M34.2 24c1.4 0 2.5-.8 2.9-2.1M41.2 23.5c1-.4 1.7-1.2 1.9-2.3" c={p.hair.dark} w={0.95} />
      </>
    ),
    mark: <path d="M22 37.7h.01M24.1 39h.01M25.8 37.3h.01M38.2 37.3h.01M39.9 39h.01M42 37.7h.01" stroke={p.skin.dark} strokeWidth="1.05" strokeLinecap="round" />,
  }),
  "girl-bob": (p) => ({
    head: "kid",
    mouth: "smile",
    lashes: true,
    ears: false,
    back: <path d="M32 13c-10.8 0-17 6.5-17 17v11.2c0 3.2 2 5 5 5h24.8c3 0 5-1.8 5-5V30C49 19.5 42.8 13 32 13Z" fill={p.hair.dark} />,
    clothes: (
      <>
        <Torso of="kid" fill={p.wear.base} />
        <Arms of="kid" c={p.wear.dark} />
        <path d="M28.3 49.5v1.3L32 57l3.7-6.2v-1.3Z" fill={p.skin.base} />
        <Both>
          <path d="M32 56.2c-1.9-1.9-3.2-3.9-3.9-6-3.3.6-5.9 1.9-7 3.7.1 3.4 2.5 5.5 5.8 5.2 3-.3 4.9-1.4 5.1-2.9Z" fill="#fff" />
          <Line d="M28.5 50.9c.7 1.9 1.9 3.7 3.5 5.3" c="#e3dfe6" w={0.7} />
        </Both>
        <circle cx="32" cy="57" r="1.05" fill={GOLD} />
      </>
    ),
    hair: "M32 12.3c-10.7 0-17 6.5-17 17.2 0 5 .1 9.4.3 13.2 2.4-3 3.5-8 3.5-15 4 .9 8.4 1.3 13.2 1.3s9.2-.4 13.2-1.3c0 7 1.1 12 3.5 15 .2-3.8.3-8.2.3-13.2 0-10.7-6.3-17.2-17-17.2Z",
    strands: (
      <>
        <path d="M18.5 21.6c8.3-3.3 18.7-3.3 27 0l.5 2.3c-8.7-3-19.3-3-28 0Z" fill={p.hair.light} opacity=".6" />
        <Line d="M27 23.8c-.3 1.7-.3 3.2 0 4.5M37 23.8c.3 1.7.3 3.2 0 4.5" c={p.hair.dark} w={0.9} />
        <g transform="translate(43 20.2) rotate(18)">
          <Blossoms at={[[0, 0]]} r={3.1} />
        </g>
      </>
    ),
    brow: 0,
  }),
  "boy-cap": (p) => ({
    head: "kid",
    hairFill: p.wear.base,
    mouth: "grin",
    back: (
      <Both>
        <path d="M17.2 27c-1.6 3.4-1.7 7-.4 10.3 1.5-1.7 2.3-4.3 2.4-7.9Z" fill={p.hair.base} />
      </Both>
    ),
    clothes: (
      <>
        <Torso of="kid" fill="#fbf9f5" />
        <Both>
          <path d="M13 64c0-6.6 4.6-10 11.4-11.4l-3 11.4Z" fill={p.wear.base} />
        </Both>
        <RoundNeck p={p} y={2.6} w={-1.6} band={p.wear.base} />
        <Line d="M30.2 59.6h3.7L31.5 64" c={p.wear.base} w={1.6} />
      </>
    ),
    hair: "M17.4 30.5c-1.3-11.3 4.6-18.3 14.6-18.3s15.9 7 14.6 18.3c-4.3-2.7-9.3-4-14.6-4s-10.3 1.3-14.6 4Z",
    strands: (
      <>
        <path d="M16.6 28.5c-.5-10.8 5.3-17.1 15.4-17.1s15.9 6.3 15.4 17.1c-5-1.9-10.2-2.8-15.4-2.8s-10.4.9-15.4 2.8Z" fill={p.wear.base} />
        <path d="M35.5 11.6c7.9 1.1 12.3 7.2 11.9 16.9-2-.8-4.1-1.4-6.2-1.8.6-6.3-1.3-11.3-5.7-15.1Z" fill={p.wear.dark} opacity=".55" />
        <Line d="M20.6 21.5c1.3-3.6 3.7-6 7.2-7" c={p.wear.light} w={1.2} o={0.8} />
        <path d="M16 28.9c4.3-3.7 9.6-5.5 16-5.5s11.7 1.8 16 5.5c1.4 1.3.6 2.7-1.2 2.3-10-2.1-19.6-2.1-29.6 0-1.8.4-2.6-1-1.2-2.3Z" fill={p.wear.dark} />
        <circle cx="32" cy="11.5" r="1.35" fill={p.wear.dark} />
        <path d="m32 15.9 1 2 2.2.3-1.6 1.6.4 2.2-2-1-2 1 .4-2.2-1.6-1.6 2.2-.3Z" fill="#fff" />
      </>
    ),
    brow: 0,
  }),
  baby: (p) => ({
    head: "baby",
    mouth: "teeth",
    brow: 1,
    clothes: (
      <>
        <path d="M15.5 64c.4-6.9 5.3-11.2 16.5-11.2S48.1 57.1 48.5 64Z" fill={p.wear.base} />
        <path d="M24.6 51.7c1.6 1.9 4.1 2.9 7.4 2.9s5.8-1 7.4-2.9c2.9.8 4 3.6 2.5 6.7-1.7 3.4-5 5.1-9.9 5.1s-8.2-1.7-9.9-5.1c-1.5-3.1-.4-5.9 2.5-6.7Z" fill="#fff" />
        <path d="M32 62.2c-2.8-1.7-3.7-3.2-2.9-4.5.7-1 2.1-1 2.9.1.8-1.1 2.2-1.1 2.9-.1.8 1.3-.1 2.8-2.9 4.5Z" fill={p.wear.base} />
      </>
    ),
    front: (
      <>
        <Line d="M30.4 18.6c-1.8-4.2 1-7.9 4.9-7.3 3.3.6 3.9 4.9.9 5.6-1.9.4-3-1.5-1.8-2.7" c={p.hair.base} w={1.9} />
        <Line d="M27 19.4c-.9-1.5-1-2.9-.3-4.2" c={p.hair.base} w={1.5} />
      </>
    ),
  }),
  "boy-patka": (p) => ({
    head: "kid",
    hairFill: p.wear.base,
    mouth: "laugh",
    brow: 1.35,
    clothes: (
      <>
        <Torso of="kid" fill="#8d95a8" />
        <Arms of="kid" c="#747c90" />
        <path d="M26.5 51.5 32 63.5l5.5-12Z" fill="#fff" />
        <Collar p={p} y={3.6} />
        <Tie c="#4c5a9c" dark="#37437f" />
      </>
    ),
    hair: "M16.7 30.3c-1.2-11 4.9-17.6 15.3-17.6s16.5 6.6 15.3 17.6c-4.5-4.2-9.6-6.3-15.3-6.3s-10.8 2.1-15.3 6.3Z",
    strands: (
      <>
        <path d="M16.7 30.3c-1.2-11 4.9-17.6 15.3-17.6s16.5 6.6 15.3 17.6c-4.5-4.2-9.6-6.3-15.3-6.3s-10.8 2.1-15.3 6.3Z" fill={p.wear.base} />
        <ellipse cx="32" cy="9.9" rx="5.9" ry="5.3" fill={p.wear.base} />
        <Line d="M28 8.7c.7-1.5 1.9-2.3 3.5-2.5" c={p.wear.light} w={1.15} o={0.9} />
        <path d="M26.5 13.8c3.5-1.5 7.5-1.5 11 0l-.6 2.1c-3.1-1.2-6.7-1.2-9.8 0Z" fill={p.wear.dark} />
        <Line d="M29.3 16.7c-5 1.7-8.6 5.3-10.6 10.6M34.7 16.7c5 1.7 8.6 5.3 10.6 10.6M31 16.6c-3.2 1.9-5.5 4.7-6.9 8.5M33 16.6c3.2 1.9 5.5 4.7 6.9 8.5" c={p.wear.dark} w={0.85} o={0.8} />
        <Line d="M20 21.5c1.5-2.5 3.7-4.3 6.5-5.2" c={p.wear.light} w={1.1} o={0.9} />
      </>
    ),
  }),
} satisfies Record<string, Draw>;

const WOMEN = {
  "woman-sari": (p) => ({
    head: "woman",
    mouth: "lips",
    lashes: true,
    back: (
      <>
        <circle cx="32" cy="9.3" r="6.7" fill={p.hair.base} />
        <Line d="M28 7.3c.9-1.7 2.3-2.6 4.3-2.7" c={p.hair.light} w={1.1} o={0.75} />
        <path d={TIED} fill={p.hair.dark} />
      </>
    ),
    clothes: (
      <>
        <Torso of="woman" fill={p.wear.dark} />
        <path d="M27.6 47v.7c-.8 6.3.6 9.7 4.4 9.7s5.2-3.4 4.4-9.7V47Z" fill={p.skin.base} />
        <path d="M39.5 50.6c2 .5 3.8.8 5.4 1.3C51 53.7 54.5 57.5 54.5 64H19.7c3.5-6.3 10.6-10.7 19.8-13.4Z" fill={p.wear.base} />
        <Line d="M44.7 52c-7.4 3.1-12.9 7.1-16.3 12M49 54.2c-5.4 2.8-9.3 6.1-11.7 9.8" c={p.wear.dark} w={0.9} o={0.7} />
        <Line d="M39.7 50.7C30.7 53.4 23.5 57.7 19.8 64" c={GOLD} w={1.8} />
        <Line d="M26.8 49.6c.5 4.7 2.3 7.1 5.2 7.1s4.7-2.4 5.2-7.1" c={GOLD} w={0.95} />
        <circle cx="32" cy="57.4" r="1.5" fill={GOLD} />
        <circle cx="32" cy="57.4" r=".7" fill="#c22f46" />
      </>
    ),
    hair: PARTED,
    strands: (
      <>
        <Shine d="M20.7 21.5c1.5-3.8 4.2-6.4 8-7.7" t={p.hair} />
        <Line d="M43.7 22.7c-1.3-3.3-3.5-5.7-6.7-7.3" c={p.hair.dark} w={0.9} />
        <Blossoms at={[[25.2, 12.5], [28.4, 14.2], [32, 14.8], [35.6, 14.2], [38.8, 12.5]]} r={1.85} />
      </>
    ),
    mark: <circle cx="32" cy="22.3" r="1.05" fill="#c22f46" />,
    front: <Jhumka />,
  }),
  "woman-waves": (p) => ({
    head: "woman",
    mouth: "lips",
    lashes: true,
    ears: false,
    back: <path d="M33 8.4c-11.6-.7-17.7 7-17.9 17.4-.1 6-1.4 9.4-3.4 13.5C9 44.9 10 51 14.2 54.6c3.9 3 8.7 2 11.8-1h12c3.1 3 7.9 4 11.8 1C54 51 55 44.9 52.3 39.3c-2-4.1-3.3-7.5-3.4-13.5C48.7 15.6 43.3 8.9 33 8.4Z" fill={p.hair.dark} />,
    clothes: (
      <>
        <Torso of="woman" fill={p.wear.base} />
        <Arms of="woman" c={p.wear.dark} />
        <path d="M24.7 49.9c1.8 3.6 4.2 5.4 7.3 5.4s5.5-1.8 7.3-5.4c-1.4-.4-2.4-1.2-3-2.4h-8.6c-.6 1.2-1.6 2-3 2.4Z" fill={p.skin.base} />
        <Line d="M24.2 50.3c1.9 3.9 4.5 5.9 7.8 5.9s5.9-2 7.8-5.9" c={p.wear.light} w={1.3} />
        <Line d="M27.3 49.3c.8 2.6 2.3 3.9 4.7 3.9s3.9-1.3 4.7-3.9" c={GOLD} w={0.6} />
        <circle cx="32" cy="53.5" r=".8" fill={GOLD} />
      </>
    ),
    hair: "M33 8.7C22 8 16.7 15 16.8 26c0 2.3.4 4.4 1.2 6.3.7-4 2.2-7.2 4.6-9.5 6.5-1.6 11.7-5 14.9-9.8 1.1 4.1 2.9 7.3 5.5 9.6 1.8 2.5 2.9 5.7 3.3 9.7.7-1.9 1-4 .9-6.3C47 15.2 42.3 9.3 33 8.7Z",
    strands: (
      <>
        <Shine d="M21 19.7c2.6-4.7 7-7.2 13.2-7.4" t={p.hair} w={1.25} />
        <Line d="M23.5 20.8c4.6-1.5 8.5-4 11.7-7.6M37.5 13c-.1-1.2-.5-2.3-1.1-3.2" c={p.hair.dark} w={0.85} />
      </>
    ),
    front: (
      <>
        <path d="M17.6 25.5c-.6 5.5-1.3 9.5-3.2 13.5-2.5 5.3-2.4 9.8.6 13 2.6 2.8 6.2 3.1 8.9 1.1-2.5-1.5-3.5-4-2.7-7.3.9-3.8 1-8-.7-13.3-1.3-2-2.3-4.3-2.9-7Z" fill={p.hair.base} />
        <path d="M46.4 25.5c.6 5.5 1.3 9.5 3.2 13.5 2.5 5.3 2.4 9.8-.6 13-2.6 2.8-6.2 3.1-8.9 1.1 2.5-1.5 3.5-4 2.7-7.3-.9-3.8-1-8 .7-13.3 1.3-2 2.3-4.3 2.9-7Z" fill={p.hair.base} />
        <Line d="M17.7 34.5c-.4 3.2-1.6 5.9-2.5 8.7-.7 2.4-.5 4.7.7 6.8M46.3 34.5c.4 3.2 1.6 5.9 2.5 8.7.7 2.4.5 4.7-.7 6.8" c={p.hair.light} w={1} o={0.65} />
      </>
    ),
  }),
  "woman-headwrap": (p) => ({
    head: "woman",
    mouth: "grin",
    lashes: true,
    back: (
      <>
        <Curls y={20.5} rx={14.6} ry={12.2} r={5.6} from={150} to={390} n={13} fill={p.hair.base} />
        <ellipse cx="32" cy="19.5" rx="15.5" ry="13" fill={p.hair.base} />
        <Line d="M17 14.7c1-2.3 2.5-4 4.5-5.2M24.5 8.5c1.3-1.6 3-2.5 5-2.7M14.3 24c-.5-1.7-.4-3.3.3-4.7M38 6.8c1.9.4 3.5 1.4 4.7 2.9" c={p.hair.light} w={1.1} o={0.65} />
      </>
    ),
    clothes: (
      <>
        <Torso of="woman" fill={p.wear.base} />
        <Arms of="woman" c={p.wear.dark} />
        <path d="M27.6 47V48L32 57.8l4.4-9.8v-1Z" fill={p.skin.base} />
        <Line d="M26.2 48.5 32 59.2l5.8-10.7" c={p.wear.dark} w={1.8} />
        <Line d="M26.9 49.3c.9 2.7 2.6 4.1 5.1 4.1s4.2-1.4 5.1-4.1" c={GOLD} w={1.2} />
      </>
    ),
    hair: "M18.9 25.8c-.4-9.5 4.6-14.5 13.1-14.5s13.5 5 13.1 14.5c-2.5-5.3-6.9-8-13.1-8s-10.6 2.7-13.1 8Z",
    strands: (
      <>
        <path d="M18.2 26.3c-.5-10.3 4.7-15.9 13.8-15.9s14.3 5.6 13.8 15.9c-2.6-5.9-7.2-8.8-13.8-8.8s-11.2 2.9-13.8 8.8Z" fill={p.wear.base} />
        <Line d="M19.3 21.6c2.5-4.7 6.7-7 12.7-7s10.2 2.3 12.7 7" c={p.wear.light} w={1.15} />
        <Line d="M20.8 16.8c2.6-3 6.3-4.5 11.2-4.5" c={p.wear.dark} w={0.9} o={0.7} />
        <g transform="translate(38.5 12) rotate(24)">
          <path d="M0 0c-3.8-1-5.7-4.3-4.3-6.8C-1.6-6.3.3-3.9 0 0Z" fill={p.wear.light} />
          <path d="M0 0c.3-4 3.5-6.2 6.2-5.2C6.3-2.2 3.9.2 0 0Z" fill={p.wear.base} />
          <circle r="1.7" fill={p.wear.dark} />
        </g>
      </>
    ),
    front: (
      <Both>
        <circle cx="18.8" cy="37" r="3.1" fill="none" stroke={GOLD} strokeWidth="1.25" />
      </Both>
    ),
  }),
  "woman-hijab": (p) => ({
    head: "woman",
    high: true,
    mouth: "lips",
    lashes: true,
    ears: false,
    back: <path d="M32 6.3c-11 0-17.3 7.2-17.3 18.3 0 8-1.6 13.6-5.4 19.8C6.7 48.8 6.2 55.5 8 64h48c1.8-8.5 1.3-15.2-1.3-19.6-3.8-6.2-5.4-11.8-5.4-19.8C49.3 13.5 43 6.3 32 6.3Z" fill={p.wear.base} />,
    clothes: <path d="M20.4 28h23.2v26H20.4Z" fill={p.wear.dark} />,
    front: (
      <>
        {/* The scarf frames the face: under-cap, then the outer cloth, then the drape across the chest. */}
        <path d="M32 6.3c-11 0-17.3 7.2-17.3 18.3 0 9.5 1.8 17.7 7.6 23.4l3.2-4.5c-3.4-3.8-5.2-9.9-5.2-17.5 0-7.8 4.4-12.6 11.7-12.6S43.7 18.2 43.7 26c0 7.6-1.8 13.7-5.2 17.5l3.2 4.5c5.8-5.7 7.6-13.9 7.6-23.4C49.3 13.5 43 6.3 32 6.3Z" fill={p.wear.base} />
        <path d="M20.5 24.6c.5-7 4.7-11.2 11.5-11.2s11 4.2 11.5 11.2c-2.1-4.9-5.9-7.3-11.5-7.3s-9.4 2.4-11.5 7.3Z" fill={p.wear.dark} />
        <path d="M22.3 38c1.5 4.7 5 8 9.7 8s8.2-3.3 9.7-8c2.5 4.5 6.5 6.5 9.8 8.7-4.5 6.8-11.5 10.3-20.5 10.3S15.5 53.5 11.5 46.7c4-2.2 8.3-4.2 10.8-8.7Z" fill={p.wear.base} />
        <path d="M22.3 38c1.5 4.7 5 8 9.7 8s8.2-3.3 9.7-8c.4 1 .8 1.9 1.3 2.7-1.7 5-5.8 8.3-11 8.3s-9.3-3.3-11-8.3c.5-.8.9-1.7 1.3-2.7Z" fill={p.wear.dark} opacity=".7" />
        <Line d="M13 47.8c4.5 5.3 11 8 19.5 7.9 8-.1 14-2.7 18-7.7M16.5 45.3c3.9 4.3 9.2 6.4 16 6.3M45.8 40.5c-1 3.3-3.3 6.1-6.9 8.3" c={p.wear.dark} w={0.95} o={0.75} />
        <Line d="M18.3 20.7c1.3-5.3 4.5-8.7 9.6-10.2" c={p.wear.light} w={1.5} o={0.9} />
        <circle cx="44" cy="43.3" r="1.25" fill={GOLD} />
        <circle cx="43.7" cy="43" r=".4" fill="#fff" />
      </>
    ),
  }),
  "woman-bob": (p) => ({
    head: "woman",
    mouth: "lips",
    lashes: true,
    ears: false,
    brow: 0,
    back: <path d="M32 9.5c-10.2 0-16 6-16 16v14.7c0 3 1.9 4.7 4.8 4.7h23.2c2.9 0 4.8-1.7 4.8-4.7V25.5c0-10-5.8-16-16-16Z" fill={p.hair.dark} />,
    clothes: (
      <>
        <Torso of="woman" fill={p.wear.base} />
        <Arms of="woman" c={p.wear.dark} />
        <path d="M25.8 48.3 32 63l6.2-14.7Z" fill="#fff" />
        <path d="M27.6 47v1L32 55.8l4.4-7.8v-1Z" fill={p.skin.base} />
        <Lapels c={p.wear.dark} dark={p.wear.base} />
        <Line d="M27.5 49.5c.9 2.3 2.4 3.5 4.5 3.5s3.6-1.2 4.5-3.5" c={GOLD} w={0.6} />
        <circle cx="32" cy="53.3" r=".75" fill={GOLD} />
      </>
    ),
    hair: "M32 9c-10 0-16 6-16 16.3 0 6 .1 11.3.3 16 2.5-3.4 3.7-8.9 3.5-17.1 3.6.7 7.7 1 12.2 1s8.6-.3 12.2-1c-.2 8.2 1 13.7 3.5 17.1.2-4.7.3-10 .3-16C48 15 42 9 32 9Z",
    strands: (
      <>
        <path d="M19.3 16.6c7.8-3.1 17.6-3.1 25.4 0l.5 2.2c-8.2-2.9-18.2-2.9-26.4 0Z" fill={p.hair.light} opacity=".6" />
        <Line d="M27.3 20c-.4 1.6-.4 3.1-.2 4.4M36.7 20c.4 1.6.4 3.1.2 4.4" c={p.hair.dark} w={0.85} />
      </>
    ),
  }),
  "woman-plait": (p) => ({
    head: "woman",
    mouth: "smile",
    lashes: true,
    back: (
      <>
        <path d={TIED} fill={p.hair.dark} />
        <path d="M46.8 24.5c1.3 5 1.3 10-.2 15l-4.9-.5c1.3-5 1.7-9.8 1.2-14.5Z" fill={p.hair.dark} />
      </>
    ),
    clothes: (
      <>
        <Torso of="woman" fill={p.wear.base} />
        <path d="M27.6 47v1L32 58.5l4.4-10.5v-1Z" fill={p.skin.base} />
        <Line d="M26 48.5 32 60.5l6-12" c={GOLD} w={1.5} />
        <path d="M32 61v3" stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M9.5 64c0-7.6 5.2-11.4 13.2-12.9l2.2-.6C25.7 55.5 24.5 60 21.3 64Z" fill={p.wear.light} />
        <Line d="M20.6 52.3c.6 4.3-.4 8.2-2.9 11.7M16.2 54.3c.2 3.7-.7 6.9-2.6 9.7" c={p.wear.dark} w={0.85} o={0.6} />
      </>
    ),
    hair: "M31 10.2C18.5 9.6 15.4 20.5 16.9 30c.2 1.2.5 2.2.9 3 .6-4.4 2-7.6 4.2-9.8 2.4-2.5 4.1-5.6 5-9.5 3 5 8 8.6 15.5 10.1 2.2 2.3 3.5 5.3 4 9.2.8-1.7 1.2-3.9 1.2-6.5C47.7 16.3 42 10.5 31 10.2Z",
    strands: (
      <>
        <Shine d="M31.5 12.7c5.4.2 9.3 2.2 11.7 6.2" t={p.hair} />
        <Line d="M30.5 14.8c2.7 3.5 6.3 5.9 10.9 7.3M27 13.7c-.1-1.1-.5-2.1-1.1-3" c={p.hair.dark} w={0.85} />
      </>
    ),
    front: (
      <>
        <Plait at={[[46.3, 39.3], [47.2, 44], [47.5, 48.5], [47.2, 52.8], [46.5, 56.8]]} tone={p.hair} tie={GOLD} />
        <Blossoms at={[[45.3, 34.8], [47.9, 36.1], [44.3, 37.3]]} r={1.7} />
        <Stud />
        <circle cx="34.5" cy="33.3" r=".55" fill={GOLD} />
      </>
    ),
  }),
  "woman-pixie": (p) => ({
    head: "woman",
    high: true,
    mouth: "smile",
    lashes: true,
    clothes: (
      <>
        <Torso of="woman" fill={p.wear.base} />
        <Arms of="woman" c={p.wear.dark} />
        <path d="M26.9 42.5c1.5 1.9 3.2 2.8 5.1 2.8s3.6-.9 5.1-2.8c.1 3.4.6 6 1.5 7.6-1.7 2.3-3.9 3.4-6.6 3.4s-4.9-1.1-6.6-3.4c.9-1.6 1.4-4.2 1.5-7.6Z" fill={p.wear.light} />
        <Line d="M26.6 47.2c1.5 1.5 3.3 2.2 5.4 2.2s3.9-.7 5.4-2.2" c={p.wear.dark} w={0.8} o={0.6} />
      </>
    ),
    hair: "M18.2 31.5c-3-11.3 1.3-21.3 13.3-22.1 10.9-.8 17.2 6.6 14.7 19.6-1.3-1.9-2.1-4.1-2.4-6.6-6.3.3-12-1.9-15.6-6.2-1.2 4-4 6.9-7.8 8.3-1.2 2-1.9 4.2-2.2 7Z",
    strands: (
      <>
        <Shine d="M21 19.5c1.5-3.9 4.5-6.3 8.9-7.2" t={p.hair} w={1.25} />
        <Line d="M30.5 14.5c3.3 3.5 7.5 5.5 12.5 6M33.3 12.3c2.7 2.3 5.8 3.7 9.3 4.3" c={p.hair.dark} w={0.85} />
      </>
    ),
    front: (
      <Both>
        <path d="M19 33v4.2" stroke={GOLD} strokeWidth="1.15" strokeLinecap="round" />
      </Both>
    ),
  }),
  grandmother: (p) => ({
    head: "woman",
    mouth: "smile",
    brow: 1,
    browColour: p.hair.dark,
    frame: "#b9801f",
    back: (
      <>
        <circle cx="32" cy="9" r="5.9" fill={p.hair.dark} />
        <Line d="M28.6 7.7c1.8-2 4.7-2.3 6.7-.7M29.8 10.6c1.7-1.2 3.5-1 4.8.5" c={p.hair.light} w={0.95} o={0.9} />
        <path d={TIED} fill={p.hair.dark} />
      </>
    ),
    clothes: (
      <>
        <Torso of="woman" fill={CREAM} />
        <RoundNeck p={p} band="#e6dcc8" />
        {[[-4.9, 50.3], [-3.7, 52.5], [-1.9, 54], [0, 54.5], [1.9, 54], [3.7, 52.5], [4.9, 50.3]].map(([x, y]) => (
          <circle key={x} cx={32 + x} cy={y} r="1.05" fill="#fff" stroke="#d8cdb8" strokeWidth=".4" />
        ))}
        <Both>
          <path d="M9.5 64c0-7.6 5.2-11.4 13.2-12.9.9-.2 1.7-.4 2.4-.7 0 5.8 1.7 10.4 5.3 13.6Z" fill={p.wear.base} />
          <Line d="M24.2 50.9c.3 5.5 1.9 9.9 5 13.1" c={p.wear.light} w={1.3} />
          <Line d="M19.5 52.5c-.3 4.3.6 8.1 2.9 11.5M14.9 55.3c-.4 3.2.2 6.1 1.7 8.7" c={p.wear.dark} w={0.85} o={0.7} />
        </Both>
      </>
    ),
    hair: PARTED,
    strands: (
      <>
        <Line d="M20 23c1.5-4.3 4.5-7.3 8.9-9M23.3 21.2c1.5-2.5 3.7-4.4 6.5-5.7" c={p.hair.light} w={1.05} />
        <Line d="M44 23c-1.5-4.3-4.5-7.3-8.9-9M40.7 21.2c-1.5-2.5-3.7-4.4-6.5-5.7" c={p.hair.dark} w={0.9} />
      </>
    ),
    mark: (
      <Both>
        <Line d="M26.3 36.3c-.7.6-1.1 1.4-1.2 2.3" c={p.skin.dark} w={0.8} />
      </Both>
    ),
    front: <Stud c="#fff" />,
  }),
} satisfies Record<string, Draw>;

const MEN = {
  "man-parted": (p) => ({
    head: "man",
    mouth: "smile",
    brow: 1.65,
    clothes: (
      <>
        <Torso of="man" fill={p.wear.base} />
        <Arms of="man" c={p.wear.dark} />
        <Collar p={p} />
        <Line d="M32 58v6" c={p.wear.dark} w={0.9} />
      </>
    ),
    hair: "M18.9 28.5c-3-12 2.2-19.7 13.8-19.7 10.4 0 15.5 6.4 12.5 19.7-.9-1.6-1.4-3.6-1.6-6-.2-1.7-1-2.9-2.6-3.6-6 1.3-12.2.8-16.7-1.6-2.3 1.2-3.5 3-3.7 5.5-.2 2.4-.8 4.3-1.7 5.7Z",
    strands: (
      <>
        <Shine d="M27.5 12.3c3.5-1.2 7.3-1.1 11.3.2" t={p.hair} w={1.25} />
        <Line d="M24.3 17.2c.8-2.4 2.1-4.3 3.9-5.7M30.5 18.3c3.5.4 6.7.3 9.7-.3" c={p.hair.dark} w={0.9} />
      </>
    ),
  }),
  "man-beard": (p) => ({
    head: "man",
    high: true,
    mouth: "grin",
    brow: 1.75,
    clothes: (
      <>
        <Torso of="man" fill={p.wear.base} />
        <Arms of="man" c={p.wear.dark} />
        <path d="M30 53h4v11h-4Z" fill={p.wear.dark} opacity=".6" />
        <StandCollar p={p} />
        <Buttons at={[56.7, 60.3]} />
      </>
    ),
    hair: "M19 28.5c-1.3-2.6-2-5.5-1.9-8.5-1-5.3 2-9 6.9-9.3 4-3.5 12.7-3.7 17 0 4.7 2.2 6.5 6.6 5.4 12-.2 2.2-.7 4.2-1.4 5.8-.6-1.7-1-3.9-1.2-6.5-3-.4-5.2-1.5-6.7-3.2-4.3 1.9-9.3 2.3-14.5 1.2-1.7 2.2-2.9 5-3.6 8.5Z",
    strands: (
      <>
        <Shine d="M22 15.7c3.4-3.2 8.2-4.5 14.3-3.9" t={p.hair} w={1.25} />
        <Line d="M27 18.3c4-.3 7.2-1.5 9.6-3.5M24.5 14.6c2.8-1.5 6-2.2 9.5-2.1" c={p.hair.dark} w={0.85} />
      </>
    ),
    beard: <path d={BEARD} fill={p.hair.base} />,
    mark: <path d={MOUSTACHE} fill={p.hair.dark} transform="translate(0 -.8)" />,
  }),
  "man-turban": (p) => ({
    head: "man",
    mouth: "smile",
    brow: 1.75,
    clothes: (
      <>
        <Torso of="man" fill="#3a3f58" />
        <path d="M25.3 47.9 32 64l6.7-16.1Z" fill="#fff" />
        <Lapels c="#2b2f45" dark="#565c7a" />
        <path d="M30.6 55h2.8L34 64h-4Z" fill={p.wear.base} />
        <path d="m43 57.7 4.3-.6.3 1.5-4.6 1Z" fill={p.wear.light} />
      </>
    ),
    beard: (
      <>
        <path d={BEARD} fill={p.hair.base} />
        <Line d="M24 43c1.9 2 4.5 3 8 3" c={p.hair.light} w={0.8} o={0.5} />
      </>
    ),
    mark: <path d={MOUSTACHE} fill={p.hair.dark} transform="translate(0 -.7)" />,
    front: (
      <>
        <path d="M19.4 32c1.3 6.7 5.7 10.2 12.6 10.2S43.3 38.7 44.6 32c1.1 6.5.5 11.5-2 15.2-2.3 3.5-5.9 5.5-10.6 5.5s-8.3-2-10.6-5.5c-2.5-3.7-3.1-8.7-2-15.2Z" fill={p.hair.base} />
        <Line d="M23.3 45.5c1.9 2.9 4.8 4.3 8.7 4.3M41 46c-.8 1.2-1.8 2.2-3 2.9" c={p.hair.light} w={0.8} o={0.55} />
        <path d="M16.7 25C13.5 14 19.4 4 32 4s18.5 10 15.3 21c-1.9.8-3.7 1-5.3.8-1.7-4.7-5-7.9-10-9.5-5 1.6-8.3 4.8-10 9.5-1.6.2-3.4 0-5.3-.8Z" fill={p.wear.base} />
        <path d="M26.8 19c1.5-1.2 3.2-2.1 5.2-2.7 2 .6 3.7 1.5 5.2 2.7-1.7-.5-3.4-.8-5.2-.8s-3.5.3-5.2.8Z" fill="#fff" />
        <Line d="M31.6 13.9c-6.9.4-11.9 4-14.9 10.9M31.6 11c-7.2.1-12.4 3.5-15.5 10.2M31.6 8.2c-6.4 0-11.2 2.7-14.4 8.3M32.4 13.9c6.9.4 11.9 4 14.9 10.9M32.4 11c7.2.1 12.4 3.5 15.5 10.2M32.4 8.2c6.4 0 11.2 2.7 14.4 8.3" c={p.wear.dark} w={0.9} o={0.85} />
        <Line d="M21 12.5c2.3-3.1 5.3-5 9-5.7" c={p.wear.light} w={1.2} o={0.9} />
      </>
    ),
  }),
  "man-curls": (p) => ({
    head: "man",
    mouth: "grin",
    brow: 1.75,
    back: (
      <>
        <path d="M17.5 53c-.3-6.4 5-10 14.5-10s14.8 3.6 14.5 10c-4 3.3-8.8 5-14.5 5s-10.5-1.7-14.5-5Z" fill={p.wear.dark} />
      </>
    ),
    clothes: (
      <>
        <Torso of="man" fill={p.wear.base} />
        <Arms of="man" c={p.wear.dark} />
        <RoundNeck p={p} band="#fff" />
        <Line d="M25.7 48c-3 1.3-4.7 3.3-5.2 6 2.6 3 6.4 4.5 11.5 4.5s8.9-1.5 11.5-4.5c-.5-2.7-2.2-4.7-5.2-6" c={p.wear.dark} w={1.3} />
        <Line d="M28.5 56.5v5.2M35.5 56.5v4.2" c="#fff" w={1.1} />
      </>
    ),
    hair: "M20.3 23.5c-2.3-.7-3.4-3.2-2.4-5.3-1-2.6.6-5 3.2-5.2.6-2.5 3.3-3.7 5.5-2.6 1.5-2 4.4-2.4 6.2-.8 1.9-1.3 4.6-.8 5.8 1.2 2.5-.7 4.8 1 5 3.5 2.4.6 3.5 3.1 2.5 5.3.7 1.9-.3 3.6-2.3 3.9-.6-1.7-1.3-3-2.3-4-2 .9-4 .7-5.5-.6-1.7 1.3-3.9 1.3-5.5 0-1.7 1.2-3.9 1.1-5.4-.2-1.3.5-2.4.6-3.5.4-.7 1.2-1.1 2.6-1.3 4.4Z",
    strands: <Line d="M21.7 16.8c0-1.6 1-2.7 2.5-2.7M27.5 14c.2-1.6 1.4-2.5 3-2.3M34.5 13.8c.5-1.5 1.8-2.2 3.3-1.7M40.2 17.2c.7-1.3.5-2.7-.5-3.6" c={p.hair.light} w={0.95} o={0.7} />,
    beard: (
      <Both>
        <path d="M17 14h9c-3 3.7-4.5 8-4.5 13.5L20 30l-3-1Z" fill={p.hair.dark} opacity=".55" />
      </Both>
    ),
  }),
  "man-bun": (p) => ({
    head: "man",
    mouth: "smile",
    brow: 1.65,
    back: (
      <>
        <circle cx="32" cy="7.9" r="4.9" fill={p.hair.base} />
        <Line d="M29.2 6.8c.7-1.3 1.8-1.9 3.2-1.9M30 9.7c1.3.8 2.7.8 4 0" c={p.hair.light} w={0.95} o={0.75} />
      </>
    ),
    clothes: (
      <>
        <Torso of="man" fill={p.wear.base} />
        <Arms of="man" c={p.wear.dark} />
        <RoundNeck p={p} w={0.6} />
        <Line d="M27 49.5c.8 4.8 2.5 7.8 5 9 2.5-1.2 4.2-4.2 5-9" c="#6b4a34" w={0.7} />
        <path d="m32 58 1.2 1.9L32 62l-1.2-2.1Z" fill="#7fd0c8" />
      </>
    ),
    hair: "M18.9 29.5c-2.5-12.5 2.7-20 13.1-20s15.6 7.5 13.1 20c-.5-5.7-2.1-9.8-4.8-12.3-2.4-1.5-5.2-2.2-8.3-2.2s-5.9.7-8.3 2.2c-2.7 2.5-4.3 6.6-4.8 12.3Z",
    strands: (
      <>
        <Line d="M24.5 16.7c1.7-2.3 3.9-3.9 6.3-4.9M39.5 16.7c-1.7-2.3-3.9-3.9-6.3-4.9M32 14.8v-3M20.3 21.5c1-3.5 2.7-6.2 5.2-8.2M43.7 21.5c-1-3.5-2.7-6.2-5.2-8.2" c={p.hair.dark} w={0.85} />
        <Shine d="M22.3 17.3c1.2-2.3 2.9-4 5.1-5.2" t={p.hair} w={1.05} />
      </>
    ),
    beard: <path d={STUBBLE} fillRule="evenodd" fill={p.hair.base} opacity=".7" />,
  }),
  "man-moustache": (p) => ({
    head: "man",
    high: true,
    mouth: "none",
    brow: 1.95,
    clothes: (
      <>
        <Torso of="man" fill={CREAM} />
        <path d="M19.5 50.5c3.3-.6 5.3-1.6 6.5-3.1L32 49l6-1.6c1.2 1.5 3.2 2.5 6.5 3.1 2 4 2.7 8.5 2.2 13.5H17.3c-.5-5 .2-9.5 2.2-13.5Z" fill={p.wear.base} />
        <Line d="M32 53v11" c={p.wear.dark} w={1} />
        <StandCollar p={p} />
        <Buttons at={[57.7, 61.2]} />
        <path d="m39 59.2 1.5-2 1.3 1.3 1.3-1.3 1 2Z" fill="#fff" />
      </>
    ),
    hair: "M18.9 28.5C15 17.8 19 9 29.6 8.5c4.4-2.3 12-1.2 14.5 3.3 3.4 3.3 3.7 9.4 1.3 16.7-.9-2.1-1.4-4.6-1.5-7.3-3-.3-5.5-1.5-7.3-3.5-4.3 2.5-9.7 3.5-15.2 2.7-1.3 2.2-2.1 4.9-2.5 8.1Z",
    strands: (
      <>
        <Shine d="M22 16c1.7-2.7 4.5-4.2 8.4-4.6" t={p.hair} w={1.25} />
        <Line d="M27 18.6c4-.9 7.2-2.7 9.6-5.3M38.5 12.7c2.7 1.3 4.3 3.4 4.8 6.4" c={p.hair.light} w={0.85} o={0.6} />
      </>
    ),
    mark: (
      <>
        <Line d="M29.6 38.7c1.5 1.2 3.3 1.2 4.8 0" c={p.skin.lip} w={1.35} />
        <path d="M32 35c-2.3-1.5-6-1-8.3 1.3-1 .9-2.1 1-3.2.3.9 2.3 3.9 3.2 7 2.4 2-.5 3.5-1.3 4.5-2.4 1 1.1 2.5 1.9 4.5 2.4 3.1.8 6.1-.1 7-2.4-1.1.7-2.2.6-3.2-.3-2.3-2.3-6-2.8-8.3-1.3Z" fill={p.hair.base} />
      </>
    ),
  }),
  "man-bald": (p) => ({
    head: "man",
    high: true,
    mouth: "grin",
    brow: 1.75,
    clothes: (
      <>
        <Torso of="man" fill={p.wear.base} />
        <Arms of="man" c={p.wear.dark} />
        <path d="M25.8 42c1.9 2 3.9 3 6.2 3s4.3-1 6.2-3c.1 3.4.6 6 1.6 7.8-1.9 2.5-4.5 3.7-7.8 3.7s-5.9-1.2-7.8-3.7c1-1.8 1.5-4.4 1.6-7.8Z" fill={p.wear.light} />
        <Line d="M25.5 47c1.8 1.7 4 2.5 6.5 2.5s4.7-.8 6.5-2.5" c={p.wear.dark} w={0.8} o={0.6} />
      </>
    ),
    beard: (
      <>
        <path d="M18.5 30c1.2 4.3 2.7 6.5 4.5 6.8 2.3-1.8 5.3-2.7 9-2.7s6.7.9 9 2.7c1.8-.3 3.3-2.5 4.5-6.8v18h-27Z" fill={p.hair.base} />
        <ellipse cx="26" cy="16.5" rx="3.3" ry="1.9" transform="rotate(-34 26 16.5)" fill={p.skin.light} opacity=".75" />
      </>
    ),
  }),
  grandfather: (p) => ({
    head: "man",
    mouth: "smile",
    brow: 2.1,
    browColour: p.hair.base,
    frame: "#5a4636",
    clothes: (
      <>
        <Torso of="man" fill={p.wear.base} />
        <Arms of="man" c={p.wear.dark} />
        <path d="M25.5 47.7 32 62l6.5-14.3Z" fill="#fff" />
        <Line d="M26.5 51 32 63.5 37.5 51" c={p.wear.dark} w={1.7} />
        <Collar p={p} />
        <g transform="translate(32 54.7)" fill="#c22f46">
          <path d="M0 0c-1.7-2-4.5-2.3-4.9-.6-.4 1.9 2.7 2.9 4.9.6ZM0 0c1.7-2 4.5-2.3 4.9-.6.4 1.9-2.7 2.9-4.9.6Z" />
          <circle r="1.05" fill="#96203a" />
        </g>
      </>
    ),
    beard: <ellipse cx="26" cy="16" rx="3.3" ry="1.8" transform="rotate(-34 26 16)" fill={p.skin.light} opacity=".8" />,
    mark: (
      <>
        <path d="M32 34.8c-2.4-1.6-6.2-1-8.2 2-.7 1.1-.3 2 .8 2 3 .1 5.7-.6 7.4-2.2 1.7 1.6 4.4 2.3 7.4 2.2 1.1 0 1.5-.9.8-2-2-3-5.8-3.6-8.2-2Z" fill={p.hair.base} />
        <Line d="M25.2 37.3c1.7.1 3.3-.3 4.7-1.2M38.8 37.3c-1.7.1-3.3-.3-4.7-1.2" c={p.hair.dark} w={0.7} />
      </>
    ),
    front: (
      <Both>
        <path d="M19.8 27.3c-2.3 1-4.7-.3-4.8-2.6-1.3-1.7-.6-4.2 1.4-4.8.3-2.1 2.5-3.2 4.3-2.4.8 0 1.5.3 2 .8-1.7 2.3-2.7 5.3-2.9 9Z" fill={p.hair.base} />
        <Line d="M17.3 24c.4-1.3 1.2-2.2 2.4-2.6" c={p.hair.dark} w={0.8} />
      </Both>
    ),
  }),
} satisfies Record<string, Draw>;

const HEROES = {
  astronaut: (p) => ({
    head: "kid",
    mouth: "grin",
    high: true,
    back: (
      <>
        <Both>
          <rect x="7" y="25.5" width="6" height="11.5" rx="3" fill={p.wear.base} />
        </Both>
        <circle cx="32" cy="31" r="21.5" fill="#e2e7f2" />
        <circle cx="32" cy="31" r="18.6" fill="#2b3563" />
      </>
    ),
    clothes: (
      <>
        <path d="M7 64c0-8.7 6-12.9 15-14.2h20C51 51.1 57 55.3 57 64Z" fill="#f3f5fa" />
        <Both>
          <Line d="M16.5 64c0-3-.4-5.5-1.4-7.5" c="#cdd4e4" w={1} />
          <path d="M8.2 58.8c1.9 1.5 4.2 2.5 7 2.9l.7 2.3H7c0-1.9.4-3.6 1.2-5.2Z" fill={p.wear.base} />
        </Both>
        <path d="M17 49.5c4.2 3.6 9.2 5.4 15 5.4s10.8-1.8 15-5.4l1.5 3.4c-4.3 4-9.8 6-16.5 6s-12.2-2-16.5-6Z" fill={p.wear.base} />
        <rect x="27" y="60" width="10" height="6" rx="1.5" fill="#dbe1ee" />
        <path d="M29.5 62.5h.01M32 62.5h.01M34.5 62.5h.01" stroke={GOLD} strokeWidth="1.7" strokeLinecap="round" />
      </>
    ),
    hair: "M17.6 30c-1.2-10 4.6-15.9 14.6-15.9 9.7 0 15.3 5.7 14.2 15.9-1.2-1.7-2-3.7-2.3-6-6.2.8-12-.5-16.7-4-1.6 3.5-4.3 5.8-8 6.9-.8.9-1.4 1.9-1.8 3.1Z",
    strands: <Shine d="M21 21.5c1.9-2.9 4.9-4.6 9-5" t={p.hair} />,
    front: (
      <>
        <circle cx="32" cy="31" r="18.6" fill="#a9dcff" opacity=".08" />
        <Line d="M18.2 25.5c1.5-4 4.2-6.9 8-8.6" c="#fff" w={2.1} o={0.85} />
        <circle cx="32" cy="31" r="20" fill="none" stroke="#f8fafd" strokeWidth="3.2" />
        <path d="M44.9 15.7A20 20 0 0 1 44.9 46.3" fill="none" stroke="#cfd6e6" strokeWidth="3.2" />
      </>
    ),
  }),
  hero: (p) => ({
    head: "woman",
    mouth: "smile",
    lashes: true,
    ears: false,
    brow: 0,
    back: (
      <>
        <path d="M18 46c-7 3.5-11.5 9.5-13 18h54c-1.5-8.5-6-14.5-13-18l-6 5H24Z" fill={p.wear.dark} />
        <path d="M31.5 8.3C20 7.8 15 16 15.7 26.3c.4 6.6-1.4 11-5.7 14.2 3.3.9 6.3.5 9-1.2-.6 3-2 5.3-4.2 7 6.2.7 10.5-1.7 13-7h8c2 5.2 6 7.5 12 7-1.9-1.5-3.1-3.5-3.7-6 2.5 1.3 5.2 1.5 8.2.7-4-3.2-5.5-7.7-4.7-14.2C48.8 16.5 43.5 8.8 31.5 8.3Z" fill={p.hair.dark} />
      </>
    ),
    clothes: (
      <>
        <Torso of="woman" fill="#343b66" />
        <path d="M27.6 47v1.2c.2 3.8 1.7 5.7 4.4 5.7s4.2-1.9 4.4-5.7V47Z" fill={p.skin.base} />
        <Both>
          <path d="M22.7 51.1c2-.4 3.8-1.1 4.9-2.3.5 2.7 2 4.2 4.4 4.3v3.4c-4.4 0-7.6-1.7-9.3-5.4Z" fill={p.wear.base} />
          <Line d="M16.5 64c-.2-4.7 1.8-8.5 6-11.5" c={p.wear.base} w={2.4} />
        </Both>
        <circle cx="32" cy="55.3" r="1.3" fill={GOLD} />
        <path d="m32 57.7 1.5 2.9 3.2.5-2.3 2.3.1.6h-5l.1-.6-2.3-2.3 3.2-.5Z" fill={GOLD} />
      </>
    ),
    hair: "M34 8.5C22.3 7.2 16.2 15 16.7 26c.1 2.4.5 4.5 1.2 6.3.5-4 1.8-7.2 4-9.6 5.6-1.3 10-4.2 13.1-8.7 1.7 3.9 4.4 6.7 8 8.4 1.9 2.5 3 5.7 3.2 9.7.7-1.8 1.1-3.9 1.1-6.3C47.3 15.7 43.3 9.5 34 8.5Z",
    strands: (
      <>
        <Shine d="M20.7 20c2.3-4.7 6.3-7.3 12-7.7" t={p.hair} w={1.25} />
        <Line d="M23 20.7c4.2-1.2 7.7-3.4 10.5-6.7" c={p.hair.dark} w={0.85} />
      </>
    ),
    mark: (
      <>
        <path d="M19.3 25.2c3.7-2 8.5-2.2 12.7-.2 4.2-2 9-1.8 12.7.2.6 4.9-1.9 8.9-6.2 8.7-3-.1-4.5-2.6-6.5-2.6s-3.5 2.5-6.5 2.6c-4.3.2-6.8-3.8-6.2-8.7Z" fill={p.wear.base} />
        <Line d="M20.7 26c3.2-1.5 7.2-1.6 10.8.2" c={p.wear.light} w={0.9} o={0.9} />
        {[-1, 1].map((s) => (
          <ellipse key={s} cx={32 + s * 5.8} cy="28.9" rx="3.3" ry="2.9" fill="#fff" />
        ))}
      </>
    ),
  }),
  wizard: (p) => ({
    head: "man",
    mouth: "smile",
    brow: 2.2,
    browColour: p.hair.dark,
    frame: "#b9801f",
    high: true,
    back: <path d="M18.5 22c-3.2 8-4.3 17-2.8 26h32.6c1.5-9 .4-18-2.8-26Z" fill={p.hair.dark} />,
    clothes: (
      <>
        <Torso of="man" fill={p.wear.base} />
        <Arms of="man" c={p.wear.dark} />
        <path d="M23.5 49.5 32 64l8.5-14.5Z" fill={p.wear.dark} />
        <Line d="M23 49.8 31.5 64M41 49.8 32.5 64" c={GOLD} w={1.4} />
      </>
    ),
    mark: (
      <>
        <path d="M32 34.8c-2.6-1.8-6.8-1.2-9.2 2.3-1 1.5-.5 2.5.9 2.5 3.4.1 6.4-.7 8.3-2.5 1.9 1.8 4.9 2.6 8.3 2.5 1.4 0 1.9-1 .9-2.5-2.4-3.5-6.6-4.1-9.2-2.3Z" fill={p.hair.base} />
        <Line d="M24.5 37.7c2 .1 3.8-.4 5.3-1.4M39.5 37.7c-2 .1-3.8-.4-5.3-1.4" c={p.hair.dark} w={0.7} />
      </>
    ),
    front: (
      <>
        <path d="M19.3 30.5c1.5 6.1 6 9 12.7 9s11.2-2.9 12.7-9c2.3 9 1 17.2-3.9 24.3-2.4 3.5-5.3 6.2-8.8 8.2-3.5-2-6.4-4.7-8.8-8.2-4.9-7.1-6.2-15.3-3.9-24.3Z" fill={p.hair.base} />
        <Line d="M23 42.5c.8 5.3 3 10 6.7 14M41 42.5c-.8 5.3-3 10-6.7 14M27.7 45.7c.7 4 1.9 7.5 3.6 10.3M36.3 45.7c-.2 1.9-.6 3.7-1.1 5.3" c={p.hair.dark} w={0.85} />
        <path d="M18.3 20C21.5 12.5 26.5 6.5 33.7 3c3.5-1.7 7.2-.7 8.3 2-2.7-.5-4.5.3-5.3 2.3C40.5 10.9 43.5 15 45.7 20c-9-2.3-18.4-2.3-27.4 0Z" fill={p.wear.base} />
        <Line d="M24.5 13.7c1.7-2.5 3.7-4.7 6-6.5" c={p.wear.light} w={1.3} o={0.9} />
        <path d="M17.9 17.6c9.2-2.5 19-2.5 28.2 0l1 3.9c-9.9-2.7-20.3-2.7-30.2 0Z" fill={GOLD} />
        <path d="M11.8 22c5.7-3.2 12.6-4.7 20.2-4.7S46.5 18.8 52.2 22c1.9 1.2 1 3.3-1.2 2.8-6-1.5-12.3-2.3-19-2.3s-13 .8-19 2.3c-2.2.5-3.1-1.6-1.2-2.8Z" fill={p.wear.dark} />
        <path d="m36.3 10.6.6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.3.7.3-1.4-1-1 1.4-.2ZM29 12.5l.5 1 1.1.2-.8.8.2 1.1-1-.5-1 .5.2-1.1-.8-.8 1.1-.2Z" fill="#fff1b8" />
      </>
    ),
  }),
  pirate: (p) => ({
    head: "man",
    mouth: "grin",
    brow: 1.75,
    clothes: (
      <>
        <Torso of="man" fill="#fbf9f5" />
        <path d="M22 54.5c3 2.2 6.3 3.3 10 3.3s7-1.1 10-3.3M20.5 58.7c3.5 2 7.3 3 11.5 3s8-1 11.5-3" fill="none" stroke="#37437f" strokeWidth="1.7" />
        <RoundNeck p={p} band="#37437f" />
        <Both>
          <path d="M6 64c0-8.2 5.6-12.2 14.8-13.7 1.2-.2 2.3-.5 3.2-.8-.8 5.3-.5 10 1 14.5Z" fill="#6f4a36" />
          <Line d="M24 49.7c-.7 5.2-.4 9.9 1 14.3" c="#523425" w={1.1} />
        </Both>
      </>
    ),
    beard: <path d={BEARD} fill={p.hair.base} />,
    mark: <path d={MOUSTACHE} fill={p.hair.dark} transform="translate(0 -.8)" />,
    over: (
      <>
        <Line d="M42.3 25.3C36 22.5 28 20.7 19.5 20.3M41.3 30.5l3.5 1.5" c={INK} w={0.95} />
        <path d="M33.7 25.3c2.8-1.2 5.7-1.2 8.5 0 .5 4.5-1.1 7.2-4.3 7.2s-4.7-2.7-4.2-7.2Z" fill={INK} />
        <Line d="M35.3 26.7c1.2-.4 2.5-.5 3.7-.3" c="#6b5f78" w={0.8} />
      </>
    ),
    front: (
      <>
        <path d="M46.2 21.5c3.7-.7 6.9.4 9.7 3.3-2.9.4-5 .9-6.3 1.6 1.2 1.6 1.9 3.7 2.1 6.4-3.7-2.1-6-5.3-6.7-9.6Z" fill={p.wear.dark} />
        <path d="M17.3 26.5C14.5 14 20.5 7 32 7s17.5 7 14.7 19.5c-4.3-4.2-9.2-6.3-14.7-6.3s-10.4 2.1-14.7 6.3Z" fill={p.wear.base} />
        <Line d="M18.7 23.8c3.9-3.3 8.3-5 13.3-5s9.4 1.7 13.3 5" c={p.wear.dark} w={1} o={0.7} />
        <Line d="M20.7 16.7c1.7-3.4 4.3-5.5 7.9-6.3" c={p.wear.light} w={1.3} o={0.9} />
        <path d="M27 14.5h.01M33.7 11.7h.01M38.5 15.7h.01M32.7 16.3h.01M23.3 19h.01M42 20.3h.01" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="18.7" cy="35.3" r="2.2" fill="none" stroke={GOLD} strokeWidth="1.15" />
      </>
    ),
  }),
} satisfies Record<string, Draw>;

export type PersonId = keyof typeof KIDS | keyof typeof WOMEN | keyof typeof MEN | keyof typeof HEROES;
export const PEOPLE: Record<PersonId, Draw> = { ...KIDS, ...WOMEN, ...MEN, ...HEROES };
