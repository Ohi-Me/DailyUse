import type { CupId } from "@/lib/site";

const Steam = () => (
  <g className="cup-steam">
    <path d="M26 15c-4-5 4-7 0-12" />
    <path d="M38 15c-4-5 4-7 0-12" />
  </g>
);
/** What is on the menu, drawn on a 64 by 64 grid with its foot at the bottom. */
const ART: Record<CupId, React.ReactNode> = {
  chai: (
    <>
      <path d="M19 24h26l-4 38H23Z" fill="#fff" opacity=".75" />
      <path d="M20 31h24l-3 29H23Z" fill="#c97b3c" />
      <path d="M20 31h24l-.5 5h-23Z" fill="#e7a868" />
      <path d="M27 31l1.5 29M37 31l-1.5 29" stroke="#fff" strokeWidth="2" opacity=".45" />
      <path d="M19 24h26" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  filter: (
    <>
      <path d="M10 48h44l-4 14H14Z" fill="#aeb6cc" />
      <path d="M8 46h48v4H8Z" fill="#dfe4f1" />
      <path d="M20 20h24l-3 28H23Z" fill="#cbd2e4" />
      <path d="M36 20h8l-3 28h-6Z" fill="#aeb6cc" />
      <path d="M17 19h30v4H17Z" fill="#eef1f9" />
      <ellipse cx="32" cy="20" rx="13" ry="2.6" fill="#8a5a3a" />
    </>
  ),
  cappuccino: (
    <>
      <path d="M45 32h4a8 8 0 0 1 0 16h-6" fill="none" stroke="#c3c9e6" strokeWidth="5" />
      <path d="M12 27h36v11a18 18 0 0 1-18 18 18 18 0 0 1-18-18Z" fill="#fff" />
      <path d="M38 27h10v11a18 18 0 0 1-18 18c6-4 8-14 8-29Z" fill="#e4e8f4" />
      <path d="M12 28c-2-9 7-9 9-7 3-6 12-6 15 0 4-3 13-1 12 7Z" fill="#fff3df" />
      <path d="M22 24c4-3 10-3 15 0" fill="none" stroke="#c98d5b" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="30" cy="59.5" rx="22" ry="2.8" fill="#fff" />
    </>
  ),
  pot: (
    <>
      <path d="M46 28c12-2 12 20 0 22" fill="none" stroke="#573f3a" strokeWidth="5" />
      <path d="M17 36 6 26l5-3 9 6Z" fill="#77524b" />
      <path d="M18 24h28l4 38H14Z" fill="#df4527" />
      <path d="M38 24h8l4 38H38Z" fill="#77524b" />
      <path d="M17 24c1-8 29-8 30 0Z" fill="#b28379" />
      <circle cx="32" cy="15" r="3.5" fill="#ff7a55" />
      <path d="M32 53c-6-4-9-7-9-11a4.6 4.6 0 0 1 9-2 4.6 4.6 0 0 1 9 2c0 4-3 7-9 11Z" fill="#ff7a55" />
    </>
  ),
  // A jar that somebody drops coins into.
  own: (
    <>
      <path d="M16 26h32v28a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8Z" fill="#fff" opacity=".8" />
      <path d="M19 42h26v11a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6Z" fill="#ff7a55" />
      <circle cx="26" cy="43" r="5.5" fill="#ffd772" />
      <circle cx="38" cy="42" r="5.5" fill="#e3ab3c" />
      <circle cx="32" cy="48" r="5.5" fill="#ffe3a0" />
      <path d="M41 26h7v28a8 8 0 0 1-8 8h-3c3-2 4-5 4-8Z" fill="#fff" opacity=".45" />
      <rect x="13" y="20" width="38" height="7" rx="3.5" fill="#ef6a4c" />
      <circle cx="32" cy="11" r="6" fill="#ff7a55" />
      <circle cx="32" cy="11" r="3" fill="#e3ab3c" />
    </>
  ),
};
export const Cup = ({ kind, className }: { kind: CupId; className?: string }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
    {kind !== "own" && <Steam />}
    {ART[kind]}
  </svg>
);
