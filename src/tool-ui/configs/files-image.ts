/**
 * Image tools on the shared file template: canvas does decoding and drawing, pure pixel and encoder functions
 * (src/engines/image/encode.ts, pixels.ts) do the rest. Nothing is uploaded.
 */
import { ToolError } from "@/engines/types";
import { baseName } from "@/lib/files";
import { num, type FieldDef, type Values } from "../parts/fields";
import type { FileOut, FileToolConfig, FileToolResult } from "../templates/file-types";
import { fColor, fNum, fSelect, fSeg, fText, fToggle, showIf } from "./files-pdf";

const enc = () => import("@/engines/image/encode");
const pix = () => import("@/engines/image/pixels");
const base = (f: File) => baseName(f.name);

export const RASTER = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif"];
const ANY = [...RASTER, "svg"];
const MAX_PIXELS = 60_000_000;

/** Decodes any browser-readable image (SVG too) through an <img>, so orientation and SVG sizing are handled. */
export async function load(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("empty");
    if (img.naturalWidth * img.naturalHeight > MAX_PIXELS) throw new ToolError(`“${file.name}” is too large to edit in the browser`, "Resize it below 60 megapixels first.");
    return img;
  } catch (e) {
    if (e instanceof ToolError) throw e;
    throw new ToolError(`“${file.name}” couldn't be opened as an image`, "Try PNG, JPG or WebP. HEIC photos aren't supported yet.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function canvas(w: number, h: number, bg?: string) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext("2d")!;
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
  return { c, ctx };
}
export const toBlob = (c: HTMLCanvasElement, type: string, q = 0.92) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new ToolError("The browser couldn't encode the image"))), type, q));

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
/** "same" keeps JPG/PNG/WebP as they are; anything else becomes PNG. */
const outType = (v: Values, f: File, needsAlpha = false) => {
  const t = v.format && v.format !== "same" ? v.format : ["image/jpeg", "image/png", "image/webp"].includes(f.type) ? f.type : "image/png";
  return needsAlpha && t === "image/jpeg" ? "image/png" : t;
};
const formatField = (def = "same"): FieldDef => fSelect("format", "Save as", [["same", "Same as original"], ["image/png", "PNG"], ["image/jpeg", "JPG"], ["image/webp", "WebP"]], def);
async function save(c: HTMLCanvasElement, f: File, suffix: string, type: string, quality = 0.92): Promise<FileToolResult> {
  const blob = await toBlob(c, type, quality);
  return { files: [{ name: `${base(f)}${suffix ? `-${suffix}` : ""}.${EXT[type]}`, blob }], stats: [{ label: "Size", value: `${c.width} × ${c.height} px` }] };
}

