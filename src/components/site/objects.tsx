/**
 * The things in the drawer, drawn for DailyUse on a 100 by 100 grid. Each one stands for a tool:
 * the picture is what people already use for that job at home.
 */
const INK = "#232544";

/** `size` is relative; most objects are 1. */
export const OBJECTS = [
  { id: "camera", slug: "compress-image", label: "Shrink a photo", size: 1.15 },
  { id: "papers", slug: "merge-pdf", label: "Merge PDFs", size: 1.1 },
  { id: "calculator", slug: "scientific-calculator", label: "Calculator", size: 1.1 },
  { id: "pot", slug: "sip-calculator", label: "Grow savings", size: 1.05 },
  { id: "photo", slug: "exam-form-photo-resizer", label: "Form photo", size: 1 },
  { id: "stamp", slug: "signature-resizer", label: "Signature", size: 0.95 },
  { id: "qr", slug: "upi-qr-code-generator", label: "UPI code", size: 1 },
  { id: "plate", slug: "bill-splitter", label: "Split a bill", size: 1.05 },
  { id: "lock", slug: "password-generator", label: "Password", size: 0.95 },
  { id: "clock", slug: "sleep-calculator", label: "Sleep time", size: 1.1 },
  { id: "scissors", slug: "split-pdf", label: "Split a PDF", size: 1 },
  { id: "cup", slug: "recipe-scaler", label: "Scale a recipe", size: 1 },
  { id: "cake", slug: "age-calculator", label: "Your age", size: 1.05 },
  { id: "coin", slug: "income-tax-calculator", label: "Income tax", size: 0.9 },
] as const;
export type ObjectId = (typeof OBJECTS)[number]["id"];

