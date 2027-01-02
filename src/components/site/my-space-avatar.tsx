import { cn } from "cn";
import { isCharacter } from "@/lib/cast";
import type { Look } from "@/lib/look";
import { Character } from "./characters";

export interface Face {
  name: string;
  hue: number;
  /** A character id, "photo", or "letter". */
  pic?: string;
  /** Colours the visitor chose for their character. */
  look?: Look;
  photo?: string;
}

/** Profile picture: a character, the visitor's own photo, or the first letter of their name. */
export function Avatar({ name, hue, pic, look, photo, className }: Face & { className?: string }) {
  return (
    <span className={cn("space-avatar", className ?? "size-7 text-sm")} style={{ "--tile-h": hue } as React.CSSProperties} aria-hidden="true">
      {pic === "photo" && photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- a small picture stored in this browser
        <img src={photo} alt="" className="h-full w-full object-cover" />
      ) : isCharacter(pic) ? (
        <Character id={pic} look={look} close />
      ) : (
        ([...name.trim()][0]?.toUpperCase() ?? "?")
      )}
    </span>
  );
}
