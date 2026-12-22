"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { resizeImage, sameFormatType, type OutputType } from "@/engines/image/canvas";
import { ToolError } from "@/engines/types";
import { Field, NativeSelect, Segmented, SwitchRow } from "../parts/controls";
import { ImageBatch } from "../parts/image-batch";
import type { ToolProps } from "../params";

const positive = (v: string) => (Number(v) > 0 ? Number(v) : undefined);

export default function ResizeImage({ params }: ToolProps) {
  const [mode, setMode] = useState<"pixels" | "percent">(positive(params.percent ?? "") ? "percent" : "pixels");
  const [width, setWidth] = useState(String(positive(params.width ?? "") ?? ""));
  const [height, setHeight] = useState("");
  const [percent, setPercent] = useState(String(positive(params.percent ?? "") ?? 50));
  const [keepAspect, setKeepAspect] = useState(true);
  const [format, setFormat] = useState<"same" | OutputType>("same");

  return (
    <ImageBatch
      action="Resize"
      suffix="resized"
      optionsKey={`${mode}|${width}|${height}|${percent}|${keepAspect}|${format}`}
      process={async (file) => {
        const w = positive(width);
        const h = positive(height);
        const p = positive(percent);
        if (mode === "pixels" && !w && !h) throw new ToolError("Enter a width or a height");
        if (mode === "percent" && !p) throw new ToolError("Enter a percentage greater than zero");
        return resizeImage(file, {
          spec: mode === "percent" ? { mode, percent: p! } : { mode, width: w, height: h, keepAspect },
          type: format === "same" ? sameFormatType(file) : format,
          quality: 0.92,
        });
      }}
    >
      <div className="flex flex-wrap items-end gap-4">
        <Segmented
          label="Resize by"
          value={mode}
          onChange={setMode}
          options={[
            { value: "pixels", label: "Pixels" },
            { value: "percent", label: "Percentage" },
          ]}
        />
        {mode === "pixels" ? (
          <>
            <Field label="Width (px)" className="w-28">
              {(id) => <Input id={id} type="number" min={1} inputMode="numeric" placeholder="auto" value={width} onChange={(e) => setWidth(e.target.value)} />}
            </Field>
            <Field label="Height (px)" className="w-28">
              {(id) => <Input id={id} type="number" min={1} inputMode="numeric" placeholder="auto" value={height} onChange={(e) => setHeight(e.target.value)} />}
            </Field>
            <SwitchRow label="Keep aspect ratio" checked={keepAspect} onChange={setKeepAspect} />
          </>
        ) : (
          <Field label="Scale (%)" className="w-28">
            {(id) => <Input id={id} type="number" min={1} inputMode="numeric" value={percent} onChange={(e) => setPercent(e.target.value)} />}
          </Field>
        )}
        <Field label="Output format">
          {(id) => (
            <NativeSelect id={id} value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
              <option value="same">Same as original</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
              <option value="image/webp">WebP</option>
            </NativeSelect>
          )}
        </Field>
      </div>
    </ImageBatch>
  );
}
