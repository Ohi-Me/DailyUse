"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { compressImage } from "@/engines/image/canvas";
import { ToolError } from "@/engines/types";
import { parseSize } from "@/lib/search/intent";
import { Field, NativeSelect, Segmented } from "../parts/controls";
import { ImageBatch } from "../parts/image-batch";
import type { ToolProps } from "../params";

export default function CompressImage({ params }: ToolProps) {
  const preset = parseSize((params.target ?? "").toLowerCase());
  const [mode, setMode] = useState<"quality" | "target">(preset ? "target" : "quality");
  const [quality, setQuality] = useState(75);
  const [targetKb, setTargetKb] = useState(preset ? String(Math.round(preset.bytes / 1024)) : "100");
  const [type, setType] = useState<"image/jpeg" | "image/webp">("image/jpeg");
  const target = Number(targetKb);
  const targetBytes = mode === "target" && target > 0 ? Math.round(target * 1024) : undefined;

  return (
    <ImageBatch
      action="Compress"
      suffix="compressed"
      optionsKey={`${mode}|${quality}|${targetKb}|${type}`}
      process={async (file) => {
        if (mode === "target" && !targetBytes) {
          throw new ToolError("Enter a target size greater than zero");
        }
        return compressImage(file, { type, quality: quality / 100, targetBytes });
      }}
    >
      <div className="flex flex-wrap items-end gap-4">
        <Segmented
          label="Compression mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: "quality", label: "By quality" },
            { value: "target", label: "To a target size" },
          ]}
        />
        {mode === "quality" ? (
          <Field label={`Quality: ${quality}%`} className="w-48">
            {(id) => (
              <input id={id} type="range" min={10} max={95} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="accent-primary" />
            )}
          </Field>
        ) : (
          <Field label="Target size (KB)" className="w-36">
            {(id) => <Input id={id} type="number" min={1} inputMode="numeric" value={targetKb} onChange={(e) => setTargetKb(e.target.value)} />}
          </Field>
        )}
        <Field label="Output format">
          {(id) => (
            <NativeSelect id={id} value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              <option value="image/jpeg">JPEG</option>
              <option value="image/webp">WebP (keeps transparency)</option>
            </NativeSelect>
          )}
        </Field>
      </div>
    </ImageBatch>
  );
}
