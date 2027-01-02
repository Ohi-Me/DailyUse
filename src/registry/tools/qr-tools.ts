import { defineTool } from "../define";
import type { ToolInput } from "../schema";

const qr = (
  key: string, slug: string, name: string, icon: string, popularity: number, summary: string, tags: string[], aliases: string[],
  faq: [string, string], seoTitle?: string,
): ToolInput =>
  defineTool({
    id: `qr-barcode.${key}`, slug, name, category: "qr-barcode", template: "generator", icon, popularity, summary, tags, aliases,
    verbs: ["generate", "create", "make"], input: { kind: "form" }, output: { kind: "files", formats: ["png", "svg"] },
    howTo: ["Fill in the details.", "The QR code updates as you type.", "Download it as PNG or SVG and print or share it."],
    presets: [], faq: [faq], related: ["qr-barcode.qr-generator"], seoTitle,
  });

export const qrTools: ToolInput[] = [
  qr("wifi-qr", "wifi-qr-code-generator", "Wi-Fi QR Code Generator", "Wifi", 64,
    "Make a QR code that joins your Wi-Fi network when scanned, without typing the password.",
    ["wifi", "qr", "network", "password", "guest"], ["wifi qr", "wifi password qr", "share wifi"],
    ["Is my Wi-Fi password sent anywhere?", "No. The QR code is made in your browser; your password never leaves your device."], "Share Your Network Instantly"),
  qr("upi-qr", "upi-qr-code-generator", "UPI QR Code Generator", "IndianRupee", 70,
    "Create a UPI payment QR for your UPI ID, with an optional fixed amount and note.",
    ["upi", "qr", "payment", "gpay", "phonepe", "paytm", "bhim"], ["upi qr code", "payment qr", "gpay qr", "phonepe qr", "upi qr generator"],
    ["Which apps can scan it?", "Any UPI app: Google Pay, PhonePe, Paytm, BHIM, Amazon Pay and bank apps."], "Payment QR for Any UPI ID"),
  qr("vcard-qr", "vcard-qr-code-generator", "Contact QR Code (vCard)", "IdCard", 46,
    "Turn your contact details into a QR code that phones can save in one tap.",
    ["vcard", "contact", "business card", "qr"], ["business card qr", "contact qr code", "vcard generator"],
    ["Which details can I include?", "Name, phone, email, company, job title and website. Leave any of them empty."]),
  qr("whatsapp-qr", "whatsapp-qr-code-generator", "WhatsApp QR Code Generator", "MessageCircle", 56,
    "A QR code that opens a WhatsApp chat with your number, with a message ready to send.",
    ["whatsapp", "chat", "qr", "business"], ["whatsapp link", "wa.me link", "whatsapp chat qr", "click to chat"],
    ["Do I need WhatsApp Business?", "No. It works with any WhatsApp number; just include the country code."]),
  qr("email-qr", "email-qr-code-generator", "Email QR Code Generator", "Mail", 36,
    "A QR code that opens a new email with the address, subject and message filled in.",
    ["email", "mailto", "qr"], ["mailto qr", "email qr code"],
    ["Does it send the email?", "No. Scanning opens the person's email app with everything filled in; they press Send."]),
];