/** Per-file pixel filter: decode, run fn on the RGBA data, save in the chosen format. */
function filterTool(action: string, suffix: string, fields: FieldDef[], fn: (d: Uint8ClampedArray, w: number, h: number, v: Values) => Promise<void> | void, hint?: string): FileToolConfig {
  return {
    accept: RASTER, multiple: true, perFile: true, action, inputLabel: "Choose images", hint,
    fields: [...fields, formatField()],
    run: async ([f], v) => {
      const img = await load(f);
      const { c, ctx } = canvas(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      await fn(data.data, c.width, c.height, v);
      ctx.putImageData(data, 0, 0);
      return save(c, f, suffix, outType(v, f));
    },
  };
}

const RATIOS: [string, string][] = [["1:1", "1:1 square"], ["4:5", "4:5 portrait post"], ["9:16", "9:16 story / reel"], ["16:9", "16:9 widescreen"], ["4:3", "4:3"], ["3:2", "3:2 photo"], ["2:3", "2:3 portrait"], ["35:45", "35 × 45 mm passport"], ["custom", "Custom ratio"]];

export const FILE_CONFIGS_IMAGE: Record<string, FileToolConfig> = {
  "image.convert-to-png": {
    accept: ANY, multiple: true, perFile: true, action: "Convert to PNG", inputLabel: "Choose images",
    run: async ([f]) => {
      const img = await load(f);
      const { c, ctx } = canvas(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, 0, 0);
      return save(c, f, "", "image/png");
    },
  },
  "image.convert-to-jpg": {
    accept: ANY, multiple: true, perFile: true, action: "Convert to JPG", inputLabel: "Choose images",
    fields: [fNum("quality", "Quality", "90", { suffix: "%", min: 10, max: 100 }), fColor("bg", "Background for transparent areas", "#ffffff")],
    run: async ([f], v) => {
      const img = await load(f);
      const { c, ctx } = canvas(img.naturalWidth, img.naturalHeight, v.bg || "#ffffff");
      ctx.drawImage(img, 0, 0);
      return save(c, f, "", "image/jpeg", Math.min(100, Math.max(10, num(v.quality) || 90)) / 100);
    },
  },
  "image.convert-to-bmp": {
    accept: ANY, multiple: true, perFile: true, action: "Convert to BMP", inputLabel: "Choose images",
    fields: [fColor("bg", "Background for transparent areas", "#ffffff")],
    run: async ([f], v) => {
      const { encodeBmp } = await enc();
      const img = await load(f);
      const { c, ctx } = canvas(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, 0, 0);
      const hex = (v.bg || "#ffffff").replace("#", "");
      const bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0) as [number, number, number];
      const bytes = encodeBmp(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, bg);
      return { files: [{ name: `${base(f)}.bmp`, blob: new Blob([bytes as BlobPart], { type: "image/bmp" }) }], stats: [{ label: "Size", value: `${c.width} × ${c.height} px` }] };
    },
  },
  "image.svg-to-png": {
    accept: ["svg"], multiple: true, perFile: true, action: "Convert to PNG", inputLabel: "Choose SVG files",
    fields: [fNum("width", "Width", "1024", { suffix: "px", min: 8, max: 8192, step: 1, hint: "Height follows the SVG's proportions." }), fSeg("bg", "Background", [["none", "Transparent"], ["#ffffff", "White"]])],
    run: async ([f], v) => {
      const img = await load(f);
      const w = Math.min(8192, Math.max(8, Math.floor(num(v.width) || 1024)));
      const h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
      const { c, ctx } = canvas(w, h, v.bg === "#ffffff" ? "#ffffff" : undefined);
      ctx.drawImage(img, 0, 0, w, h);
      return save(c, f, `${w}w`, "image/png");
    },
  },
  "image.favicon-generator": {
    accept: ANY, action: "Create favicons", inputLabel: "Choose a square logo (PNG or SVG works best)",
    fields: [fSeg("fit", "If not square", [["contain", "Fit inside"], ["cover", "Crop to fill"]]), fSeg("bg", "Background", [["none", "Transparent"], ["#ffffff", "White"]])],
    run: async ([f], v) => {
      const { encodeIco } = await enc();
      const img = await load(f);
      const draw = (size: number) => {
        const { c, ctx } = canvas(size, size, v.bg === "#ffffff" ? "#ffffff" : undefined);
        const s = (v.fit === "cover" ? Math.max : Math.min)(size / img.naturalWidth, size / img.naturalHeight);
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, (size - img.naturalWidth * s) / 2, (size - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
        return c;
      };
      const png = async (size: number) => new Uint8Array(await (await toBlob(draw(size), "image/png")).arrayBuffer());
      const ico = encodeIco(await Promise.all([16, 32, 48].map(async (size) => ({ size, png: await png(size) }))));
      const files: FileOut[] = [{ name: "favicon.ico", blob: new Blob([ico as BlobPart], { type: "image/x-icon" }) }];
      for (const [size, name] of [[16, "favicon-16x16.png"], [32, "favicon-32x32.png"], [180, "apple-touch-icon.png"], [192, "android-chrome-192x192.png"], [512, "android-chrome-512x512.png"]] as const) {
        files.push({ name, blob: await toBlob(draw(size), "image/png") });
      }
      const manifest = JSON.stringify({ name: "", short_name: "", icons: [{ src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" }, { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" }], theme_color: "#ffffff", background_color: "#ffffff", display: "standalone" }, null, 2);
      files.push({ name: "site.webmanifest", blob: new Blob([manifest], { type: "application/manifest+json" }) });
      return {
        files,
        text: ['<link rel="icon" href="/favicon.ico" sizes="48x48">', '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">', '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">', '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">', '<link rel="manifest" href="/site.webmanifest">'].join("\n"),
        textName: "favicon-tags.html",
        note: "Put the files in your site's root folder and paste the tags into the <head> of your pages.",
      };
    },
  },
  "image.to-base64": {
    accept: ANY, multiple: true, perFile: true, action: "Encode", inputLabel: "Choose images",
    fields: [fSeg("as", "Output", [["uri", "Data URI"], ["css", "CSS background"], ["html", "HTML <img>"], ["raw", "Base64 only"]])],
    run: async ([f], v) => {
      if (f.size > 10 * 1024 * 1024) throw new ToolError("Images over 10 MB make data URIs too long to use", "Compress the image first.");
      const buf = new Uint8Array(await f.arrayBuffer());
      let bin = "";
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      const type = f.type || (/\.svg$/i.test(f.name) ? "image/svg+xml" : "application/octet-stream");
      const b64 = btoa(bin);
      const uri = `data:${type};base64,${b64}`;
      const text = v.as === "raw" ? b64 : v.as === "css" ? `background-image: url("${uri}");` : v.as === "html" ? `<img src="${uri}" alt="">` : uri;
      return { text, textName: `${base(f)}-base64.txt`, stats: [{ label: "Original", value: `${(f.size / 1024).toFixed(1)} KB` }, { label: "Encoded", value: `${(text.length / 1024).toFixed(1)} KB (+${Math.round((b64.length / f.size - 1) * 100)}%)` }] };
    },
  },
  "image.crop": {
    accept: RASTER, multiple: true, perFile: true, action: "Crop images", inputLabel: "Choose images",
    fields: [
      fSelect("ratio", "Aspect ratio", RATIOS),
      showIf(fText("custom", "Custom ratio (width:height)", "5:7"), (v) => v.ratio === "custom"),
      fSeg("anchor", "Keep", [["centre", "Centre"], ["start", "Top / left"], ["end", "Bottom / right"]]),
      formatField(),
    ],
    hint: "Crops each photo to the largest area with that shape. Use Resize Image afterwards for exact pixel sizes.",
    run: async ([f], v) => {
      const { centreCrop } = await enc();
      const spec = v.ratio === "custom" ? v.custom : v.ratio;
      const m = (spec ?? "").match(/^\s*(\d+(?:\.\d+)?)\s*[:x×/]\s*(\d+(?:\.\d+)?)\s*$/);
      if (!m || !Number(m[1]) || !Number(m[2])) throw new ToolError("Enter the ratio as width:height, for example 5:7");
      const img = await load(f);
      const r = centreCrop(img.naturalWidth, img.naturalHeight, Number(m[1]), Number(m[2]));
      if (v.anchor === "start") { r.x = 0; r.y = 0; }
      if (v.anchor === "end") { r.x = img.naturalWidth - r.w; r.y = img.naturalHeight - r.h; }
      const { c, ctx } = canvas(r.w, r.h);
      ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
      return save(c, f, `${m[1]}x${m[2]}`, outType(v, f));
    },
  },
  "image.add-border": {
    accept: RASTER, multiple: true, perFile: true, action: "Add border", inputLabel: "Choose images",
    fields: [fNum("size", "Border width", "3", { suffix: "% of width", min: 0.1, max: 40 }), fColor("color", "Colour", "#ffffff"), fToggle("shadow", "Soft inner line"), formatField()],
    run: async ([f], v) => {
      const img = await load(f);
      const b = Math.max(1, Math.round((img.naturalWidth * (num(v.size) || 3)) / 100));
      const { c, ctx } = canvas(img.naturalWidth + 2 * b, img.naturalHeight + 2 * b, v.color || "#ffffff");
      ctx.drawImage(img, b, b);
      if (v.shadow === "true") { ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = Math.max(1, b / 20); ctx.strokeRect(b, b, img.naturalWidth, img.naturalHeight); }
      return save(c, f, "border", outType(v, f));
    },
  },
  "image.round-corners": {
    accept: RASTER, multiple: true, perFile: true, action: "Round corners", inputLabel: "Choose images",
    fields: [fNum("radius", "Corner radius", "8", { suffix: "% of short side", min: 1, max: 50 })],
    hint: "Saved as PNG so the corners stay transparent.",
    run: async ([f], v) => {
      const img = await load(f);
      const w = img.naturalWidth, h = img.naturalHeight;
      const { c, ctx } = canvas(w, h);
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, (Math.min(w, h) * Math.min(50, Math.max(1, num(v.radius) || 8))) / 100);
      ctx.clip();
      ctx.drawImage(img, 0, 0);
      return save(c, f, "rounded", "image/png");
    },
  },
  "image.circle-crop": {
    accept: RASTER, multiple: true, perFile: true, action: "Crop to circle", inputLabel: "Choose images",
    fields: [fNum("size", "Output size", "512", { suffix: "px", min: 16, max: 4096, step: 1 }), fToggle("ring", "Add a ring"), showIf(fColor("ringColor", "Ring colour", "#ffffff"), (v) => v.ring === "true")],
    hint: "Ideal for profile pictures. Saved as PNG with a transparent background.",
    run: async ([f], v) => {
      const img = await load(f);
      const size = Math.min(4096, Math.max(16, Math.floor(num(v.size) || 512)));
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      const { c, ctx } = canvas(size, size);
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
      if (v.ring === "true") { ctx.lineWidth = size / 25; ctx.strokeStyle = v.ringColor || "#ffffff"; ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke(); }
      return save(c, f, "circle", "image/png");
    },
  },
  "image.add-text": {
    accept: RASTER, multiple: true, perFile: true, action: "Add text", inputLabel: "Choose images",
    fields: [
      fText("text", "Text", "© Your Name 2026"),
      fSelect("pos", "Position", [["br", "Bottom right"], ["bl", "Bottom left"], ["bc", "Bottom centre"], ["c", "Centre"], ["tc", "Top centre"], ["tl", "Top left"], ["tr", "Top right"], ["tile", "Repeat across the image"]]),
      fNum("size", "Text size", "4", { suffix: "% of width", min: 1, max: 30 }),
      fColor("color", "Colour", "#ffffff"),
      fNum("opacity", "Opacity", "70", { suffix: "%", min: 5, max: 100 }),
      fToggle("shadow", "Outline for readability", "true"),
      formatField(),
    ],
    run: async ([f], v) => {
      const text = (v.text ?? "").trim();
      if (!text) throw new ToolError("Type the text to add");
      const img = await load(f);
      const w = img.naturalWidth, h = img.naturalHeight;
      const { c, ctx } = canvas(w, h);
      ctx.drawImage(img, 0, 0);
      const px = Math.max(8, (w * (num(v.size) || 4)) / 100);
      ctx.font = `600 ${px}px system-ui, sans-serif`;
      ctx.globalAlpha = Math.min(100, Math.max(5, num(v.opacity) || 70)) / 100;
      ctx.fillStyle = v.color || "#ffffff";
      ctx.strokeStyle = "rgba(0,0,0,.55)";
      ctx.lineWidth = px / 8;
      ctx.lineJoin = "round";
      const put = (x: number, y: number) => { if (v.shadow === "true") ctx.strokeText(text, x, y); ctx.fillText(text, x, y); };
      const m = px * 0.8;
      if (v.pos === "tile") {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.translate(w / 2, h / 2);
        ctx.rotate(-Math.PI / 6);
        const tw = ctx.measureText(text).width + px * 3;
        const diag = Math.hypot(w, h);
        for (let y = -diag / 2; y < diag / 2; y += px * 4) for (let x = -diag / 2; x < diag / 2; x += tw) put(x, y);
      } else {
        const p = v.pos || "br";
        ctx.textAlign = p.endsWith("l") ? "left" : p.endsWith("r") ? "right" : "center";
        ctx.textBaseline = p.startsWith("t") ? "top" : p === "c" ? "middle" : "bottom";
        put(p.endsWith("l") ? m : p.endsWith("r") ? w - m : w / 2, p.startsWith("t") ? m : p === "c" ? h / 2 : h - m);
      }
      return save(c, f, "text", outType(v, f));
    },
  },
  "image.meme-generator": {
    accept: RASTER, action: "Make meme", inputLabel: "Choose a picture",
    fields: [fText("top", "Top text", "WHEN THE CODE WORKS"), fText("bottom", "Bottom text", "ON THE FIRST TRY"), fNum("size", "Text size", "9", { suffix: "% of width", min: 3, max: 20 }), fToggle("upper", "CAPITAL LETTERS", "true")],
    run: async ([f], v) => {
      const img = await load(f);
      const w = img.naturalWidth, h = img.naturalHeight;
      const { c, ctx } = canvas(w, h);
      ctx.drawImage(img, 0, 0);
      const px = Math.max(12, (w * (num(v.size) || 9)) / 100);
      ctx.font = `900 ${px}px Impact, "Arial Black", system-ui, sans-serif`;
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = px / 7;
      ctx.lineJoin = "round";
      ctx.textAlign = "center";
      const lines = (s: string) => {
        const words = (v.upper === "true" ? s.toUpperCase() : s).split(/\s+/).filter(Boolean);
        const out: string[] = [];
        for (const word of words) {
          const last = out[out.length - 1];
          if (last && ctx.measureText(`${last} ${word}`).width < w * 0.92) out[out.length - 1] = `${last} ${word}`;
          else out.push(word);
        }
        return out;
      };
      const draw = (ls: string[], top: boolean) => ls.forEach((l, i) => {
        const y = top ? px * 0.15 + px * (i + 1) : h - px * 0.3 - px * (ls.length - 1 - i);
        ctx.strokeText(l, w / 2, y);
        ctx.fillText(l, w / 2, y);
      });
      draw(lines(v.top ?? ""), true);
      draw(lines(v.bottom ?? ""), false);
      return save(c, f, "meme", f.type === "image/png" ? "image/png" : "image/jpeg", 0.9);
    },
  },
  "image.pixelate": filterTool("Pixelate", "pixelated", [fNum("block", "Block size", "2", { suffix: "% of width", min: 0.2, max: 25 })], async (d, w, h, v) => {
    const { pixelate } = await enc();
    pixelate(d, w, h, Math.max(2, Math.round((w * (num(v.block) || 2)) / 100)));
  }, "Turns the whole picture into blocks, for pixel-art looks or hiding detail."),
  "image.blur": filterTool("Blur", "blurred", [fNum("radius", "Blur strength", "1", { suffix: "% of width", min: 0.1, max: 10 })], async (d, w, h, v) => {
    const { boxBlur } = await enc();
    boxBlur(d, w, h, Math.max(1, Math.round((w * (num(v.radius) || 1)) / 100)));
  }),
  "image.sharpen": filterTool("Sharpen", "sharp", [fNum("amount", "Strength", "60", { suffix: "%", min: 10, max: 300 }), fNum("radius", "Detail size", "1", { suffix: "px", min: 1, max: 5, step: 1 })], async (d, w, h, v) => {
    const { sharpen } = await enc();
    sharpen(d, w, h, (num(v.amount) || 60) / 100, Math.max(1, Math.floor(num(v.radius) || 1)));
  }, "Gentle sharpening (unsharp mask) brings out detail in slightly soft photos."),
  "image.invert-colors": filterTool("Invert colours", "inverted", [], async (d) => {
    const { invert } = await pix();
    invert(d);
  }),
  "image.adjust": filterTool("Apply", "adjusted", [fNum("brightness", "Brightness", "10", { min: -100, max: 100 }), fNum("contrast", "Contrast", "10", { min: -100, max: 100 }), fNum("saturation", "Saturation", "15", { min: -100, max: 100 })], async (d, _w, _h, v) => {
    const { brightnessContrast, luma } = await pix();
    brightnessContrast(d, num(v.brightness) || 0, num(v.contrast) || 0);
    const s = 1 + (num(v.saturation) || 0) / 100;
    if (s !== 1) for (let i = 0; i < d.length; i += 4) {
      const y = luma(d[i], d[i + 1], d[i + 2]);
      d[i] = y + (d[i] - y) * s; d[i + 1] = y + (d[i + 1] - y) * s; d[i + 2] = y + (d[i + 2] - y) * s;
    }
  }, "Values from −100 to 100; 0 leaves that setting unchanged."),
  "image.fill-background": {
    accept: RASTER, multiple: true, perFile: true, action: "Fill background", inputLabel: "Choose images with transparency",
    fields: [fColor("bg", "Background colour", "#ffffff"), fSelect("format", "Save as", [["image/jpeg", "JPG"], ["image/png", "PNG"], ["image/webp", "WebP"]])],
    run: async ([f], v) => {
      const img = await load(f);
      const { c, ctx } = canvas(img.naturalWidth, img.naturalHeight, v.bg || "#ffffff");
      ctx.drawImage(img, 0, 0);
      return save(c, f, "filled", v.format || "image/jpeg");
    },
  },
  "image.make-square": {
    accept: RASTER, multiple: true, perFile: true, action: "Make square", inputLabel: "Choose images",
    fields: [fSeg("fill", "Fill the sides with", [["blur", "Blurred photo"], ["color", "A colour"]]), showIf(fColor("bg", "Colour", "#ffffff"), (v) => v.fill === "color"), fNum("pad", "Padding", "0", { suffix: "%", min: 0, max: 30 }), formatField()],
    hint: "Fits the whole picture into a square without cropping, for Instagram and WhatsApp.",
    run: async ([f], v) => {
      const img = await load(f);
      const w = img.naturalWidth, h = img.naturalHeight;
      const side = Math.round(Math.max(w, h) * (1 + 2 * (Math.max(0, num(v.pad) || 0) / 100)));
      const { c, ctx } = canvas(side, side, v.fill === "color" ? v.bg || "#ffffff" : undefined);
      if (v.fill !== "color") {
        const s = Math.max(side / w, side / h);
        const small = canvas(Math.ceil(side / 8), Math.ceil(side / 8));
        small.ctx.drawImage(img, (side / 8 - (w * s) / 8) / 2, (side / 8 - (h * s) / 8) / 2, (w * s) / 8, (h * s) / 8);
        const data = small.ctx.getImageData(0, 0, small.c.width, small.c.height);
        const { boxBlur } = await enc();
        boxBlur(data.data, small.c.width, small.c.height, Math.max(2, small.c.width / 40));
        small.ctx.putImageData(data, 0, 0);
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(small.c, 0, 0, side, side);
        ctx.fillStyle = "rgba(0,0,0,.08)";
        ctx.fillRect(0, 0, side, side);
      }
      ctx.drawImage(img, (side - w) / 2, (side - h) / 2);
      return save(c, f, "square", outType(v, f));
    },
  },
  "image.combine": {
    accept: RASTER, multiple: true, minFiles: 2, reorder: true, action: "Combine images", inputLabel: "Choose two or more images",
    fields: [fSeg("dir", "Direction", [["h", "Side by side"], ["v", "Top to bottom"]]), fNum("gap", "Gap", "0", { suffix: "px", min: 0, max: 400, step: 1 }), fColor("bg", "Gap colour", "#ffffff"), fSelect("format", "Save as", [["image/jpeg", "JPG"], ["image/png", "PNG"], ["image/webp", "WebP"]])],
    hint: "Images are scaled to the same height (side by side) or width (top to bottom).",
    run: async (files, v) => {
      const imgs = await Promise.all(files.map(load));
      const gap = Math.max(0, Math.floor(num(v.gap) || 0));
      const horiz = v.dir !== "v";
      const ref = Math.min(4000, Math.max(...imgs.map((i) => (horiz ? i.naturalHeight : i.naturalWidth))));
      const sizes = imgs.map((i) => (horiz ? { w: (i.naturalWidth * ref) / i.naturalHeight, h: ref } : { w: ref, h: (i.naturalHeight * ref) / i.naturalWidth }));
      const W = horiz ? sizes.reduce((a, s) => a + s.w, 0) + gap * (imgs.length - 1) : ref;
      const H = horiz ? ref : sizes.reduce((a, s) => a + s.h, 0) + gap * (imgs.length - 1);
      if (W * H > MAX_PIXELS) throw new ToolError("The combined image would be too large", "Use fewer or smaller images.");
      const { c, ctx } = canvas(W, H, v.bg || "#ffffff");
      let at = 0;
      imgs.forEach((img, i) => {
        ctx.drawImage(img, horiz ? at : 0, horiz ? 0 : at, sizes[i].w, sizes[i].h);
        at += (horiz ? sizes[i].w : sizes[i].h) + gap;
      });
      const type = v.format || "image/jpeg";
      return { files: [{ name: `combined.${EXT[type]}`, blob: await toBlob(c, type, 0.9) }], stats: [{ label: "Size", value: `${c.width} × ${c.height} px` }] };
    },
  },
  "image.collage": {
    accept: RASTER, multiple: true, minFiles: 2, reorder: true, action: "Make collage", inputLabel: "Choose photos",
    fields: [fNum("cols", "Columns", "3", { min: 1, max: 10, step: 1 }), fNum("cell", "Tile size", "600", { suffix: "px", min: 100, max: 2000, step: 1 }), fSeg("shape", "Tile shape", [["1", "Square"], ["0.75", "Landscape 4:3"], ["1.333", "Portrait 3:4"]]), fNum("gap", "Gap", "12", { suffix: "px", min: 0, max: 100, step: 1 }), fColor("bg", "Background", "#ffffff")],
    hint: "Each photo is cropped to fill its tile, in the order listed.",
    run: async (files, v) => {
      const imgs = await Promise.all(files.map(load));
      const cols = Math.min(10, Math.max(1, Math.floor(num(v.cols) || 3)));
      const rows = Math.ceil(imgs.length / cols);
      const cw = Math.min(2000, Math.max(100, Math.floor(num(v.cell) || 600)));
      const ch = Math.round(cw * (Number(v.shape) || 1));
      const gap = Math.max(0, Math.floor(num(v.gap) || 0));
      const { c, ctx } = canvas(cols * cw + (cols + 1) * gap, rows * ch + (rows + 1) * gap, v.bg || "#ffffff");
      if (c.width * c.height > MAX_PIXELS) throw new ToolError("The collage would be too large", "Use a smaller tile size.");
      ctx.imageSmoothingQuality = "high";
      imgs.forEach((img, i) => {
        const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
        const sw = cw / s, sh = ch / s;
        const x = gap + (i % cols) * (cw + gap), y = gap + Math.floor(i / cols) * (ch + gap);
        ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, cw, ch);
      });
      return { files: [{ name: "collage.jpg", blob: await toBlob(c, "image/jpeg", 0.9) }], stats: [{ label: "Size", value: `${c.width} × ${c.height} px` }, { label: "Layout", value: `${cols} × ${rows}` }] };
    },
  },
  "image.split-grid": {
    accept: RASTER, action: "Split image", inputLabel: "Choose an image",
    fields: [fNum("rows", "Rows", "3", { min: 1, max: 20, step: 1 }), fNum("cols", "Columns", "3", { min: 1, max: 20, step: 1 }), formatField()],
    hint: "3 × 3 makes an Instagram grid post; 1 × 3 a three-part panorama carousel. Tiles are numbered left to right, top to bottom.",
    run: async ([f], v) => {
      const { gridTiles } = await enc();
      const img = await load(f);
      const rows = Math.min(20, Math.max(1, Math.floor(num(v.rows) || 3)));
      const cols = Math.min(20, Math.max(1, Math.floor(num(v.cols) || 3)));
      const type = outType(v, f);
      const files: FileOut[] = [];
      for (const [i, t] of gridTiles(img.naturalWidth, img.naturalHeight, rows, cols).entries()) {
        const { c, ctx } = canvas(t.w, t.h);
        ctx.drawImage(img, t.x, t.y, t.w, t.h, 0, 0, t.w, t.h);
        files.push({ name: `${base(f)}-${String(i + 1).padStart(2, "0")}-r${t.row}c${t.col}.${EXT[type]}`, blob: await toBlob(c, type) });
      }
      return { files, stats: [{ label: "Tiles", value: `${rows} × ${cols} = ${files.length}` }] };
    },
  },
  "image.color-palette": {
    accept: RASTER, action: "Extract colours", inputLabel: "Choose an image",
    fields: [fNum("count", "Number of colours", "6", { min: 2, max: 16, step: 1 })],
    run: async ([f], v) => {
      const { palette, toHex } = await enc();
      const img = await load(f);
      const scale = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight));
      const { c, ctx } = canvas(img.naturalWidth * scale, img.naturalHeight * scale);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const cols = palette(ctx.getImageData(0, 0, c.width, c.height).data, Math.min(16, Math.max(2, Math.floor(num(v.count) || 6))));
      if (!cols.length) throw new ToolError("The image is fully transparent");
      const sw = canvas(cols.length * 160, 200);
      cols.forEach((p, i) => {
        sw.ctx.fillStyle = toHex(p.color);
        sw.ctx.fillRect(i * 160, 0, 160, 150);
        sw.ctx.fillStyle = "#111";
        sw.ctx.font = "600 20px system-ui, sans-serif";
        sw.ctx.fillText(toHex(p.color).toUpperCase(), i * 160 + 14, 182);
      });
      sw.ctx.globalCompositeOperation = "destination-over";
      sw.ctx.fillStyle = "#fff";
      sw.ctx.fillRect(0, 0, sw.c.width, sw.c.height);
      const rgb = (c: number[]) => c.map(Math.round).join(", ");
      return {
        stats: cols.map((p) => ({ label: `${Math.round(p.share * 100)}% of image`, value: toHex(p.color).toUpperCase() })),
        text: [...cols.map((p) => `${toHex(p.color).toUpperCase()}  rgb(${rgb(p.color)})  ${Math.round(p.share * 100)}%`), "", ":root {", ...cols.map((p, i) => `  --color-${i + 1}: ${toHex(p.color)};`), "}"].join("\n"),
        textName: `${base(f)}-palette.txt`,
        files: [{ name: `${base(f)}-palette.png`, blob: await toBlob(sw.c, "image/png") }],
      };
    },
  },
  "image.info": {
    accept: ANY, multiple: true, perFile: true, action: "Inspect", inputLabel: "Choose images",
    run: async ([f]) => {
      const img = await load(f);
      const w = img.naturalWidth, h = img.naturalHeight;
      const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
      const d = g(w, h);
      const probe = canvas(Math.min(w, 512), Math.min(h, 512));
      probe.ctx.drawImage(img, 0, 0, probe.c.width, probe.c.height);
      const data = probe.ctx.getImageData(0, 0, probe.c.width, probe.c.height).data;
      let transparent = false;
      for (let i = 3; i < data.length; i += 4) if (data[i] < 255) { transparent = true; break; }
      const head = new Uint8Array(await f.slice(0, 16).arrayBuffer());
      const sig = head[0] === 0xff && head[1] === 0xd8 ? "JPEG" : head[0] === 0x89 && head[1] === 0x50 ? "PNG" : head[8] === 0x57 && head[9] === 0x45 ? "WebP" : head[0] === 0x47 && head[1] === 0x49 ? "GIF" : head[0] === 0x42 && head[1] === 0x4d ? "BMP" : /svg/i.test(f.type) ? "SVG" : (f.type.split("/")[1] ?? "unknown").toUpperCase();
      const lines = [`${f.name}`, `Format (from file contents): ${sig}`, `Dimensions: ${w} × ${h} px (${((w * h) / 1e6).toFixed(2)} MP)`, `Aspect ratio: ${w / d}:${h / d} (${(w / h).toFixed(3)})`, `File size: ${f.size.toLocaleString()} bytes`, `Transparency: ${transparent ? "yes" : "no"}`, `Print size at 300 DPI: ${((w / 300) * 2.54).toFixed(1)} × ${((h / 300) * 2.54).toFixed(1)} cm`];
      return {
        stats: [{ label: "Dimensions", value: `${w} × ${h} px` }, { label: "Megapixels", value: ((w * h) / 1e6).toFixed(2) }, { label: "Aspect ratio", value: `${w / d}:${h / d}` }, { label: "Format", value: sig }, { label: "Transparency", value: transparent ? "Yes" : "No" }, { label: "File size", value: `${(f.size / 1024).toFixed(1)} KB` }],
        text: lines.join("\n"), textName: `${base(f)}-info.txt`,
      };
    },
  },
};

