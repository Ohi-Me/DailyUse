/** Photo and signature tools for online forms. Sizes come from the reader's own form, since exam and visa rules change. */
import { ToolError } from "@/engines/types";
import { baseName, formatBytes } from "@/lib/files";
import { num, type FieldDef, type Values } from "../parts/fields";
import type { FileToolConfig } from "../templates/file-types";
import { canvas, load, RASTER, toBlob } from "./files-image";
import { fNum, fSeg, fSelect, fText, fToggle, showIf } from "./files-pdf";

const engine = () => import("@/engines/image/form-photo");
const plan = () => import("@/engines/image/plan");

const sizeFields = (w: string, h: string, min: string, max: string): FieldDef[] => [
  fSeg("unit", "Size in", [["px", "Pixels"], ["cm", "Centimetres"]]),
  fNum("width", "Width", w, { min: 0.1 }),
  fNum("height", "Height", h, { min: 0.1 }),
  showIf(fNum("dpi", "Resolution", "200", { suffix: "DPI", min: 72, max: 600 }), (v) => v.unit === "cm"),
  fNum("max", "Largest file size", max, { suffix: "KB", min: 1 }),
  fNum("min", "Smallest file size", min, { suffix: "KB", min: 0, hint: "Use 0 if your form has no minimum." }),
];

function target(v: Values) {
  const dpi = v.unit === "cm" ? num(v.dpi) || 200 : 96;
  const px = (n: number) => Math.round(v.unit === "cm" ? (n / 2.54) * dpi : n);
  const w = px(num(v.width)), h = px(num(v.height));
  if (!(w > 0) || !(h > 0)) throw new ToolError("Enter the width and height your form asks for");
  if (w < 16 || h < 16) throw new ToolError(`${w} × ${h} pixels is too small`, "Check whether your form gives the size in pixels or centimetres.");
  if (w > 6000 || h > 6000) throw new ToolError(`${w} × ${h} pixels is larger than any form needs`, "Check whether your form gives the size in pixels or centimetres.");
  const max = num(v.max) * 1024, min = (num(v.min) || 0) * 1024;
  if (!(max > 0)) throw new ToolError("Enter the largest file size your form accepts");
  if (min > max) throw new ToolError("The smallest file size is larger than the largest");
  return { w, h, dpi, min, max };
}

/** JPEG between the two sizes, with the print resolution written in. */
async function encode(c: HTMLCanvasElement, t: { dpi: number; min: number; max: number }) {
  const [{ searchQuality }, { setJpegDpi, padJpeg }] = await Promise.all([plan(), engine()]);
  // 18 bytes are kept free for a JFIF header the encoder may have left out.
  const { result, fits } = await searchQuality((q) => toBlob(c, "image/jpeg", q), t.max - 18, { max: 0.97, steps: 8 });
  if (!fits) throw new ToolError(`This picture can't go below ${formatBytes(result.size)} at ${c.width} × ${c.height} pixels`, "Ask for a larger file size, or a smaller width and height.");
  const bytes = padJpeg(setJpegDpi(new Uint8Array(await result.arrayBuffer()), t.dpi), t.min);
  return new Blob([bytes], { type: "image/jpeg" });
}

