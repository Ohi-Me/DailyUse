"use client";

import { Download } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Character } from "@/components/site/characters";
import { PictureMaker, type Picture } from "@/components/site/picture-maker";
import { Button } from "@/components/ui/button";
import { castOf, type CharacterId } from "@/lib/cast";
import { downloadBlob } from "@/lib/files";
import { portraitPng, type Frame } from "@/lib/photo";
import { useGaze } from "@/lib/use-gaze";
import { Segmented } from "../parts/controls";

const FRAMES: readonly { value: Frame; label: string }[] = [
  { value: "square", label: "Square" },
  { value: "round", label: "Round" },
  { value: "cutout", label: "No background" },
];

/** A cartoon profile picture: choose a character, change its colours, save it as a PNG. */
export default function AvatarMaker() {
  const [picture, setPicture] = useState<Picture>({ pic: "woman-waves", look: {}, hue: 250 });
  const [frame, setFrame] = useState<Frame>("square");
  const box = useRef<HTMLDivElement>(null);
  useGaze(box);
  const id = picture.pic as CharacterId;

  async function save() {
    const art = box.current?.querySelector("svg");
    if (!art) return;
    try {
      downloadBlob(await portraitPng(art, picture.hue, frame), `${id}-avatar.png`);
    } catch {
      toast.error("This browser couldn't turn the drawing into a picture.");
    }
  }

  return (
    <div className="grid gap-x-8 gap-y-5 md:grid-cols-[15rem_minmax(0,1fr)]">
      <div className="grid grid-cols-[9rem_minmax(0,1fr)] items-center gap-4 self-start md:sticky md:top-24 md:grid-cols-1">
        <div ref={box}>
          <div className="avatar-pic gaze" data-frame={frame} role="img" aria-label={castOf(id).label} style={{ "--tile-h": picture.hue } as React.CSSProperties}>
            <Character id={id} look={picture.look} close={frame === "round"} />
          </div>
        </div>
        <div className="grid gap-3">
          <Segmented label="Background" value={frame} options={FRAMES} onChange={setFrame} />
          <Button size="lg" className="h-11 text-base" onClick={save}>
            <Download aria-hidden="true" /> Save picture
          </Button>
        </div>
      </div>
      <div className="md:[&_.face-grid]:grid-cols-6 md:[&_.maker]:max-w-none [&_.maker-tabs]:mt-0">
        <PictureMaker value={picture} onChange={(next) => setPicture((p) => ({ ...p, ...next }))} back={frame === "cutout" ? null : "Backdrop"} />
      </div>
    </div>
  );
}
