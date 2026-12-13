import { defineTool } from "../define";
import type { ToolInput } from "../schema";

const ANY = ["jpg", "jpeg", "png", "webp", "avif", "gif", "bmp"];

const image = (
  key: string, slug: string, name: string, group: "Convert" | "Edit" | "Optimise", icon: string, popularity: number,
  accept: string[], out: string[], summary: string, tags: string[], aliases: string[], faq: [string, string], related: string[], seoTitle?: string,
): ToolInput =>
  defineTool({
    id: `image.${key}`, slug, name, category: "image", group, template: "file-transform", icon, popularity, summary, tags, aliases,
    verbs: ["convert"], input: { kind: "files", accept, multiple: true, maxSizeMB: 50 }, output: { kind: "files", formats: out },
    presets: [], faq: [faq], related, seoTitle,
  });

export const imageBatchTools: ToolInput[] = [
  image("png-to-jpg", "png-to-jpg", "PNG to JPG Converter", "Convert", "FileImage", 72, ["png"], ["jpg"],
    "Convert PNG images to smaller JPG files, in bulk, without uploading them.",
    ["png", "jpg", "jpeg", "convert"], ["png to jpeg", "convert png to jpg", "png converter"],
    ["What happens to transparent areas?", "JPG doesn't support transparency, so transparent parts become white."], ["image.jpg-to-png", "image.compress"], "Bulk, Private, No Upload"),
  image("jpg-to-png", "jpg-to-png", "JPG to PNG Converter", "Convert", "FileImage", 64, ["jpg", "jpeg"], ["png"],
    "Convert JPG photos to lossless PNG images, in bulk.",
    ["jpg", "png", "convert", "lossless"], ["jpeg to png", "convert jpg to png", "jpg converter"],
    ["Will PNG improve quality?", "No. PNG keeps the photo exactly as it is now, but can't restore detail JPG already lost. Files get bigger."], ["image.png-to-jpg"], "Bulk, Private, No Upload"),
  image("webp-to-png", "webp-to-png", "WebP to PNG Converter", "Convert", "FileImage", 58, ["webp"], ["png"],
    "Convert WebP images to PNG so they open everywhere, keeping transparency.",
    ["webp", "png", "convert"], ["convert webp", "webp converter", "open webp"],
    ["Is transparency kept?", "Yes. PNG supports transparency, so see-through areas stay see-through."], ["image.webp-to-jpg", "image.convert-to-webp"]),
  image("webp-to-jpg", "webp-to-jpg", "WebP to JPG Converter", "Convert", "FileImage", 60, ["webp"], ["jpg"],
    "Convert WebP images to JPG for apps and sites that don't accept WebP.",
    ["webp", "jpg", "jpeg", "convert"], ["webp to jpeg", "convert webp to jpg"],
    ["Why can't some apps open WebP?", "WebP is newer; older software and some upload forms only accept JPG or PNG."], ["image.webp-to-png"]),
  image("convert-to-webp", "convert-to-webp", "Convert Images to WebP", "Convert", "ImageDown", 54, ["jpg", "jpeg", "png", "gif", "bmp", "avif"], ["webp"],
    "Convert JPG and PNG images to WebP, usually 25–35% smaller at the same quality.",
    ["webp", "convert", "web", "optimise"], ["jpg to webp", "png to webp", "webp converter"],
    ["Is WebP supported everywhere?", "All current browsers display WebP. Some older desktop apps may not open it."], ["image.compress", "image.webp-to-png"]),
  image("rotate-flip", "rotate-image", "Rotate & Flip Image", "Edit", "RotateCw", 50, ANY, ["jpg", "png", "webp"],
    "Rotate images by 90° steps or mirror them horizontally or vertically.",
    ["rotate", "flip", "mirror", "turn"], ["rotate photo", "flip image", "mirror image", "turn picture"],
    ["Does it lower quality?", "PNG stays lossless. JPG and WebP are saved again at the quality you choose (90% by default)."], ["image.resize"]),
  image("remove-exif", "remove-exif-data", "Remove EXIF Data", "Edit", "ImageOff", 46, ["jpg", "jpeg", "png", "webp"], ["jpg", "png", "webp"],
    "Strip GPS location, camera details and other metadata from photos before sharing.",
    ["exif", "metadata", "gps", "privacy", "location"], ["remove gps from photo", "strip metadata", "exif remover", "remove location from photo"],
    ["What does EXIF reveal?", "Photos from phones often store the exact GPS location, date and device. Removing it protects your privacy."], ["image.compress"], "Strip GPS & Metadata from Photos"),
  image("black-and-white", "black-and-white-image", "Black & White Photo", "Edit", "Contrast", 40, ANY, ["jpg", "png", "webp"],
    "Turn photos black and white or sepia, in bulk.",
    ["grayscale", "black and white", "sepia", "filter"], ["grayscale image", "b&w photo", "sepia filter"],
    ["Can I undo it?", "Your original file is never changed; the tool makes a new copy."], ["image.rotate-flip"]),
];
