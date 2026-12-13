import type { ToolInput } from "../schema";

/** QR codes and passwords. */
export const generatorTools: ToolInput[] = [
  {
    id: "qr-barcode.qr-generator",
    slug: "qr-code-generator",
    name: "QR Code Generator",
    summary: "Make a QR code for a link or text and download it as PNG or SVG.",
    description:
      "Create QR codes for websites, text, phone numbers or email addresses. Pick colours, size and error correction, then download a sharp PNG or SVG. No sign-up, no tracking redirects: the code points straight at your content.",
    category: "qr-barcode",
    tags: ["qr", "qr code", "link", "url", "png", "svg"],
    aliases: ["qr maker", "create qr code", "url to qr", "link to qr code", "qr code creator", "free qr code"],
    verbs: ["generate", "create", "make"],
    input: { kind: "text" },
    output: { kind: "file", formats: ["png", "svg"] },
    processing: "local",
    template: "generator",
    howTo: [
      "Type or paste the link or text.",
      "Adjust size, colours and error correction if you like.",
      "Download the QR code as PNG or SVG.",
    ],
    faqs: [
      {
        q: "Do these QR codes expire?",
        a: "No. The QR code contains your content directly, with no redirect service in between, so it works for as long as the link itself works.",
      },
      {
        q: "Which error correction level should I choose?",
        a: "Medium (M) suits most uses. Choose High (H) if the code will be printed small, may get scratched, or you plan to put a logo over it.",
      },
    ],
    notFor: ["Tracking scans (codes are static and private by design)"],
    related: ["security.password-generator"],
    icon: "QrCode",
    seo: {
      title: "QR Code Generator – Free, No Sign-up, Never Expires | DailyUse",
      description:
        "Create static QR codes for links and text and download PNG or SVG. Free forever, no tracking redirects, codes never expire. Made in your browser.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 92,
  },
  {
    id: "security.password-generator",
    slug: "password-generator",
    name: "Password Generator",
    summary: "Create strong random passwords with your choice of length and characters.",
    description:
      "Generate strong, random passwords using your browser's cryptographic random number generator. Choose length and character sets, avoid look-alike characters, and see the estimated strength in bits.",
    category: "security",
    group: "Passwords",
    tags: ["password", "random", "strong password", "secure", "passphrase"],
    aliases: ["random password generator", "strong password generator", "secure password", "password maker", "generate password"],
    verbs: ["generate", "create", "make"],
    input: { kind: "form" },
    output: { kind: "text" },
    processing: "local",
    template: "generator",
    howTo: [
      "Choose the length and which character types to include.",
      "A new password is generated instantly; regenerate as often as you like.",
      "Copy the password into your password manager.",
    ],
    faqs: [
      {
        q: "Are generated passwords stored or sent anywhere?",
        a: "No. Passwords are created with crypto.getRandomValues in your browser and are never stored, logged or sent.",
      },
      {
        q: "How long should my password be?",
        a: "Use at least 16 characters for important accounts. Each extra character multiplies the number of possible passwords.",
      },
    ],
    related: ["developer.base64"],
    icon: "KeyRound",
    seo: {
      title: "Password Generator – Strong Random Passwords | DailyUse",
      description:
        "Generate strong random passwords with a cryptographically secure generator. Choose length and characters. Never stored or sent; runs in your browser.",
    },
    status: "live",
    addedAt: "2026-12-08",
    reviewedAt: "2026-12-08",
    popularity: 84,
  },
];
