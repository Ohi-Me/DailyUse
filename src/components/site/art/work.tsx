/** People dressed for what they do, drawn for DailyUse. Hats and uniforms take the visitor's own colour. */
import { useId } from "react";
import { Arms, Buttons, Collar, Lapels, RoundNeck, Shine, SHOULDERS, STUBBLE, Stud, TIED, Torso } from "./clothes";
import { Both, CREAM, GOLD, Line } from "./parts";
import type { Draw } from "./people";

/** Short hair seen under a hat: the forehead line and the sides. */
const UNDER_HAT = "M19 29.5c-1.2-4.2-1.2-8.2 0-12h26c1.2 3.8 1.2 7.8 0 12-.6-3.1-1.7-5.3-3.3-6.6-6.4-1.5-13-1.5-19.4 0-1.6 1.3-2.7 3.5-3.3 6.6Z";

/** The striped shirt of a painter, with the stripes kept inside it. */
function Breton() {
  const id = useId();
  return (
    <>
      <clipPath id={id}>
        <path d={SHOULDERS.woman} />
      </clipPath>
      <Torso of="woman" fill="#fbf9f5" />
      <path d="M8 57.2c7-1.8 15-2.7 24-2.7s17 .9 24 2.7M8 61c7-1.8 15-2.7 24-2.7s17 .9 24 2.7M8 64.8c7-1.8 15-2.7 24-2.7s17 .9 24 2.7" clipPath={`url(#${id})`} fill="none" stroke="#37437f" strokeWidth="1.35" />
    </>
  );
}