/** Batch N4 (2026-12-22): creative filters and plain-background removal. Merged by ./files.ts. */
export const FILE_CONFIGS_IMAGE_FX: Record<string, FileToolConfig> = {
  "image.duotone": filterTool("Apply duotone", "duotone", [fSelect("preset", "Preset", [["custom", "Custom colours"], ["#1e1b4b|#f472b6", "Indigo → pink"], ["#0f172a|#38bdf8", "Navy → sky"], ["#14532d|#fde047", "Forest → lemon"], ["#7c2d12|#fed7aa", "Rust → peach"], ["#000000|#ffffff", "Black → white"]], "#1e1b4b|#f472b6"), showIf(fColor("dark", "Shadows colour", "#1e1b4b"), (v) => v.preset === "custom"), showIf(fColor("light", "Highlights colour", "#f472b6"), (v) => v.preset === "custom")], async (d, _w, _h, v) => {
    const { duotone } = await pix();
    const [dark, light] = v.preset && v.preset !== "custom" ? v.preset.split("|") : [v.dark || "#1e1b4b", v.light || "#f472b6"];
    duotone(d, dark, light);
  }, "Two-colour poster look, as in Spotify-style artwork: dark parts take the first colour, bright parts the second."),
  "image.posterize": filterTool("Posterize", "poster", [fNum("levels", "Colour levels per channel", "4", { min: 2, max: 16, step: 1 })], async (d, _w, _h, v) => {
    const { posterize } = await pix();
    posterize(d, num(v.levels) || 4);
  }, "Fewer levels give flatter, bolder pop-art colours."),
  "image.pencil-sketch": filterTool("Make sketch", "sketch", [fNum("detail", "Line softness", "2", { suffix: "% of width", min: 0.3, max: 6 }), fNum("dark", "Darkness", "100", { suffix: "%", min: 30, max: 200 })], async (d, w, h, v) => {
    const [{ grayscale, invert, sketchBlend }, { boxBlur }] = await Promise.all([pix(), enc()]);
    grayscale(d);
    const neg = invert(new Uint8ClampedArray(d));
    boxBlur(neg, w, h, Math.max(1, Math.round((w * (num(v.detail) || 2)) / 100)));
    sketchBlend(d, neg, (num(v.dark) || 100) / 100);
  }, "Turns a photo into a pencil drawing. Clear, well-lit photos give the best lines."),
  "image.emboss": filterTool("Emboss", "emboss", [fNum("strength", "Strength", "100", { suffix: "%", min: 20, max: 400 })], async (d, w, h, v) => {
    const { emboss } = await pix();
    emboss(d, w, h, (num(v.strength) || 100) / 100);
  }, "A grey stamped-metal relief of the picture's edges."),
  "image.vignette": filterTool("Add vignette", "vignette", [fNum("amount", "Strength", "60", { suffix: "%", min: 0, max: 100 }), fNum("size", "Reach", "55", { suffix: "%", min: 5, max: 100 }), fColor("color", "Colour", "#000000")], async (d, w, h, v) => {
    const { vignette } = await pix();
    vignette(d, w, h, num(v.amount) || 0, num(v.size) || 55, v.color || "#000000");
  }, "Darkens (or lightens, with a white colour) the corners to draw the eye to the centre."),
  "image.film-grain": filterTool("Add grain", "grain", [fNum("amount", "Grain", "25", { min: 1, max: 100 }), fToggle("bw", "Also make it black and white")], async (d, _w, _h, v) => {
    const { noise, grayscale } = await pix();
    if (v.bw === "true") grayscale(d);
    noise(d, num(v.amount) || 25, 7);
  }, "Film-style noise for an analogue look; it also hides banding in smooth gradients."),
  "image.halftone": {
    accept: RASTER, multiple: true, perFile: true, action: "Make halftone", inputLabel: "Choose images",
    fields: [fNum("cell", "Dot spacing", "1.2", { suffix: "% of width", min: 0.4, max: 6 }), fSeg("ink", "Dots", [["black", "Black"], ["color", "In colour"], ["custom", "Custom"]]), showIf(fColor("dot", "Dot colour", "#1d4ed8"), (v) => v.ink === "custom"), fColor("paper", "Paper colour", "#ffffff"), formatField("image/png")],
    hint: "Comic-book and newspaper look: the picture is redrawn as dots, bigger where it is darker.",
    run: async ([f], v) => {
      const img = await load(f);
      const w = img.naturalWidth, h = img.naturalHeight;
      const src = canvas(w, h); src.ctx.drawImage(img, 0, 0);
      const d = src.ctx.getImageData(0, 0, w, h).data;
      const { c, ctx } = canvas(w, h, v.paper || "#ffffff");
      const cell = Math.max(3, Math.round((w * (num(v.cell) || 1.2)) / 100));
      for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
        let r = 0, g = 0, b = 0, n = 0;
        for (let yy = y; yy < Math.min(h, y + cell); yy += 2) for (let xx = x; xx < Math.min(w, x + cell); xx += 2) { const i = (yy * w + xx) * 4; const a = d[i + 3] / 255; r += d[i] * a + 255 * (1 - a); g += d[i + 1] * a + 255 * (1 - a); b += d[i + 2] * a + 255 * (1 - a); n++; }
        r /= n; g /= n; b /= n;
        const dark = 1 - (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const rad = (cell / 2) * Math.sqrt(dark) * 1.25;
        if (rad < 0.3) continue;
        ctx.fillStyle = v.ink === "color" ? `rgb(${r | 0},${g | 0},${b | 0})` : v.ink === "custom" ? v.dot || "#1d4ed8" : "#000000";
        ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, rad, 0, Math.PI * 2); ctx.fill();
      }
      return save(c, f, "halftone", outType(v, f));
    },
  },
  "image.remove-background-color": {
    accept: RASTER, multiple: true, perFile: true, action: "Remove background", inputLabel: "Choose images with a plain background",
    fields: [fSeg("mode", "Background colour", [["auto", "Detect from the edges"], ["pick", "Choose"]]), showIf(fColor("key", "Colour to remove", "#00ff00"), (v) => v.mode === "pick"), fNum("tol", "Tolerance", "18", { suffix: "%", min: 1, max: 80 }), fNum("soft", "Edge softness", "8", { suffix: "%", min: 0, max: 40 }), fSelect("format", "Save as", [["image/png", "PNG"], ["image/webp", "WebP"]])],
    hint: "For logos, signatures, product shots on white and green-screen photos. Busy photo backgrounds need an AI cut-out tool instead.",
    run: async ([f], v) => {
      const img = await load(f);
      const { c, ctx } = canvas(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      const { chromaKey, borderColor } = await pix();
      const key = v.mode === "pick" ? v.key || "#00ff00" : borderColor(data.data, c.width, c.height);
      const removed = chromaKey(data.data, key, num(v.tol) || 18, num(v.soft) || 0);
      ctx.putImageData(data, 0, 0);
      const r = await save(c, f, "no-bg", v.format === "image/webp" ? "image/webp" : "image/png");
      return { ...r, stats: [...(r.stats ?? []), { label: "Colour removed", value: key }, { label: "Made transparent", value: `${Math.round((removed / (c.width * c.height)) * 100)}% of pixels` }] };
    },
  },
  "image.ascii-art": {
    accept: RASTER, multiple: false, action: "Make ASCII art", inputLabel: "Choose an image",
    fields: [fNum("cols", "Width in characters", "100", { min: 20, max: 300, step: 1 }), fSelect("ramp", "Characters", [["standard", "Standard  @%#*+=-:."], ["detailed", "Detailed (70 characters)"], ["blocks", "Blocks █▓▒░"], ["simple", "Simple #+-."]]), fToggle("invert", "Invert (for dark backgrounds)")],
    hint: "Copy the result into a code block or a monospaced font; it looks best with high-contrast pictures.",
    run: async ([f], v) => {
      const img = await load(f);
      const scale = Math.min(1, 1200 / img.naturalWidth);
      const { c, ctx } = canvas(img.naturalWidth * scale, img.naturalHeight * scale);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const { asciiArt, ASCII_RAMPS } = await pix();
      const text = asciiArt(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, num(v.cols) || 100, ASCII_RAMPS[v.ramp ?? "standard"] ?? ASCII_RAMPS.standard, v.invert === "true");
      return { text, textName: `${base(f)}-ascii.txt`, stats: [{ label: "Size", value: `${text.split("\n")[0].length} × ${text.split("\n").length} characters` }] };
    },
  },
};
