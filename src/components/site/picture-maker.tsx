"use client";

import { Camera, Dices, Glasses, Undo2 } from "lucide-react";
import { useRef, useState } from "react";
import { CAST, castOf, GROUPS, isCharacter, MIX, type CharacterId, type GroupId } from "@/lib/cast";
import { HAIRS, SKINS, WEARS, type Look, type Tone } from "@/lib/look";
import { SPACE_HUES } from "@/lib/space";
import { useGaze } from "@/lib/use-gaze";
import { Character } from "./characters";

export interface Picture {
  /** A character id, "photo" or "letter". */
  pic: string;
  look: Look;
  hue: number;
  photo?: string;
}

const TABS: { id: GroupId | "mix"; label: string }[] = [{ id: "mix", label: "Mix" }, ...GROUPS];
const CARDS: Tone[] = ["Orange", "Green", "Teal", "Blue", "Purple", "Pink"].map((name, i) => ({
  name,
  base: `oklch(0.8 0.125 ${SPACE_HUES[i]})`,
  dark: `oklch(0.71 0.135 ${SPACE_HUES[i]})`,
  light: "",
}));
/** On these, the clothes colour paints something else. */
const PAINTS: Partial<Record<CharacterId, string>> = { dragon: "Colour", alien: "Colour", unicorn: "Mane", robot: "Lights" };
const any = (n: number) => Math.floor(Math.random() * n);

/**
 * Choosing a profile picture: people of every age, animals and creatures, each standing in a doorway. Skin, hair,
 * clothes and glasses apply to everyone at once, so the choices stay while trying another face.
 */
export function PictureMaker({
  value, onChange, own, back = "Card",
}: {
  value: Picture;
  onChange: (next: Partial<Picture>) => void;
  /** Also offers the visitor's initial and their own photo. */
  own?: { letter: string; onPhoto: (file: File) => void };
  /** What the colour behind the character is called, or nothing when there is none. */
  back?: string | null;
}) {
  const { pic, look, hue, photo } = value;
  const chosen = isCharacter(pic) ? castOf(pic) : undefined;
  const [tab, setTab] = useState<GroupId | "mix">(() => (chosen && !MIX.includes(chosen.id) ? chosen.group : "mix"));
  const box = useRef<HTMLDivElement>(null);
  useGaze(box);
  const shown = tab === "mix" ? MIX : CAST.filter((c) => c.group === tab).map((c) => c.id);
  const can = (part: keyof Look) => !!chosen?.can.includes(part);
  const paint = (part: Look) => onChange({ look: { ...look, ...part } });

  function surprise() {
    const next = CAST[any(CAST.length)];
    setTab(next.group);
    onChange({ pic: next.id, look: { ...look, wear: any(WEARS.length) }, hue: SPACE_HUES[any(SPACE_HUES.length)] });
  }

  return (
    <div className="maker" style={{ "--tile-h": hue } as React.CSSProperties}>
      <div className="maker-tabs" role="group" aria-label="Kinds of picture">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <div ref={box} role="radiogroup" aria-label="Picture">
        <div key={tab} className="face-grid">
          {shown.map((id, i) => (
            <label key={id} className="face gaze" title={castOf(id).label} style={{ "--i": i } as React.CSSProperties}>
              <input type="radio" name="pic" checked={pic === id} onChange={() => onChange({ pic: id })} className="sr-only" aria-label={castOf(id).label} />
              <Character id={id} look={look} />
            </label>
          ))}
        </div>
      </div>

      <div className="maker-rows">
        {can("skin") && <Swatches label="Skin" tones={SKINS} value={look.skin ?? chosen!.stock.skin} onPick={(skin) => paint({ skin })} />}
        {can("hair") && <Swatches label="Hair" tones={HAIRS} value={look.hair ?? chosen!.stock.hair} onPick={(hair) => paint({ hair })} />}
        {can("wear") && <Swatches label={PAINTS[chosen!.id] ?? "Clothes"} tones={WEARS} value={look.wear ?? chosen!.stock.wear} onPick={(wear) => paint({ wear })} />}
        {back && <Swatches label={back} tones={CARDS} value={SPACE_HUES.indexOf(hue)} onPick={(i) => onChange({ hue: SPACE_HUES[i] })} />}
        <div className="maker-extras">
          {can("glasses") && (
            <label className="maker-pill" data-on={(look.glasses ?? chosen!.stock.glasses) || undefined}>
              <input type="checkbox" checked={look.glasses ?? chosen!.stock.glasses} onChange={(e) => paint({ glasses: e.target.checked })} className="sr-only" />
              <Glasses aria-hidden /> Glasses
            </label>
          )}
          <button type="button" className="maker-pill" onClick={surprise}>
            <Dices aria-hidden /> Surprise me
          </button>
          {Object.keys(look).length > 0 && (
            <button type="button" className="maker-pill" onClick={() => onChange({ look: {} })}>
              <Undo2 aria-hidden /> Original colours
            </button>
          )}
        </div>
      </div>

      {own && (
        <>
          <div className="maker-own">
            <span>Or use</span>
            <label className="maker-pill" data-on={pic === "letter" || undefined}>
              <input type="radio" name="pic" checked={pic === "letter"} onChange={() => onChange({ pic: "letter" })} className="sr-only" />
              <b aria-hidden="true">{own.letter}</b> My initial
            </label>
            {photo && pic !== "photo" && (
              <button type="button" className="maker-pill" onClick={() => onChange({ pic: "photo" })}>
                {/* eslint-disable-next-line @next/next/no-img-element -- the visitor's own picture, held in memory */}
                <img src={photo} alt="" /> My photo
              </button>
            )}
            <label className="maker-pill" data-on={pic === "photo" || undefined}>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label={photo ? "Use another photo" : "Use my own photo"}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) own.onPhoto(file);
                  e.target.value = "";
                }}
              />
              <Camera aria-hidden /> {photo ? "Another photo" : "My photo"}
            </label>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">A photo is shrunk and kept in this browser only.</p>
        </>
      )}
    </div>
  );
}

function Swatches({ label, tones, value, onPick }: { label: string; tones: readonly Tone[]; value: number; onPick: (i: number) => void }) {
  return (
    <div className="maker-row" role="radiogroup" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      {tones.map((t, i) => (
        <label key={t.name} className="swatch" title={t.name} style={{ "--base": t.base, "--dark": t.dark } as React.CSSProperties}>
          <input type="radio" name={label} checked={value === i} onChange={() => onPick(i)} className="sr-only" aria-label={t.name} />
        </label>
      ))}
    </div>
  );
}
