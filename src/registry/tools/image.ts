import type { ToolInput } from "../schema";

const IMAGE_IN = ["jpg", "jpeg", "png", "webp", "avif", "gif", "bmp"];

export const imageTools: ToolInput[] = [
  {
    id: "image.compress",
    slug: "compress-image",
    name: "Compress Image",
    summary: "Shrink JPG, PNG and WebP photos to a target size like 50 KB.",
    description:
      "Reduce the file size of photos and images, optionally to an exact target such as 20 KB, 50 KB or 1 MB for online forms. Choose JPEG or WebP output. Images are compressed in your browser and never uploaded.",
    category: "image",
    group: "Optimise",
    tags: ["image", "photo", "compress", "reduce size", "kb", "jpg", "png", "webp"],
    aliases: [
      "reduce image size",
      "photo compressor",
      "image size reducer",
      "compress jpg",
      "compress png",
      "resize image in kb",
      "photo to 50kb",
      "reduce photo size",
    ],
    verbs: ["compress", "reduce", "shrink", "optimise", "optimize"],
    input: { kind: "files", accept: IMAGE_IN, multiple: true, maxSizeMB: 50 },
    output: { kind: "files", formats: ["jpg", "webp"] },
    processing: "local",
    template: "file-transform",
    presets: [
      { id: "20kb", label: "Under 20 KB", params: { target: "20kb" } },
      { id: "50kb", label: "Under 50 KB", params: { target: "50kb" } },
      { id: "100kb", label: "Under 100 KB", params: { target: "100kb" } },
      { id: "200kb", label: "Under 200 KB", params: { target: "200kb" } },
      { id: "1mb", label: "Under 1 MB", params: { target: "1mb" } },
    ],
    howTo: [
      "Add one or more images.",
      "Pick a quality level, or set a target size such as 50 KB.",
      "Select Compress and download each image, or download all.",
    ],
    faqs: [
      {
        q: "How does the target size work?",
        a: "The tool searches for the highest quality that fits under your target. If the image cannot fit even at low quality, it also scales the dimensions down and tells you the final size.",
      },
      {
        q: "Does compressing remove photo metadata?",
        a: "Yes. Re-encoding drops EXIF data such as camera details and GPS location, which is usually what you want before sharing.",
      },
      {
        q: "Why is the output a JPEG even though I added a PNG?",
        a: "PNG is lossless, so it cannot be squeezed to small targets. JPEG and WebP give much smaller files. Transparent areas become white in JPEG; choose WebP to keep transparency.",
      },
    ],
    notFor: ["Lossless PNG optimisation (coming later)", "Changing image dimensions only (use Resize Image)"],
    related: ["image.resize", "pdf.merge"],
    icon: "Minimize2",
    seo: {
      title: "Compress Image to 50 KB, 100 KB – Free, No Upload | DailyUse",
      description:
        "Reduce JPG, PNG and WebP image size to an exact target like 20 KB, 50 KB or 1 MB. Free, private, no sign-up. Photos are compressed in your browser.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 98,
  },
  {
    id: "image.resize",
    slug: "resize-image",
    name: "Resize Image",
    summary: "Change image width and height in pixels or by percentage.",
    description:
      "Resize photos to exact pixel dimensions or by percentage, keeping the aspect ratio if you want. Useful for forms, profiles and social media. All resizing happens on your device.",
    category: "image",
    group: "Resize",
    tags: ["image", "photo", "resize", "dimensions", "pixels", "scale"],
    aliases: [
      "image resizer",
      "change image size",
      "photo resizer",
      "resize photo",
      "change image dimensions",
      "scale image",
    ],
    verbs: ["resize", "scale", "enlarge", "shrink"],
    input: { kind: "files", accept: IMAGE_IN, multiple: true, maxSizeMB: 50 },
    output: { kind: "files", formats: ["jpg", "png", "webp"] },
    processing: "local",
    template: "file-transform",
    presets: [
      { id: "1080", label: "1080 px wide", params: { width: "1080" } },
      { id: "half", label: "50%", params: { percent: "50" } },
    ],
    howTo: [
      "Add one or more images.",
      "Enter a new width and/or height, or a percentage.",
      "Select Resize and download the results.",
    ],
    faqs: [
      {
        q: "Will my image get blurry?",
        a: "Making an image smaller keeps it sharp. Making it much larger than the original cannot add detail, so it may look soft.",
      },
      {
        q: "What output format do I get?",
        a: "By default the original format is kept (JPEG, PNG or WebP). Other formats such as GIF or BMP are saved as PNG.",
      },
    ],
    notFor: ["Reducing file size in KB (use Compress Image)"],
    related: ["image.compress"],
    icon: "Scaling",
    seo: {
      title: "Resize Image – Change Photo Size in Pixels Free | DailyUse",
      description:
        "Resize JPG, PNG and WebP images to exact pixels or a percentage, keeping aspect ratio. Free, private, no upload: resizing happens in your browser.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 90,
  },
];
