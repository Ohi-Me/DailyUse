"use client";

import { useEffect, useRef } from "react";
import type { CharacterId } from "@/lib/cast";
import type { Look } from "@/lib/look";
import { useGaze, useNear } from "@/lib/use-gaze";
import { Character } from "./characters";

/** In hundredths of the name's width: the middle of someone, how wide they are, and how high above the line they stand. */
type Spot = readonly [x: number, wide: number, up: number];
interface Peeker {
  id: CharacterId;
  at: Spot;
  /** Where they stand on a phone, which has room for fewer, but larger. */
  phone?: Spot;
  look?: Look;
  /** The colour of their clothes, for those whose chest shows through an open letter, and how much it narrows there. */
  chest?: string;
  taper?: string;
}

/** Who looks over the big name at the foot of the page, one behind each letter that is wide enough to hide their feet. */
const CROWD: Peeker[] = [
  { id: "girl-puffs", at: [9, 14, 15], phone: [9.4, 17.5, 14.6] },
  { id: "tiger", at: [23.3, 13.6, 10.6] },
  { id: "man-turban", at: [36.8, 14, 15.2], phone: [24.4, 17.5, 10], chest: "#3a3f58" },
  { id: "woman-hijab", at: [50.5, 14, 10.8], phone: [50.5, 17.5, 10.4], look: { wear: 4 }, chest: "#2f8f9d", taper: "42%" },
  { id: "elephant", at: [65.5, 15.4, 14.6], phone: [65.5, 18, 14.2], chest: "#8ba1ba" },
  { id: "grandmother", at: [79.7, 13.2, 9.8], phone: [80, 16, 9.2] },
  { id: "boy-dino", at: [92.4, 14, 10.8], phone: [92, 17, 10.2] },
];

/** The characters behind the wordmark. They watch the pointer and jump when tapped. */
export function Peekers() {
  const box = useRef<HTMLDivElement>(null);
  const near = useNear(box);
  useGaze(box);
  // They stand up each time the name comes into view, and sit down again when it leaves.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new IntersectionObserver(([e]) => el.toggleAttribute("data-up", e.isIntersecting), { threshold: 0.35 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={box} className="crowd" aria-hidden="true">
      {near &&
        CROWD.map(({ id, at, phone, look, chest, taper }, i) => {
          const p = phone ?? at;
          return (
            <span
              key={id}
              className="crowd-one gaze"
              data-wide={!phone || undefined}
              style={{ "--x": at[0], "--w": at[1], "--y": at[2], "--px": p[0], "--pw": p[1], "--py": p[2], "--i": i, "--chest": chest, "--taper": taper } as React.CSSProperties}
              onPointerDown={(e) => {
                const el = e.currentTarget.firstElementChild;
                el?.animate([{ transform: "none" }, { transform: "translateY(-20%) scale(.96,1.05)", offset: 0.45 }, { transform: "none" }], { duration: 540, easing: "cubic-bezier(.3,.7,.4,1)" });
              }}
            >
              <span data-chest={!!chest || undefined}>
                <Character id={id} look={look} />
              </span>
            </span>
          );
        })}
    </div>
  );
}
