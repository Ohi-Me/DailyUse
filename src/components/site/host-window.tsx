import { cn } from "cn";
import { castOf, type CharacterId } from "@/lib/cast";
import type { Look } from "@/lib/look";
import type { CategoryId } from "@/registry";
import { Portrait } from "./art";
import { Gaze } from "./gaze";

// Drawn on the server: import these only in pages, never in client components.

/** Who looks after each kind of tool. */
export const HOSTS: Record<CategoryId, { who: CharacterId; look?: Look }> = {
  pdf: { who: "tiger" },
  image: { who: "woman-artist" },
  document: { who: "woman-bob" },
  data: { who: "man-curls" },
  text: { who: "grandfather" },
  developer: { who: "woman-hijab", look: { glasses: true, wear: 4 } },
  security: { who: "ninja" },
  calculators: { who: "girl-plaits", look: { glasses: true } },
  finance: { who: "grandmother", look: { wear: 6 } },
  health: { who: "woman-doctor" },
  "date-time": { who: "rabbit" },
  converters: { who: "man-chef" },
  "qr-barcode": { who: "man-moustache" },
  "color-design": { who: "peacock" },
  audio: { who: "panda" },
  video: { who: "man-headphones" },
  productivity: { who: "hero" },
  education: { who: "owl" },
  business: { who: "man-turban" },
  "web-seo": { who: "woman-engineer" },
  language: { who: "woman-sari" },
  fun: { who: "boy-dino" },
  files: { who: "elephant" },
  ai: { who: "robot" },
};

/** Someone at a window beside a page title. */
export function HostWindow({ who, look, hue, className }: { who: CharacterId; look?: Look; hue: number; className?: string }) {
  return (
    <Gaze className={cn("host", className)} style={{ "--tile-h": hue } as React.CSSProperties}>
      <span className="window gaze">
        <span className="window-in">
          <Portrait id={who} stock={castOf(who).stock} look={look} />
        </span>
      </span>
    </Gaze>
  );
}

/** The host of a tool behind the counter: a small window on top of its card. */
export function HostCounter({ category }: { category: CategoryId }) {
  const { who, look } = HOSTS[category];
  return (
    <Gaze className="counter">
      <span className="gaze">
        <Portrait id={who} stock={castOf(who).stock} look={look} />
      </span>
    </Gaze>
  );
}
