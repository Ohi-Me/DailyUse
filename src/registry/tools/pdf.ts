import type { ToolInput } from "../schema";

export const pdfTools: ToolInput[] = [
  {
    id: "pdf.merge",
    slug: "merge-pdf",
    name: "Merge PDF",
    summary: "Combine several PDF files into one, in the order you choose.",
    description:
      "Join two or more PDF files into a single document. Drag to reorder files before merging. Files are read and combined inside your browser and never uploaded.",
    category: "pdf",
    group: "Organise",
    tags: ["pdf", "merge", "combine", "join", "documents"],
    aliases: ["pdf", "combine pdf", "join pdf", "merge pdf files", "pdf joiner", "pdf combiner", "append pdf"],
    verbs: ["merge", "combine", "join", "append"],
    input: { kind: "files", accept: ["pdf"], multiple: true, maxSizeMB: 500 },
    output: { kind: "file", formats: ["pdf"] },
    processing: "local",
    template: "file-transform",
    howTo: [
      "Add two or more PDF files (drop them or click to choose).",
      "Move the files into the order you want, or remove any you don't need.",
      "Select Merge PDF and download the combined file.",
    ],
    faqs: [
      {
        q: "Are my PDFs uploaded to a server?",
        a: "No. The files are read and merged by code running in your browser. You can turn off your internet connection after the page loads and the tool still works.",
      },
      {
        q: "Can I merge password-protected PDFs?",
        a: "Not yet. Encrypted PDFs need their password removed first; the tool tells you which file is protected.",
      },
      {
        q: "Will bookmarks and form fields be kept?",
        a: "Page content, links and annotations are kept. Bookmarks (outlines) and interactive form fields from the source files are not carried over in this version.",
      },
    ],
    notFor: ["Putting images into a PDF (use an images-to-PDF tool)", "Editing text inside a PDF"],
    related: ["image.compress"],
    icon: "Combine",
    seo: {
      title: "Merge PDF – Combine PDF Files Free, No Upload | DailyUse",
      description:
        "Combine multiple PDF files into one in seconds. Free, no sign-up, no watermark. Files stay on your device; merging happens in your browser.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 95,
  },
];
