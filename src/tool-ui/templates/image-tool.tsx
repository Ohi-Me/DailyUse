"use client";

import { RotateCcw, RotateCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { editImage, sameFormatType, type OutputType } from "@/engines/image/canvas";
import { Field, Segmented, SwitchRow } from "../parts/controls";
import { ImageBatch } from "../parts/image-batch";
import type { ToolProps } from "../params";

type Mode = "convert" | "rotate" | "strip" | "filter";

interface ImageConfig {
  mode: Mode;
  /** Fixed output type; "same" keeps the input format. */
  to: OutputType | "same";
  action: string;
  suffix: string;
}

export const IMAGE_CONFIGS: Record<string, ImageConfig> = {
  "image.png-to-jpg": { mode: "convert", to: "image/jpeg", action: "Convert", suffix: "" },
  "image.jpg-to-png": { mode: "convert", to: "image/png", action: "Convert", suffix: "" },
  "image.webp-to-png": { mode: "convert", to: "image/png", action: "Convert", suffix: "" },
  "image.webp-to-jpg": { mode: "convert", to: "image/jpeg", action: "Convert", suffix: "" },
  "image.convert-to-webp": { mode: "convert", to: "image/webp", action: "Convert", suffix: "" },
  "image.rotate-flip": { mode: "rotate", to: "same", action: "Apply", suffix: "rotated" },
  "image.remove-exif": { mode: "strip", to: "same", action: "Remove metadata", suffix: "clean" },
  "image.black-and-white": { mode: "filter", to: "same", action: "Convert", suffix: "bw" },
};

const ANGLES = [0, 90, 180, 270] as const;

export default function ImageTool({ toolId }: ToolProps) {
  const config = IMAGE_CONFIGS[toolId];
  const [quality, setQuality] = useState(90);
  const [angle, setAngle] = useState<(typeof ANGLES)[number]>(90);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [effect, setEffect] = useState<"grayscale" | "sepia">("grayscale");
  if (!config) return <p role="alert">This tool is not configured.</p>;

  const lossy = config.to === "image/jpeg" || config.to === "image/webp" || config.to === "same";
  const turn = (d: number) => setAngle((a) => ANGLES[(ANGLES.indexOf(a) + d + 4) % 4]);

  return (
    <ImageBatch
      action={config.action}
      suffix={config.suffix}
      optionsKey={`${quality}|${angle}|${flipH}|${flipV}|${effect}`}
      process={(file) => {
        const type = config.to === "same" ? sameFormatType(file) : config.to;
        return editImage(file, {
          type,
          quality: quality / 100,
          ...(config.mode === "rotate" ? { rotate: angle, flipH, flipV } : {}),
          ...(config.mode === "filter" ? { filter: effect === "sepia" ? "sepia(1)" : "grayscale(1)" } : {}),
        });
      }}
    >
      <div className="flex flex-wrap items-end gap-4">
        {config.mode === "rotate" && (
          <>
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Rotate: {angle}°</span>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => turn(-1)}>
                  <RotateCcw className="size-4" aria-hidden /> Left
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => turn(1)}>
                  <RotateCw className="size-4" aria-hidden /> Right
                </Button>
              </div>
            </div>
            <SwitchRow label="Flip horizontally" checked={flipH} onChange={setFlipH} />
            <SwitchRow label="Flip vertically" checked={flipV} onChange={setFlipV} />
          </>
        )}
        {config.mode === "filter" && (
          <Segmented
            label="Effect"
            value={effect}
            onChange={setEffect}
            options={[
              { value: "grayscale", label: "Black & white" },
              { value: "sepia", label: "Sepia" },
            ]}
          />
        )}
        {lossy && (
          <Field label={`Quality: ${quality}%`} className="w-48">
            {(id) => (
              <input id={id} type="range" min={40} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="accent-primary" />
            )}
          </Field>
        )}
      </div>
      {config.mode === "strip" && (
        <p className="text-sm text-muted-foreground">
          The photo is redrawn and saved again, which removes EXIF data such as GPS location, camera model and date. The picture keeps its
          correct orientation.
        </p>
      )}
      {config.to === "image/jpeg" && config.mode === "convert" && (
        <p className="text-sm text-muted-foreground">JPG has no transparency, so transparent areas become white.</p>
      )}
    </ImageBatch>
  );
}
