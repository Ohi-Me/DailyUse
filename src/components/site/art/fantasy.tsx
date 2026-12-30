/** Creatures from stories, drawn for DailyUse. The dragon and the alien are the visitor's own colour all over. */
import { Body, Face, Head, Scarf, type Beast } from "./animals";
import { Both, Curls, GOLD, GOLD_DARK, INK, Line } from "./parts";

export const FANTASY = {
  robot: (p) => (
    <>
      <Line d="M32 8.5V17" c="#97a4bd" w={2.4} />
      <circle cx="32" cy="7.5" r="3.7" fill={p.wear.base} />
      <circle cx="30.9" cy="6.3" r="1.1" fill="#fff" opacity=".8" />
      <Both>
        <rect x="6.5" y="27" width="7.5" height="14" rx="3.5" fill={p.wear.dark} />
        <rect x="6.5" y="27" width="4.2" height="14" rx="2.1" fill={p.wear.base} />
      </Both>
      <rect x="27" y="49" width="10" height="6" fill="#97a4bd" />
      <path d="M13 64c0-7 5-10.7 12-10.7h14c7 0 12 3.7 12 10.7Z" fill="#dfe5f0" />
      <path d="M32 63c-3-1.9-4.5-3.7-3.9-5.3.7-1.4 2.7-1.5 3.9.2 1.2-1.7 3.2-1.6 3.9-.2.6 1.6-.9 3.4-3.9 5.3Z" fill={p.wear.base} />
      <Head d="M24 15.5h16c7 0 11.5 4.5 11.5 11.5v13c0 7-4.5 11.5-11.5 11.5H24c-7 0-11.5-4.5-11.5-11.5V27c0-7 4.5-11.5 11.5-11.5Z" base="#edf1f8" dark="#7787a6">
        <Line d="M17 24.5c.9-2.7 2.7-4.3 5.5-4.8" c="#fff" w={1.7} />
      </Head>
      <rect x="17" y="21.5" width="30" height="23.5" rx="8" fill="#26305a" />
      <path d="M19 30c0-4 2.5-6.5 6.5-6.5h7C26 26 21.5 30.5 19 37Z" fill="#fff" opacity=".1" />
      <Face p={p} x={7} y={31.5} r={3.1} fill="#7ff5dc">
        <Line d="M27.5 38.5c2.7 2.5 6.3 2.5 9 0" c="#7ff5dc" w={1.7} />
        <path d="M20.7 37.5h2.4M40.9 37.5h2.4" stroke="#ff9ab0" strokeWidth="1.7" strokeLinecap="round" />
      </Face>
      <path d="M17.7 48.3h.01M46.3 48.3h.01" stroke="#a9b5ca" strokeWidth="1.7" strokeLinecap="round" />
    </>
  ),
  unicorn: (p) => (
    <>
      <path d="M22 13.5C11.5 14.5 7.5 24.5 9.5 35c1 5.3-.7 9.5-4 12.3 5 1.3 9.3.2 12.3-3.3.2 5-1.5 9-4.8 12.5 7.5.5 12.3-4 13-12L24 20Z" fill={p.wear.base} />
      <path d="M42 13.5C52.5 14.5 56.5 24.5 54.5 35c-1 5.3.7 9.5 4 12.3-5 1.3-9.3.2-12.3-3.3-.2 5 1.5 9 4.8 12.5-7.5.5-12.3-4-13-12L40 20Z" fill={p.wear.dark} />
      <Line d="M14.3 23c-1.7 4-1.7 8-.7 12M16.7 29.5c-.5 4 0 8 1.3 11.5" c={p.wear.light} w={1.3} />
      <path d="M19.5 64c0-7 2-12.5 4-17.5h17c2 5 4 10.5 4 17.5Z" fill="#eae3f6" />
      <Both>
        <path d="M21 20.5c-3.3-4.5-3.7-9.3-1.5-13.7 4.2 1.9 7 5.3 7.9 10Z" fill="#fdfaff" />
        <path d="M21.7 17.5c-1.4-2.5-1.7-4.9-1-7.3 2.1 1.3 3.5 3.2 4.2 5.7Z" fill="#fbc4d6" />
      </Both>
      <path d="M28.3 18.5 31 1.9c.3-1.4 1.7-1.4 2 0l2.7 16.6Z" fill="#f7c653" />
      <Line d="m30.3 7.5 3 1.5M29.7 11.3l4.3 1.9M29.1 15l5.6 2.3" c={GOLD_DARK} w={1} o={0.8} />
      <Head d="M32 15c-8.7 0-13.7 5.5-13.7 13.9 0 5.5 1.7 9.3 3 13.7 1.5 5.3 5.2 8.9 10.7 8.9s9.2-3.6 10.7-8.9c1.3-4.4 3-8.2 3-13.7 0-8.4-5-13.9-13.7-13.9Z" base="#fffdff" dark="#9c86c9">
        <ellipse cx="32" cy="48" rx="13" ry="8.7" fill="#fbcfdf" />
      </Head>
      <Face p={p} x={7.2} y={31.5} r={2.6} cheek={[22, 38]}>
        <Both>
          <Line d="m21.5 29.5-1.9-1M21.3 31.5l-2-.1" c={INK} w={0.9} />
          <ellipse cx="28.3" cy="43.7" rx="1.1" ry="1.4" fill="#d97fa3" />
        </Both>
        <Line d="M28.5 47.2c2.2 1.5 4.8 1.5 7 0" c="#c0587f" w={1.2} />
      </Face>
      <path d="M32.5 13.5c-7.2-.3-11.3 4.7-10.5 11.8 3-.7 5.2-2.4 6.5-5 .2 3 1.3 5.2 3.3 6.7 2-1.5 3.2-3.7 3.5-6.5 1.7 2 3.8 3.2 6.4 3.5.4-6.2-3-10.2-9.2-10.5Z" fill={p.wear.base} />
      <Line d="M24.7 21.5c.7-2.3 2.2-3.9 4.5-4.7M32.3 23c.3-2.3.3-4.3-.1-6" c={p.wear.light} w={1.1} />
    </>
  ),
  dragon: (p) => (
    <>
      <Both>
        <path d="M15 44C7 39.5 2.5 43 .5 52c3.7-1.9 6.5-2 8.5-.3 1.3-2.2 3.5-3.2 6.5-3Z" fill={p.wear.dark} />
        <path d="M23 20.5C17 18 13.9 12.3 15.3 5c3 4.9 7.7 7.7 13.2 9Z" fill="#fff1cd" />
        <Line d="m17 12.7 3.3-1.5M20 16.3l3.3-2" c="#e0c48b" w={1} />
        <path d="M16 32C9.7 30.5 5.5 25.7 4.5 19c6-.3 11 1.7 14.5 6.3Z" fill={p.wear.light} />
        <Line d="M7.5 21.5c3 1.9 5.7 4.3 8 7.3" c={p.wear.dark} w={1} o={0.7} />
      </Both>
      <Body fill={p.wear.base} />
      <path d="M22 64c0-7 3.7-11.5 10-11.5S42 57 42 64Z" fill="#fff1cd" />
      <Line d="M24 58.3c5.2 1.3 10.8 1.3 16 0M22.7 62.5c6 1.3 12.6 1.3 18.6 0" c="#e8cd96" w={1.1} />
      <path d="m32 6 3.7 10h-7.4Z" fill={p.wear.dark} />
      <Head d="M32 14.5c-9.7 0-16.3 5.7-16.3 14.3 0 3.5-2.2 5.7-2.2 9.7 0 7.7 8.2 13 18.5 13s18.5-5.3 18.5-13c0-4-2.2-6.2-2.2-9.7 0-8.6-6.6-14.3-16.3-14.3Z" base={p.wear.base} dark={p.wear.dark}>
        <path d="M32 36.5c-10.5 0-17 3.7-17.5 9.5 2 5 9 8 17.5 8s15.5-3 17.5-8c-.5-5.8-7-9.5-17.5-9.5Z" fill={p.wear.light} />
        <Line d="M29.5 19.5c1.5 1.3 3.5 1.3 5 0M27.3 23c1.3 1.3 3 1.3 4.3 0M32.4 23c1.3 1.3 3 1.3 4.3 0" c={p.wear.dark} w={1} o={0.8} />
      </Head>
      <g className="ch-turn">
        <Both>
          <ellipse cx="24" cy="30.7" rx="4.7" ry="5.1" fill="#fff" />
          <ellipse cx="28" cy="40.3" rx="1.1" ry=".8" fill={p.wear.dark} />
          <path d="m25.3 46.2 1.5 2.9 1.7-1.9Z" fill="#fff" />
        </Both>
        <Line d="M22 44.3c2.7 2.5 6 3.7 10 3.7s7.3-1.2 10-3.7" c={INK} w={1.25} />
      </g>
      <Face p={p} x={7.7} y={31.2} r={3} cheek={[18.7, 40.5]} />
    </>
  ),
  alien: (p) => (
    <>
      <Both>
        <Line d="M25.5 17c-1.3-5-4.5-8.2-9.3-9" c={p.wear.dark} w={2.1} />
        <circle cx="15.3" cy="7.9" r="3.3" fill={p.wear.light} />
        <circle cx="14.3" cy="6.9" r="1" fill="#fff" opacity=".8" />
      </Both>
      <Body fill="#e4e9f3" />
      <path d="M18 51.5c4 2.5 8.7 3.7 14 3.7s10-1.2 14-3.7l1.5 3.5c-4.3 3-9.5 4.5-15.5 4.5s-11.2-1.5-15.5-4.5Z" fill="#a9b5cd" />
      <circle cx="32" cy="61" r="2.3" fill={GOLD} />
      <Head d="M32 12.5c-12.3 0-20 7-20 16.7C12 39 21.5 52 32 52s20-13 20-22.8c0-9.7-7.7-16.7-20-16.7Z" base={p.wear.base} dark={p.wear.dark}>
        <Line d="M17.5 22.5c2-3.5 5.2-5.7 9.5-6.5" c={p.wear.light} w={1.7} />
        <g fill={p.wear.dark} opacity=".45">
          <circle cx="38" cy="17" r="1.7" />
          <circle cx="42" cy="20.3" r="1.1" />
          <circle cx="37" cy="21" r=".9" />
        </g>
      </Head>
      <g className="ch-turn">
        <Both>
          <ellipse cx="17.7" cy="40.2" rx="2.5" ry="1.7" fill="#ff8d9c" opacity=".55" />
        </Both>
        <g className="ch-eyes" style={{ transformOrigin: "32px 31px" }}>
          <g className="ch-look">
            {[-1, 1].map((s) => (
              <g key={s} transform={`translate(${32 + s * 9.2} 31.3)`}>
                <ellipse rx="5.8" ry="7.3" transform={`rotate(${s * 22})`} fill={INK} />
                <ellipse cx="-1" cy="-3" rx="1.7" ry="2" fill="#fff" />
                <circle cx="2" cy="2.7" r=".9" fill="#fff" opacity=".7" />
              </g>
            ))}
          </g>
        </g>
        <Line d="M28.7 43.7c2 1.7 4.6 1.7 6.6 0" c={INK} w={1.35} />
      </g>
    </>
  ),
  yeti: (p) => (
    <>
      <Both>
        <path d="M22.5 17.5c-6.3-.3-10.5-4-11.5-10.3 5.3-.7 10.3 1.7 14.3 6.3Z" fill="#ecd9b3" />
        <Line d="M14.5 10.3c2.5.6 4.7 1.9 6.7 3.9" c="#c9ae7c" />
      </Both>
      <Curls y={63} rx={19.5} ry={9.5} r={5.3} from={180} to={360} n={10} fill="#d5e2f2" />
      <Body fill="#d5e2f2" />
      <Curls y={33} rx={16.5} ry={16} r={5.3} from={0} to={342} n={20} fill="#e6eff9" />
      <Curls y={32} rx={15.7} ry={15.5} r={5.1} from={150} to={330} n={11} fill="#f8fbff" />
      <Head d="M32 15.5c-10.3 0-17 6.9-17 16.8S21.7 49 32 49s17-6.8 17-16.7-6.7-16.8-17-16.8Z" base="#f8fbff" dark="#a9c0dd">
        <path d="M32 23.5c-3.3-3.3-8.3-3.2-11 .3-3.3 4.3-3 11.5.3 16.2 2.5 3.6 6.2 5.3 10.7 5.3s8.2-1.7 10.7-5.3c3.3-4.7 3.6-11.9.3-16.2-2.7-3.5-7.7-3.6-11-.3Z" fill="#8dbbec" />
        <path d="M32 23.5c-3.3-3.3-8.3-3.2-11 .3-.8 1-1.4 2.3-1.7 3.6 3.3-2.5 7.5-3 12.7-1.2 5.2-1.8 9.4-1.3 12.7 1.2-.3-1.3-.9-2.6-1.7-3.6-2.7-3.5-7.7-3.6-11-.3Z" fill="#5f93cf" opacity=".55" />
      </Head>
      <Face p={p} x={6.6} y={31.5} r={2.5} cheek={[21.7, 37]}>
        <Line d="M31 35.5c.6.7 1.4.7 2 0" c="#4a78b3" w={1.2} />
        <path d="M26.3 38.5c3.5 1.3 7.9 1.3 11.4 0-.4 3.5-2.5 5.5-5.7 5.5s-5.3-2-5.7-5.5Z" fill="#3d2a52" />
        <path d="m27.8 39 .9 2.3 1.3-1.8ZM36.2 39l-.9 2.3-1.3-1.8Z" fill="#fff" />
        <path d="M29.5 42.9c1.6-1.3 3.4-1.3 5 0-1.5 1.5-3.5 1.5-5 0Z" fill="#ef7f8c" />
      </Face>
      <path d="M24.5 20.5c1.2-5 4-7.9 8.2-8.7-.5 1.6-.3 3.1.7 4.6 1.6-1.2 3.5-1.7 5.6-1.5-.9 1.9-.8 3.7.3 5.6-4.9 2.4-9.8 2.4-14.8 0Z" fill="#fff" />
      <Line d="M28.5 20c.6-2.3 1.7-4 3.2-5.2" c="#c3d5ea" w={0.95} />
      <Scarf p={p} />
    </>
  ),
} satisfies Record<string, Beast>;