/** Shrinks in halves so small results stay sharp. */
function drawSharp(ctx: CanvasRenderingContext2D, src: CanvasImageSource, s: { x: number; y: number; w: number; h: number }, d: { x: number; y: number; w: number; h: number }) {
  let from = src, r = s;
  while (r.w > d.w * 2 && r.h > d.h * 2) {
    const step = canvas(r.w / 2, r.h / 2, "#ffffff");
    step.ctx.imageSmoothingQuality = "high";
    step.ctx.drawImage(from, r.x, r.y, r.w, r.h, 0, 0, step.c.width, step.c.height);
    from = step.c;
    r = { x: 0, y: 0, w: step.c.width, h: step.c.height };
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(from, r.x, r.y, r.w, r.h, d.x, d.y, d.w, d.h);
}

const cropFields: FieldDef[] = [
  fNum("zoom", "Zoom in", "0", { suffix: "%", min: 0, max: 200 }),
  fNum("up", "Position from the top", "25", { suffix: "%", min: 0, max: 100, hint: "0 keeps the top of the photo, 100 keeps the bottom." }),
  fNum("side", "Position from the left", "50", { suffix: "%", min: 0, max: 100 }),
];
function cropBox(W: number, H: number, w: number, h: number, v: Values) {
  const z = 1 + Math.min(200, Math.max(0, num(v.zoom) || 0)) / 100;
  const k = Math.min(W / w, H / h) / z;
  const pct = (x: string | undefined, d: number) => Math.min(100, Math.max(0, Number.isFinite(num(x)) ? num(x) : d)) / 100;
  return { x: (W - w * k) * pct(v.side, 50), y: (H - h * k) * pct(v.up, 25), w: w * k, h: h * k };
}

const SHEETS: Record<string, [number, number]> = { "4x6": [101.6, 152.4], "5x7": [127, 177.8], a4: [210, 297] };

export const FILE_CONFIGS_FORM_PHOTO: Record<string, FileToolConfig> = {
  "image.form-photo": {
    accept: RASTER, action: "Make form photo", inputLabel: "Choose your photo",
    fields: [...sizeFields("350", "450", "20", "50"), ...cropFields, fToggle("strip", "Add name and date under the photo"), showIf(fText("name", "Name", "", "As written in your form"), (v) => v.strip === "true"), showIf(fText("date", "Date of photo", "", "DD/MM/YYYY"), (v) => v.strip === "true")],
    hint: "Copy the sizes from your form's instructions, because they differ between forms and years. Keep the face centred with a little space above the hair.",
    run: async ([f], v) => {
      const t = target(v);
      const img = await load(f);
      const lines = v.strip === "true" ? [v.name?.trim(), v.date?.trim()].filter((s): s is string => !!s) : [];
      if (v.strip === "true" && !lines.length) throw new ToolError("Type the name or date to print under the photo");
      const strip = lines.length ? Math.round(t.h * 0.085 * lines.length + t.h * 0.02) : 0;
      const { c, ctx } = canvas(t.w, t.h, "#ffffff");
      const s = cropBox(img.naturalWidth, img.naturalHeight, t.w, t.h - strip, v);
      drawSharp(ctx, img, s, { x: 0, y: 0, w: t.w, h: t.h - strip });
      ctx.fillStyle = "#000000";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      lines.forEach((line, i) => {
        let px = Math.round(t.h * 0.065);
        do ctx.font = `600 ${px}px Arial, "Noto Sans", sans-serif`;
        while (ctx.measureText(line).width > t.w * 0.94 && --px > 6);
        ctx.fillText(line, t.w / 2, t.h - strip + t.h * 0.01 + t.h * 0.085 * (i + 0.5));
      });
      const blob = await encode(c, t);
      return {
        files: [{ name: `${baseName(f.name)}-form.jpg`, blob }],
        stats: [{ label: "Size", value: `${t.w} × ${t.h} px` }, { label: "File size", value: `${(blob.size / 1024).toFixed(1)} KB` }],
        note: s.w < t.w ? "The original is smaller than the size you asked for, so the result may look soft. A larger photo will be sharper." : undefined,
      };
    },
  },
  "image.form-signature": {
    accept: RASTER, action: "Clean signature", inputLabel: "Choose a photo of your signature",
    fields: [...sizeFields("350", "150", "10", "20"), fSelect("ink", "Ink", [["black", "Black"], ["blue", "Blue"], ["keep", "Keep as written"]]), fNum("strength", "Pick up faint ink", "50", { suffix: "%", min: 0, max: 100, hint: "Raise it if strokes are missing, lower it if specks appear." })],
    hint: "Sign on plain white paper with a dark pen and photograph only the signature. Shadows and paper colour are removed.",
    run: async ([f], v) => {
      const t = target(v);
      const img = await load(f);
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const work = canvas(img.naturalWidth * k, img.naturalHeight * k, "#ffffff");
      work.ctx.imageSmoothingQuality = "high";
      work.ctx.drawImage(img, 0, 0, work.c.width, work.c.height);
      const data = work.ctx.getImageData(0, 0, work.c.width, work.c.height);
      const { cleanSignature } = await engine();
      const box = cleanSignature(data.data, data.width, data.height, v.ink === "blue" ? [20, 40, 140] : v.ink === "keep" ? null : [0, 0, 0], num(v.strength));
      if (!box) throw new ToolError("No signature found in this picture", "Raise “Pick up faint ink”, or use a darker pen on plain paper.");
      work.ctx.putImageData(data, 0, 0);
      const { c, ctx } = canvas(t.w, t.h, "#ffffff");
      const s = Math.min((t.w * 0.9) / box.w, (t.h * 0.84) / box.h);
      drawSharp(ctx, work.c, box, { x: (t.w - box.w * s) / 2, y: (t.h - box.h * s) / 2, w: box.w * s, h: box.h * s });
      const blob = await encode(c, t);
      return { files: [{ name: `${baseName(f.name)}-signature.jpg`, blob }], stats: [{ label: "Size", value: `${t.w} × ${t.h} px` }, { label: "File size", value: `${(blob.size / 1024).toFixed(1)} KB` }] };
    },
  },
  "image.passport-sheet": {
    accept: RASTER, action: "Make print sheet", inputLabel: "Choose your photo",
    fields: [
      fSelect("photo", "Photo size", [["35x45", "35 × 45 mm"], ["51x51", "2 × 2 inch (51 × 51 mm)"], ["25x35", "25 × 35 mm"], ["custom", "Another size"]]),
      showIf(fNum("pw", "Photo width", "35", { suffix: "mm", min: 10, max: 150 }), (v) => v.photo === "custom"),
      showIf(fNum("ph", "Photo height", "45", { suffix: "mm", min: 10, max: 150 }), (v) => v.photo === "custom"),
      fSelect("sheet", "Paper", [["4x6", "4 × 6 inch photo paper"], ["5x7", "5 × 7 inch photo paper"], ["a4", "A4"]]),
      ...cropFields, fToggle("lines", "Thin cutting lines", "true"),
    ],
    hint: "Print at 100% or “actual size”. “Fit to page” changes the photo size.",
    run: async ([f], v) => {
      const [pw, ph] = v.photo === "custom" ? [num(v.pw), num(v.ph)] : v.photo.split("x").map(Number);
      if (!(pw >= 10) || !(ph >= 10)) throw new ToolError("Enter a photo size of at least 10 × 10 mm");
      const { photoSheet, setJpegDpi } = await engine();
      const s = photoSheet(SHEETS[v.sheet] ?? SHEETS["4x6"], [pw, ph], 2, v.sheet === "a4" ? 5 : 3);
      if (!s.at.length) throw new ToolError("The photo is larger than the paper");
      const mm = 300 / 25.4;
      const img = await load(f);
      const one = canvas(pw * mm, ph * mm, "#ffffff");
      drawSharp(one.ctx, img, cropBox(img.naturalWidth, img.naturalHeight, pw, ph, v), { x: 0, y: 0, w: one.c.width, h: one.c.height });
      const { c, ctx } = canvas(s.W * mm, s.H * mm, "#ffffff");
      ctx.strokeStyle = "#b5b5b5";
      for (const [x, y] of s.at) {
        ctx.drawImage(one.c, Math.round(x * mm), Math.round(y * mm));
        if (v.lines === "true") ctx.strokeRect(Math.round(x * mm) - 0.5, Math.round(y * mm) - 0.5, one.c.width + 1, one.c.height + 1);
      }
      const bytes = setJpegDpi(new Uint8Array(await (await toBlob(c, "image/jpeg", 0.95)).arrayBuffer()), 300);
      return { files: [{ name: `${baseName(f.name)}-print-sheet.jpg`, blob: new Blob([bytes], { type: "image/jpeg" }) }], stats: [{ label: "Photos", value: String(s.at.length) }, { label: "Paper", value: `${Math.round(s.W)} × ${Math.round(s.H)} mm at 300 DPI` }] };
    },
  },
};
