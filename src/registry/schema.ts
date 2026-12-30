import { z } from "zod";

/**
 * Registry schema (plan §9.4). The registry is METADATA ONLY: no engine code, no React,
 * no heavy imports, so listing pages and the search index stay small.
 * Tool UIs and engines are mapped by tool id in `src/tool-ui/loaders.tsx`.
 */

export const CATEGORY_IDS = [
  "pdf",
  "image",
  "document",
  "data",
  "text",
  "developer",
  "security",
  "calculators",
  "finance",
  "health",
  "date-time",
  "converters",
  "qr-barcode",
  "color-design",
  "audio",
  "video",
  "productivity",
  "education",
  "business",
  "web-seo",
  "language",
  "fun",
  "files",
  "ai",
] as const;

export const categoryIdSchema = z.enum(CATEGORY_IDS);
export type CategoryId = z.infer<typeof categoryIdSchema>;

export const TEMPLATES = [
  "text-transform",
  "text-analyze",
  "file-transform",
  "file-inspect",
  "calculator",
  "converter",
  "generator",
  "editor",
  "viewer",
  "timer",
  "custom",
] as const;

const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be lowercase kebab-case");

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD");

export const categoryDefSchema = z
  .object({
    id: categoryIdSchema,
    slug: slugSchema,
    name: z.string().min(2).max(40),
    summary: z.string().min(10).max(120),
    description: z.string().min(40).max(400),
    icon: z.string(),
    /** OKLCH hue for the low-chroma icon tile (plan §8.3). */
    hue: z.number().min(0).max(360),
    groups: z.array(z.string()).default([]),
    order: z.number().int(),
  })
  .strict();

export type CategoryDef = z.infer<typeof categoryDefSchema>;

export const toolDefSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+\.[a-z0-9-]+$/, 'id must look like "pdf.merge"'),
    slug: slugSchema,
    name: z.string().min(3).max(48),
    summary: z.string().min(20).max(120),
    description: z.string().min(60).max(400),
    category: categoryIdSchema,
    secondaryCategories: z.array(categoryIdSchema).default([]),
    group: z.string().optional(),
    tags: z.array(z.string()).min(1),
    aliases: z.array(z.string()).default([]),
    verbs: z.array(z.string()).default([]),
    input: z
      .object({
        kind: z.enum(["files", "text", "form", "none"]),
        accept: z.array(z.string()).optional(),
        multiple: z.boolean().optional(),
        maxSizeMB: z.number().positive().optional(),
      })
      .strict(),
    output: z
      .object({
        kind: z.enum(["file", "files", "text", "value", "view"]),
        formats: z.array(z.string()).optional(),
      })
      .strict(),
    processing: z.enum(["local", "local-download", "remote"]),
    network: z
      .array(z.object({ host: z.string(), sends: z.string(), why: z.string() }).strict())
      .optional(),
    downloadSizeMB: z.number().positive().optional(),
    requires: z
      .array(
        z.enum(["webgpu", "webcodecs", "offscreencanvas", "sharedarraybuffer", "barcodedetector"]),
      )
      .optional(),
    template: z.enum(TEMPLATES),
    /** URL presets (e.g. ?target=50kb). Presets are links, not new pages (plan §10.5). */
    presets: z
      .array(
        z
          .object({
            id: slugSchema,
            label: z.string(),
            params: z.record(z.string(), z.string()),
          })
          .strict(),
      )
      .default([]),
    howTo: z.array(z.string().min(5)).min(3).max(5),
    faqs: z.array(z.object({ q: z.string().min(5), a: z.string().min(10) }).strict()).min(2),
    /** When this tool is NOT the right choice (plan §3.7). */
    notFor: z.array(z.string()).default([]),
    related: z.array(z.string()).default([]),
    icon: z.string(),
    seo: z
      .object({
        title: z.string().min(10).max(70),
        description: z.string().min(50).max(170),
        /** Its own picture for shared links, 1200 by 630, in public/. Other tools use the picture of the site. */
        image: z.string().regex(/^\/[a-z0-9-]+\.png$/).optional(),
      })
      .strict(),
    status: z.enum(["live", "beta", "draft"]),
    addedAt: isoDate,
    reviewedAt: isoDate,
    popularity: z.number().min(0).max(100).default(50),
  })
  .strict();

/** What authors write (defaults optional). */
export type ToolInput = z.input<typeof toolDefSchema>;
/** What the app reads (defaults filled). */
export type ToolDef = z.infer<typeof toolDefSchema>;