const ART: Record<Exclude<ObjectId, "clock">, React.ReactNode> = {
  camera: (
    <>
      <path d="M34 22h24l7 12H27Z" fill="#3a3f78" />
      <rect x="6" y="30" width="88" height="54" rx="12" fill="#5560c9" />
      <path d="M6 48h88v14H6Z" fill="#3a3f78" />
      <circle cx="50" cy="56" r="23" fill="#eef0ff" />
      <circle cx="50" cy="56" r="16" fill={INK} />
      <circle cx="50" cy="56" r="9" fill="#6f7ff0" />
      <circle cx="45" cy="50" r="4" fill="#fff" />
      <rect x="75" y="36" width="12" height="7" rx="3" fill="#ffe08a" />
    </>
  ),
  papers: (
    <>
      <rect x="24" y="12" width="56" height="74" rx="6" fill="#f2b3b0" transform="rotate(9 52 49)" />
      <rect x="20" y="12" width="56" height="74" rx="6" fill="#fff" transform="rotate(-4 48 49)" />
      <g transform="rotate(-4 48 49)">
        <rect x="28" y="38" width="32" height="17" rx="4" fill="#e2483d" />
        <text x="44" y="51" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#fff">PDF</text>
        <path d="M29 64h38M29 73h25" stroke="#c9cbe0" strokeWidth="5" strokeLinecap="round" />
        <path d="M56 6v22a6 6 0 0 0 12 0V11a4 4 0 0 0-8 0v16" fill="none" stroke="#5560c9" strokeWidth="3.2" strokeLinecap="round" />
      </g>
    </>
  ),
  calculator: (
    <>
      <rect x="18" y="6" width="64" height="88" rx="11" fill="#1f8a70" />
      <rect x="26" y="15" width="48" height="20" rx="5" fill="#d6f5e3" />
      <text x="69" y="31" textAnchor="end" fontSize="16" fontWeight="700" fill={INK}>108</text>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={27 + (i % 3) * 17} y={43 + Math.floor(i / 3) * 16} width="12" height="11" rx="3.5" fill={i === 2 || i === 5 ? "#ffc53d" : "#eafaf2"} />
      ))}
      <rect x="61" y="75" width="12" height="11" rx="3.5" fill="#ff6b57" />
    </>
  ),
  pot: (
    <>
      <path d="M50 56C49 38 51 30 50 20" stroke="#17805b" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M50 42C32 44 22 34 22 20c18-1 28 7 28 22Z" fill="#2fb47c" />
      <path d="M50 32c0-14 9-23 27-23 0 16-10 25-27 23Z" fill="#54d196" />
      <path d="M20 54h60l-7 36a6 6 0 0 1-6 5H33a6 6 0 0 1-6-5Z" fill="#b4574a" />
      <rect x="15" y="49" width="70" height="14" rx="6" fill="#d9705f" />
      <path d="M42 71h16M42 77h16M44 71c10 0 10 11 0 11l10 9" stroke="#ffe9c9" strokeWidth="3.4" strokeLinecap="round" fill="none" />
    </>
  ),
  photo: (
    <>
      <rect x="16" y="6" width="68" height="88" rx="6" fill="#fff" />
      <rect x="23" y="13" width="54" height="60" rx="3" fill="#a8d5fb" />
      <path d="M28 73c1-16 11-20 22-20s21 4 22 20Z" fill="#7a4fc4" />
      <circle cx="50" cy="38" r="14" fill="#c98a62" />
      <path d="M35 38c-2-18 9-22 16-22s16 5 14 21c-4-7-8-9-15-9s-12 3-15 10Z" fill={INK} />
      <path d="M45 43q5 4 10 0" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M30 84h40" stroke="#c9cbe0" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  stamp: (
    <>
      <circle cx="50" cy="22" r="17" fill="#8a3fb0" />
      <path d="M41 34h18l4 24H37Z" fill="#a655cf" />
      <rect x="17" y="56" width="66" height="20" rx="8" fill="#8a3fb0" />
      <rect x="21" y="76" width="58" height="9" rx="2" fill={INK} />
      <path d="M43 15q5-5 11-2" stroke="#e5c3f5" strokeWidth="4" strokeLinecap="round" fill="none" />
    </>
  ),
  qr: (
    <>
      <path d="M24 82h52l8 13H16Z" fill="#3b4bb8" />
      <rect x="12" y="5" width="76" height="80" rx="10" fill="#5f73f2" />
      <rect x="20" y="13" width="60" height="60" rx="5" fill="#fff" />
      <path d="M27 20h16v16H27Zm30 0h16v16H57ZM27 50h16v16H27Z" fill="none" stroke={INK} strokeWidth="5" />
      <path d="M49 21h4v9h-4Zm0 14h4v8h-4ZM26 41h10v4H26Zm16 0h12v5H42Zm18 0h13v4H60ZM50 51h6v6h-6Zm10 0h5v11h-5Zm9 0h5v5h-5Zm-19 11h7v6h-7Zm18 0h6v6h-6Z" fill={INK} />
    </>
  ),
  plate: (
    <>
      <circle cx="50" cy="50" r="45" fill="#fff" />
      <circle cx="50" cy="50" r="34" fill="#e8eaf8" />
      <path d="M50 50 27 34a28 28 0 0 1 46 0Z" fill="#ffb02e" />
      <path d="m49 53-23-15a28 28 0 0 0 21 40Z" fill="#ffc861" />
      <path d="m53 55 1 26a28 28 0 0 0 23-39Z" fill="#f59a1b" />
      <circle cx="46" cy="33" r="4" fill="#d6402f" />
      <circle cx="35" cy="58" r="4.5" fill="#d6402f" />
      <circle cx="65" cy="63" r="4.5" fill="#d6402f" />
      <circle cx="58" cy="38" r="3" fill="#2f8f5b" />
      <circle cx="40" cy="68" r="3" fill="#2f8f5b" />
    </>
  ),
  lock: (
    <>
      <path d="M30 48V32a20 20 0 0 1 40 0v16" fill="none" stroke="#8d95b8" strokeWidth="10" />
      <rect x="14" y="43" width="72" height="52" rx="13" fill="#ff5f7e" />
      <path d="M14 56a13 13 0 0 1 13-13h46a13 13 0 0 1 13 13v4H14Z" fill="#ff8ba1" />
      <circle cx="50" cy="66" r="8" fill={INK} />
      <path d="M47 68h6l3 15H44Z" fill={INK} />
    </>
  ),
  scissors: (
    <>
      <path d="M45 53 72 6c7 6 7 13 3 20L55 58Z" fill="#b9c2dd" />
      <path d="M55 53 28 6c-7 6-7 13-3 20l20 32Z" fill="#dfe5f5" />
      <circle cx="28" cy="75" r="15" fill="none" stroke="#e2483d" strokeWidth="9" />
      <circle cx="72" cy="75" r="15" fill="none" stroke="#e2483d" strokeWidth="9" />
      <path d="m38 65 12-14 12 14-12-5Z" fill="#e2483d" />
      <circle cx="50" cy="51" r="4" fill={INK} />
    </>
  ),
  cup: (
    <>
      <path d="M70 34h10a14 14 0 0 1 0 34H68" fill="none" stroke="#6bb9d6" strokeWidth="8" />
      <path d="M12 16h64l-5 70a8 8 0 0 1-8 7H25a8 8 0 0 1-8-7Z" fill="#c9eefb" />
      <path d="m15 44 58 0-3 42a8 8 0 0 1-7 7H25a8 8 0 0 1-8-7Z" fill="#fff" />
      <path d="M15 44q8-7 15 0t15 0 14 0 14 0l-1 8H15Z" fill="#fff" />
      <path d="M24 30h12M24 58h12M24 72h18M24 44h18" stroke="#d6402f" strokeWidth="3.6" strokeLinecap="round" />
    </>
  ),
  cake: (
    <>
      <path d="M50 21V38" stroke="#5f73f2" strokeWidth="6" strokeLinecap="round" />
      <path d="M50 4c7 8 6 15 0 15S43 12 50 4Z" fill="#ff8a1f" />
      <path d="M12 52a14 14 0 0 1 14-14h48a14 14 0 0 1 14 14v34H12Z" fill="#ffd9e4" />
      <path d="M12 52a14 14 0 0 1 14-14h48a14 14 0 0 1 14 14v6c0 9-12 9-12 1 0 10-14 10-14 0 0 12-14 12-14 0 0 10-13 10-13 0 0 8-13 8-13-1Z" fill="#f0588a" />
      <path d="M12 76h76v10H12Z" fill="#f9a8c1" />
      <rect x="4" y="85" width="92" height="9" rx="4.5" fill="#fff" />
    </>
  ),
  coin: (
    <>
      <circle cx="50" cy="50" r="45" fill="#d98e12" />
      <circle cx="48" cy="47" r="43" fill="#ffd04a" />
      <circle cx="48" cy="47" r="33" fill="none" stroke="#e8a520" strokeWidth="3.5" />
      <path d="M35 31h26M35 41h26M37 31c20 0 20 20 0 20l18 17" stroke="#8a5200" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
};

/** The alarm clock shows the visitor's own time. */
function Clock({ minutes }: { minutes: number }) {
  return (
    <>
      <path d="m26 84-8 11M74 84l8 11" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <circle cx="24" cy="17" r="13" fill="#17a2a2" />
      <circle cx="76" cy="17" r="13" fill="#17a2a2" />
      <circle cx="50" cy="53" r="39" fill="#17a2a2" />
      <circle cx="50" cy="53" r="30" fill="#fff" />
      <path d="M50 27v5M50 74v5M24 53h5M71 53h5" stroke="#a9b2cc" strokeWidth="3" strokeLinecap="round" />
      <path d="M50 53V38" stroke={INK} strokeWidth="6" strokeLinecap="round" transform={`rotate(${(minutes / 2) % 360} 50 53)`} />
      <path d="M50 53V31" stroke="#ff5f57" strokeWidth="4" strokeLinecap="round" transform={`rotate(${(minutes % 60) * 6} 50 53)`} />
      <circle cx="50" cy="53" r="4" fill={INK} />
    </>
  );
}

export function ObjectArt({ id, minutes = 610 }: { id: ObjectId; minutes?: number }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      {id === "clock" ? <Clock minutes={minutes} /> : ART[id]}
    </svg>
  );
}