export const WORK = {
  "woman-doctor": (p) => ({
    head: "woman",
    mouth: "smile",
    lashes: true,
    back: <path d="M32 9.3c-10.4 0-16.2 6.3-16.2 16.6 0 7.4-.6 12.9-2.3 17.9 3.1 1.9 6.8 2.4 10.7 1.6h15.6c3.9.8 7.6.3 10.7-1.6-1.7-5-2.3-10.5-2.3-17.9 0-10.3-5.8-16.6-16.2-16.6Z" fill={p.hair.dark} />,
    clothes: (
      <>
        <Torso of="woman" fill="#fbfcff" />
        <Arms of="woman" c="#ccd4e5" />
        <path d="M25.6 48.3 32 62.5l6.4-14.2Z" fill={p.wear.base} />
        <path d="M27.6 47v1L32 55.6l4.4-7.6v-1Z" fill={p.skin.base} />
        <Line d="m27 48.6 5 8.6 5-8.6" c={p.wear.dark} w={1.1} />
        <Lapels c="#fff" dark="#c3ccdf" />
        <Line d="M25 48.8c-2.2 3.3-3 6.7-2.6 10.2M39 48.8c2.2 3 3.1 5.9 2.8 8.7" c="#3a4468" w={1.35} />
        <Line d="M22.4 59c-1.1.8-1.6 1.9-1.6 3.4M22.4 59c1.2.7 1.8 1.8 1.9 3.2" c="#3a4468" w={1.15} />
        <circle cx="41.7" cy="59.4" r="2.35" fill="#9aa7c4" />
        <circle cx="41.7" cy="59.4" r="1.3" fill="#e8edf7" />
      </>
    ),
    hair: "M27.7 10.3C19.6 11.3 16.4 17.6 16.7 26.4c.1 2.5.5 4.7 1.3 6.6.6-5.6 2.5-9.8 5.6-12.4 2.2-1.9 3.9-4.4 5-7.5 4.2 4.7 8.7 7.8 13.3 9.4 2.3 2.5 3.7 6 4.1 10.5.8-1.9 1.2-4.1 1.3-6.6C47.6 15.6 40.4 8.8 27.7 10.3Z",
    strands: (
      <>
        <Shine d="M32.5 12c5.1.6 8.6 2.7 10.6 6.4" t={p.hair} w={1.2} />
        <Line d="M29.9 14.6c3 3.1 6.5 5.3 10.4 6.7M27.7 13.4c-.1-1-.4-1.9-.9-2.7" c={p.hair.dark} w={0.85} />
      </>
    ),
    front: <Stud c="#fff" />,
  }),
  "woman-engineer": (p) => ({
    head: "woman",
    mouth: "grin",
    lashes: true,
    back: (
      <>
        <path d="M18.5 20c-2.4 6.8-3.4 13.8-3.1 20.9.2 4.3 4.1 6.3 8.6 4.6h16c4.5 1.7 8.4-.3 8.6-4.6.3-7.1-.7-14.1-3.1-20.9Z" fill={p.hair.dark} />
        <Both>
          <Line d="M18.3 30.5c-.6 3.7-.7 7-.3 10" c={p.hair.light} w={0.95} o={0.6} />
        </Both>
      </>
    ),
    clothes: (
      <>
        <Torso of="woman" fill="#3b4674" />
        <RoundNeck p={p} band="#2b3459" />
        <Both>
          <path d="M14.9 64c-.3-6 2.6-10.2 8.4-12.9l2.8-1.2c.3 6.1 1.8 10.8 4.4 14.1Z" fill={p.wear.base} />
          <path d="M20.2 52.7c-.4 4.1.1 7.9 1.5 11.3" fill="none" stroke="#fdfbe8" strokeWidth="2.3" />
          <Line d="M25.9 50.4c.4 5.5 1.7 10 4 13.6" c={p.wear.dark} w={0.9} />
        </Both>
      </>
    ),
    hair: "M18.2 30.5c-1.2-9.7 3.4-15 13.8-15s15 5.3 13.8 15c-1.4-4-3.8-6.7-7.2-8.1-4 1-9 1-13.2 0-3.4 1.4-5.8 4.1-7.2 8.1Z",
    front: (
      <g transform="translate(0 -2.4)">
        <path d="M16.7 22.2C16.3 11.3 22 4.4 32 4.4s15.7 6.9 15.3 17.8c-4.9-1.8-10-2.7-15.3-2.7s-10.4.9-15.3 2.7Z" fill={p.wear.base} />
        <path d="M37 5.1c7.2 1.8 10.7 7.9 10.3 17.1-1.7-.6-3.4-1.1-5.1-1.5.5-6.6-1.2-11.8-5.2-15.6Z" fill={p.wear.dark} opacity=".5" />
        <Line d="M24 7.3c-2.2 3.4-3.1 7.6-2.8 12.7M40 7.3c2.2 3.4 3.1 7.6 2.8 12.7" c={p.wear.dark} w={0.95} o={0.65} />
        <path d="M28.6 4.9c2.2-.7 4.6-.7 6.8 0l.9 14.7c-2.8-.3-5.8-.3-8.6 0Z" fill={p.wear.light} />
        <Line d="M19.6 14.8c.8-2.7 2.1-4.8 4-6.3" c={p.wear.light} w={1.2} o={0.9} />
        <path d="M13.6 23.5c5.5-3.1 11.6-4.7 18.4-4.7s12.9 1.6 18.4 4.7c1.4.8.9 2.7-.7 2.6-11.7-1.5-23.7-1.5-35.4 0-1.6.1-2.1-1.8-.7-2.6Z" fill={p.wear.base} />
        <Line d="M14.7 25.5c11.4-1.5 23.2-1.5 34.6 0" c={p.wear.dark} w={1.05} />
      </g>
    ),
  }),
  "woman-pilot": (p) => ({
    head: "woman",
    mouth: "smile",
    lashes: true,
    back: (
      <>
        <path d={TIED} fill={p.hair.dark} />
        <circle cx="45.6" cy="37.8" r="4.5" fill={p.hair.base} />
        <Line d="M46.3 35.3c1.5.4 2.3 1.5 2.3 3" c={p.hair.light} w={0.95} o={0.75} />
      </>
    ),
    clothes: (
      <>
        <Torso of="woman" fill="#f8f9fd" />
        <Arms of="woman" c="#ccd4e5" />
        <Collar p={p} />
        <path d="M30.7 56h2.6l1.5 8h-5.6Z" fill={p.wear.base} />
        <path d="M30 53h4l.7 1.6-1.2 1.9h-3l-1.2-1.9Z" fill={p.wear.dark} />
        <Both>
          <path d="M11 57.3c2-2.6 5-4.4 8.9-5.4l1.2 3.2c-3.4.8-6.1 2.4-8 4.8Z" fill={p.wear.base} />
          <Line d="m14.5 54.9 1.7 2.7M17.2 53.4l1.3 2.8" c={GOLD} w={0.95} />
        </Both>
      </>
    ),
    hair: "M18.4 29c-.4-9 4-13.3 13.6-13.3S46 20 45.6 29c-1.9-4.6-6.3-7.1-13.6-7.6-7.3.5-11.7 3-13.6 7.6Z",
    front: (
      <>
        <g transform="translate(0 -1.6)">
        <path d="M12.9 14.2C15.2 7.8 22.8 4 32 4s16.8 3.8 19.1 10.2c.8 2.1-.4 3.7-2.5 4.1-11 2-22.2 2-33.2 0-2.1-.4-3.3-2-2.5-4.1Z" fill={p.wear.base} />
        <path d="M39.8 5c5.9 1.4 9.8 4.5 11.3 9.2.8 2.1-.4 3.7-2.5 4.1-2.6.5-5.3.9-7.9 1.1 2.3-5.4 2-10.2-.9-14.4Z" fill={p.wear.dark} opacity=".5" />
        <Line d="M17 12.4c2.5-3.2 6.4-5.2 11.5-6" c={p.wear.light} w={1.25} />
        <path d="M17.6 17.3c9.6 1.6 19.2 1.6 28.8 0v5.6c-9.5-2-19.3-2-28.8 0Z" fill={p.wear.dark} />
        <Line d="M17.9 21.5c9.3-1.9 18.9-1.9 28.2 0" c={GOLD} w={1.15} />
        <path d="M18 22.6c9.1-2.5 18.9-2.5 28 0 1.7 3.1-.2 5.4-3.2 4.8-7.1-1.3-14.5-1.3-21.6 0-3 .6-4.9-1.7-3.2-4.8Z" fill="#1f2236" />
        <Line d="M21.7 23.9c3.1-.8 6.3-1.2 9.6-1.2" c="#636a94" w={0.95} />
        <path d="M32 14.4c-2.1-2.7-5.2-3.7-9.2-3 1.5 2.3 3.5 3.6 6.2 3.9ZM32 14.4c2.1-2.7 5.2-3.7 9.2-3-1.5 2.3-3.5 3.6-6.2 3.9Z" fill={GOLD} />
        <circle cx="32" cy="13.7" r="2.3" fill={GOLD} />
        <circle cx="32" cy="13.7" r="1.1" fill="#fff6dc" />
        </g>
        <Stud />
      </>
    ),
  }),
  "woman-artist": (p) => ({
    head: "woman",
    mouth: "lips",
    lashes: true,
    ears: false,
    back: <path d="M32 9.7c-10.7 0-16.6 6.4-16.8 16.8-.1 4.6-1.3 7.6-2.8 10.6-1.7 3.9-.1 7.7 3.9 8.7 3 .8 5.8-.1 7.6-2.2h16.2c1.8 2.1 4.6 3 7.6 2.2 4-1 5.6-4.8 3.9-8.7-1.5-3-2.7-6-2.8-10.6C48.6 16.1 42.7 9.7 32 9.7Z" fill={p.hair.dark} />,
    clothes: (
      <>
        <Breton />
        <path d="M24.7 48.8c1.8 2.5 4.2 3.8 7.3 3.8s5.5-1.3 7.3-3.8c-1.4-.4-2.4-.9-3-1.6h-8.6c-.6.7-1.6 1.2-3 1.6Z" fill={p.skin.base} />
        <path d="M23.5 49.2c1.9-.4 3.1-1.1 3.8-2 1.2 1.6 2.8 2.4 4.7 2.4s3.5-.8 4.7-2.4c.7.9 1.9 1.6 3.8 2-1.7 3.6-4.6 5.4-8.5 5.4s-6.8-1.8-8.5-5.4Z" fill={p.wear.base} />
        <path d="M34.4 52.8c2.5.7 4.6 2.6 6.4 5.6l-3.7.2-.9 2.7c-1.9-2.5-2.9-5.1-3-7.9Z" fill={p.wear.dark} />
        <Line d="M26 50.7c1.6 1.4 3.4 2 5.5 2" c={p.wear.light} w={1} />
      </>
    ),
    hair: "M18 32c-2.6-10.4 2.1-18.6 14-18.6S48.6 21.6 46 32c-1.3-2.5-2.1-5.2-2.4-8.2-4.9-.3-9-1.6-12-3.9-2.6 3.4-6.4 5.4-11.5 6-1 1.7-1.7 3.8-2.1 6.1Z",
    mark: <Line d="M38.3 35.1c1.6.5 3.2.2 4.6-.8" c="#4f9fdd" w={1.7} />,
    front: (
      <>
        <Both>
          <path d="M18.1 27c-.3 4.2-1.1 7.2-2.5 10.2-1.4 3.2-.3 6 2.6 6.7 2.1.5 3.8-.3 4.4-2-2.3-.6-3.2-2.3-2.9-4.8.4-3.4-.2-6.7-1.6-10.1Z" fill={p.hair.base} />
          <Line d="M17.3 34.5c-.8 2.3-1.4 4.2-1 6" c={p.hair.light} w={0.95} o={0.8} />
        </Both>
        <path d="M13.6 17.6C12.2 11 19.2 4.3 30.7 3.7c12.1-.6 20.6 4.8 20.2 11.3-.3 4.4-5.7 5.8-13.9 5.8-8.6 0-15 3-19.7 2.2-2.2-.4-3.2-2.8-3.7-5.4Z" fill={p.wear.base} />
        <path d="M14.4 20.3c5 1.2 11.5-1.8 21.4-2.1 7.6-.2 13.2-.6 15.1-3.2-.3 4.4-5.7 5.8-13.9 5.8-8.6 0-15 3-19.7 2.2-1.3-.2-2.3-1.3-2.9-2.7Z" fill={p.wear.dark} />
        <Line d="M31 4c-.3-1.3.1-2.4 1.2-3.1" c={p.wear.dark} w={1.8} />
        <Line d="M18.5 13.2c2.1-3.6 6-5.8 11.5-6.6" c={p.wear.light} w={1.35} />
      </>
    ),
  }),

  "man-chef": (p) => ({
    head: "man",
    mouth: "none",
    brow: 1.8,
    clothes: (
      <>
        <Torso of="man" fill="#fbfcff" />
        <Arms of="man" c="#ccd4e5" />
        <Line d="M25.3 53.5c-1.2 3.4-1.8 6.9-1.7 10.5" c="#ccd4e5" />
        {[[28.3, 58.6], [28.1, 62.6], [35.7, 58.6], [35.9, 62.6]].map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="1" fill={p.wear.base} />
        ))}
        <path d="M24.4 46.6c1.9 2.5 4.4 3.8 7.6 3.8s5.7-1.3 7.6-3.8l2.1 3.6c-2.5 3.1-5.7 4.6-9.7 4.6s-7.2-1.5-9.7-4.6Z" fill={p.wear.base} />
        <Line d="M24.8 49.7c1.9 1.9 4.2 2.8 6.9 2.9" c={p.wear.light} w={1.05} />
        <path d="M30.2 52.9h3.6l2.9 5.6-4.7-1.9-4.7 1.9Z" fill={p.wear.dark} />
      </>
    ),
    hair: UNDER_HAT,
    mark: (
      <>
        <Line d="M29.3 39.9c1.7 1.3 3.7 1.3 5.4 0" c={p.skin.lip} w={1.4} />
        <path d="M32 35.1c-2.1-1.5-5.3-1.1-7.6 1.2-1.1.9-2.5.8-3.2-.5-.5 2.7 1.7 4.4 4.5 3.8 2.6-.5 4.8-1.7 6.3-3.3 1.5 1.6 3.7 2.8 6.3 3.3 2.8.6 5-1.1 4.5-3.8-.7 1.3-2.1 1.4-3.2.5-2.3-2.3-5.5-2.7-7.6-1.2Z" fill={p.hair.base} />
      </>
    ),
    front: (
      <>
        <path d="M20 16.7c-5.7-.5-8.2-6.2-5-10.2C17.2 3.8 21 3.4 23.7 5.2 25.2 1.8 28.4.3 32 .3s6.8 1.5 8.3 4.9c2.7-1.8 6.5-1.4 8.7 1.3 3.2 4 .7 9.7-5 10.2Z" fill="#fff" />
        <path d="M40.3 5.2c2.7-1.8 6.5-1.4 8.7 1.3 3.2 4 .7 9.7-5 10.2h-5c2.7-3.7 3.2-7.5 1.3-11.5Z" fill="#e3e8f3" />
        <Line d="M24.8 14.6c-.6-3-.5-5.6.2-7.9M32 14.2V9.5M39.2 14.6c.6-3 .5-5.6-.2-7.9" c="#ccd4e5" w={1.05} />
        <path d="M19 15.4h26l-.4 8c-8.3-1.6-16.9-1.6-25.2 0Z" fill="#f4f6fb" />
        <Line d="M19.5 23.2c8.2-1.6 16.8-1.6 25 0" c="#c3ccdf" w={1.1} />
      </>
    ),
  }),
  "man-farmer": (p) => ({
    head: "man",
    mouth: "smile",
    brow: 1.8,
    clothes: (
      <>
        <Torso of="man" fill={CREAM} />
        <Arms of="man" c="#ddd2bd" />
        <path d="m36.3 54.8 6-3.1L46 64h-7.8Z" fill={p.wear.dark} />
        <Line d="m39.7 59.5 4.6-1.2M39 56.9l4-1.6" c="#fff" w={0.8} o={0.65} />
        <path d="M23.6 46.7c2.3 2.6 5.1 3.9 8.4 3.9s6.1-1.3 8.4-3.9l4 3.7c-3.3 4.4-7.4 6.6-12.4 6.6s-9.1-2.2-12.4-6.6Z" fill={p.wear.base} />
        <Line d="M21.9 52.3c2.9 2.6 6.3 3.9 10.1 3.9 1.6 0 3-.2 4.4-.6M22.7 49.2l-1.3 3M25.7 52.7l1.2-3M30 54.3l.5-3.3M35 54.2l-.7-3.2" c="#fff" w={0.8} o={0.6} />
      </>
    ),
    beard: <path d={STUBBLE} fillRule="evenodd" fill={p.hair.base} opacity=".34" />,
    hair: UNDER_HAT,
    over: (
      <>
        <Line d="M35.2 38.5c3.9-.3 7.8-1.9 11.4-4.6" c="#b98a35" w={1.05} />
        <g fill="#eec05c">
          {[[46.4, 34.9, -58], [47.4, 32.2, -10], [48.6, 33.2, -58], [49.6, 30.4, -10], [50.8, 31.4, -58], [52.2, 29.2, -36]].map(([x, y, a]) => (
            <ellipse key={x} cx={x} cy={y} rx="1.75" ry=".95" transform={`rotate(${a} ${x} ${y})`} />
          ))}
        </g>
      </>
    ),
    front: (
      <g transform="translate(0 -1.3)">
        <path d="M20.6 18.5C19.7 8.8 23.3 3 32 3s12.3 5.8 11.4 15.5Z" fill="#eec873" />
        <path d="M37.2 4c5 2 7 7 6.2 14.5h-4.6c1.4-5.4.8-10.3-1.6-14.5Z" fill="#cf9f4c" opacity=".55" />
        <Line d="M24.3 7.7c5-1.5 10.4-1.5 15.4 0M22 11.4c6.6-1.7 13.4-1.7 20 0" c="#cf9f4c" w={0.85} />
        <path d="M20.6 13.8c7.5-1.6 15.3-1.6 22.8 0l.1 5.4h-23Z" fill={p.wear.base} />
        <path d="M5.8 22.2C9.4 18 19.6 15.7 32 15.7s22.6 2.3 26.2 6.5c1.1 1.3.1 3-1.5 2.6C49.2 23 41 22 32 22S14.8 23 7.3 24.8c-1.6.4-2.6-1.3-1.5-2.6Z" fill="#f6d996" />
        <Line d="M10.5 21c6.1-2.2 13.3-3.2 21.5-3.2S47.4 18.8 53.5 21" c="#ddb466" w={0.85} />
        <Line d="M8 23.9C15.2 22.2 23.2 21.3 32 21.3s16.8.9 24 2.6" c="#cf9f4c" w={1.05} />
      </g>
    ),
  }),
  "man-cricketer": (p) => ({
    head: "man",
    mouth: "grin",
    brow: 1.75,
    back: (
      <g transform="rotate(13 50 36)">
        <path d="M45.9 16.5c0-2.9 1.9-5 4.5-5s4.5 2.1 4.5 5V54h-9Z" fill="#f0d09c" />
        <path d="M50.4 11.5c2.6 0 4.5 2.1 4.5 5V54h-2.7V16.3c0-1.9-.6-3.5-1.8-4.8Z" fill="#d3a462" />
        <path d="M45.9 22h9v7.5h-9Z" fill={p.wear.dark} />
        <Line d="M47.7 25.8h5.4" c="#fff" w={1.1} />
      </g>
    ),
    clothes: (
      <>
        <Torso of="man" fill={p.wear.base} />
        <Arms of="man" c={p.wear.dark} />
        <Both>
          <path d="M9.7 55c2.5-2.4 6.3-4 11.1-4.7l1.7-.3-.2 2.8c-4.9.6-9 2.1-12.1 4.6Z" fill="#ff9a3d" />
        </Both>
        <RoundNeck p={p} band="#fff" />
      </>
    ),
    beard: <path d={STUBBLE} fillRule="evenodd" fill={p.hair.base} opacity=".62" />,
    hair: UNDER_HAT,
    mark: (
      <Both>
        <path d="m21.9 33.4 4-.7" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" opacity=".92" />
      </Both>
    ),
    front: (
      <g transform="translate(0 -2.6)">
        <path d="M17.7 22C16.6 10.7 22.2 4.6 32 4.6S47.4 10.7 46.3 22c-4.6-1.5-9.4-2.2-14.3-2.2s-9.7.7-14.3 2.2Z" fill={p.wear.base} />
        <path d="M36.8 5.1c7.2 1.5 10.5 7.2 9.5 16.9-1.6-.5-3.2-.9-4.8-1.3.8-6.3-.8-11.5-4.7-15.6Z" fill={p.wear.dark} opacity=".55" />
        <Line d="M20.7 14.5c1.3-3.6 3.7-6 7.2-7" c={p.wear.light} w={1.3} o={0.9} />
        <circle cx="32" cy="4.8" r="1.4" fill={p.wear.dark} />
        <path d="m32 9 1.2 2.4 2.6.4-1.9 1.9.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.9 2.6-.4Z" fill={GOLD} />
        <path d="M16.3 22.9c4.7-3.5 10-5.3 15.7-5.3s11 1.8 15.7 5.3c1.5 1.2.6 2.9-1.2 2.5-9.6-2.1-19.4-2.1-29 0-1.8.4-2.7-1.3-1.2-2.5Z" fill={p.wear.dark} />
      </g>
    ),
  }),
  "man-headphones": (p) => ({
    head: "man",
    mouth: "smile",
    brow: 1.7,
    clothes: (
      <>
        <Torso of="man" fill={p.wear.base} />
        <Both>
          <path d="M6 64c0-8.2 5.6-12.2 14.8-13.7.6 4.8-.2 9.3-2.4 13.7Z" fill={CREAM} />
          <Line d="M20.8 50.3c.6 4.8-.2 9.3-2.4 13.7" c={p.wear.dark} w={0.9} />
        </Both>
        <RoundNeck p={p} band="#fff" />
        <Line d="M25 48.7c.5 4.7 2.9 7.3 7 7.3s6.5-2.6 7-7.3M32 56.5V64" c={p.wear.dark} w={1.05} />
        <Buttons at={[59, 62.7]} c="#fff" r={0.8} />
      </>
    ),
    hair: "M18.5 30c-3.2-12.3 1.9-21.5 13.5-21.5S48.7 17.7 45.5 30c-1-2.1-1.6-4.6-1.8-7.5-4.9-.6-8.8-3.2-11.7-7.7-2.9 4.5-6.8 7.1-11.7 7.7-.2 2.9-.8 5.4-1.8 7.5Z",
    strands: <Line d="M30.9 14.4c-1.8 3.2-4.4 5.4-7.8 6.7M33.1 14.4c1.8 3.2 4.4 5.4 7.8 6.7M27.5 15.7c-1.4 1.6-3.1 2.8-5.1 3.5M36.5 15.7c1.4 1.6 3.1 2.8 5.1 3.5" c={p.hair.dark} w={0.85} />,
    beard: <path d="M28.7 41c2.1 1.2 4.5 1.2 6.6 0 .5 2.4-.7 4.2-3.3 4.2s-3.8-1.8-3.3-4.2Z" fill={p.hair.base} opacity=".85" />,
    front: (
      <>
        <path d="M16.2 27C15 13.3 21 4.6 32 4.6S49 13.3 47.8 27" fill="none" stroke="#2d3350" strokeWidth="2.9" strokeLinecap="round" />
        <Line d="M19.3 13.7c2-4 5.2-6.5 9.5-7.3" c="#7079a3" w={1} />
        <Both>
          <rect x="12.7" y="23.7" width="6.9" height="12.8" rx="3.3" fill={p.wear.dark} />
          <rect x="12.1" y="25.2" width="4.3" height="9.8" rx="2.1" fill={p.wear.base} />
          <Line d="M13.7 27.7v3.2" c={p.wear.light} w={1} />
        </Both>
      </>
    ),
  }),
} satisfies Record<string, Draw>;
