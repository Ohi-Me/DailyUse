"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DEFAULT_QR, qrPngDataUrl, qrSvg } from "@/engines/qr/qr";
import { dataUrlBytes, downloadBlob } from "@/lib/files";
import { FieldsForm, useFieldValues, type FieldDef, type Values } from "../parts/fields";
import type { ToolProps } from "../params";

interface QrConfig {
  fields: readonly FieldDef[];
  /** Returns the QR payload, or an error message to show instead. */
  payload: (v: Values) => { text: string } | { error: string } | null;
  file: string;
  note?: string;
}

const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
const digits = (s: string) => s.replace(/[^\d]/g, "");

export const buildWifi = (v: Values) =>
  `WIFI:T:${v.security === "nopass" ? "nopass" : v.security};S:${esc(v.ssid ?? "")};${v.security === "nopass" ? "" : `P:${esc(v.password ?? "")};`}H:${v.hidden === "true"};;`;

export function buildUpi(v: Values): { text: string } | { error: string } {
  const vpa = (v.vpa ?? "").trim();
  if (!/^[\w.-]{2,256}@[a-zA-Z][\w]{1,63}$/.test(vpa)) return { error: "Enter a valid UPI ID, like name@okbank" };
  const q = new URLSearchParams({ pa: vpa });
  if (v.name?.trim()) q.set("pn", v.name.trim());
  const amount = Number(v.amount);
  if (v.amount && (!Number.isFinite(amount) || amount <= 0)) return { error: "The amount must be a positive number" };
  if (amount > 0) q.set("am", amount.toFixed(2));
  q.set("cu", "INR");
  if (v.note?.trim()) q.set("tn", v.note.trim().slice(0, 80));
  return { text: `upi://pay?${q.toString().replace(/\+/g, "%20")}` };
}

export function buildVcard(v: Values): string {
  const line = (k: string, val?: string) => (val?.trim() ? [`${k}:${val.trim().replace(/([,;])/g, "\\$1")}`] : []);
  return [
    "BEGIN:VCARD", "VERSION:3.0",
    `N:${(v.last ?? "").trim()};${(v.first ?? "").trim()};;;`,
    `FN:${[v.first, v.last].map((s) => s?.trim()).filter(Boolean).join(" ")}`,
    ...line("ORG", v.org), ...line("TITLE", v.title), ...line("TEL;TYPE=CELL", v.phone), ...line("EMAIL", v.email), ...line("URL", v.url),
    "END:VCARD",
  ].join("\r\n");
}

export const QR_CONFIGS: Record<string, QrConfig> = {
  "qr-barcode.wifi-qr": {
    fields: [
      { id: "ssid", label: "Network name (SSID)", kind: "text" },
      { id: "password", label: "Password", kind: "text", show: (v) => v.security !== "nopass" },
      { id: "security", label: "Security", kind: "segmented", options: [{ value: "WPA", label: "WPA/WPA2/WPA3" }, { value: "WEP", label: "WEP" }, { value: "nopass", label: "None" }] },
      { id: "hidden", label: "Hidden network", kind: "toggle" },
    ],
    payload: (v) => (v.ssid?.trim() ? { text: buildWifi(v) } : null),
    file: "wifi-qr",
    note: "Guests scan it with their phone camera to join; print it for your home, office or café.",
  },
  "qr-barcode.upi-qr": {
    fields: [
      { id: "vpa", label: "UPI ID", kind: "text", placeholder: "name@okbank" },
      { id: "name", label: "Payee name", kind: "text" },
      { id: "amount", label: "Amount (optional)", kind: "number", prefix: "₹", min: 0 },
      { id: "note", label: "Note (optional)", kind: "text" },
    ],
    payload: (v) => (v.vpa?.trim() ? buildUpi(v) : null),
    file: "upi-qr",
    note: "Works with any UPI app. Scan it yourself with a small amount first to check the name and UPI ID shown are right.",
  },
  "qr-barcode.vcard-qr": {
    fields: [
      { id: "first", label: "First name", kind: "text" }, { id: "last", label: "Last name", kind: "text" },
      { id: "phone", label: "Phone", kind: "text", placeholder: "+91 98765 43210" }, { id: "email", label: "Email", kind: "text" },
      { id: "org", label: "Company", kind: "text" }, { id: "title", label: "Job title", kind: "text" }, { id: "url", label: "Website", kind: "text" },
    ],
    payload: (v) => (v.first?.trim() || v.last?.trim() ? { text: buildVcard(v) } : null),
    file: "contact-qr",
    note: "Scanning it offers to save the contact. Put it on business cards or your email signature.",
  },
  "qr-barcode.whatsapp-qr": {
    fields: [
      { id: "phone", label: "WhatsApp number with country code", kind: "text", placeholder: "91 98765 43210" },
      { id: "message", label: "Pre-filled message (optional)", kind: "textarea", width: "full" },
    ],
    payload: (v) => {
      const n = digits(v.phone ?? "");
      if (!n) return null;
      if (n.length < 8 || n.length > 15) return { error: "Enter the full number with country code, e.g. 91 for India" };
      return { text: `https://wa.me/${n}${v.message?.trim() ? `?text=${encodeURIComponent(v.message.trim())}` : ""}` };
    },
    file: "whatsapp-qr",
    note: "Scanning opens a WhatsApp chat with this number, with your message ready to send.",
  },
  "qr-barcode.email-qr": {
    fields: [
      { id: "to", label: "Email address", kind: "text" }, { id: "subject", label: "Subject", kind: "text" },
      { id: "body", label: "Message", kind: "textarea", width: "full" },
    ],
    payload: (v) => {
      const to = (v.to ?? "").trim();
      if (!to) return null;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { error: "Enter a valid email address" };
      const q = new URLSearchParams();
      if (v.subject?.trim()) q.set("subject", v.subject.trim());
      if (v.body?.trim()) q.set("body", v.body.trim());
      const qs = q.toString().replace(/\+/g, "%20");
      return { text: `mailto:${to}${qs ? `?${qs}` : ""}` };
    },
    file: "email-qr",
  },
};

export default function QrForm({ params, toolId }: ToolProps) {
  const config = QR_CONFIGS[toolId];
  // Secrets are never taken from the URL: query strings end up in history and server logs.
  const safeParams = Object.fromEntries(Object.entries(params).filter(([k]) => k !== "password"));
  const [values, set] = useFieldValues(config?.fields ?? [], safeParams);
  const [made, setMade] = useState<{ svg?: string; png?: string; text?: string; problem?: string }>({});
  const result = config?.payload(values) ?? null;
  const text = result && "text" in result ? result.text : "";

  useEffect(() => {
    let live = true;
    if (!text) return;
    Promise.all([qrSvg(text, DEFAULT_QR), qrPngDataUrl(text, DEFAULT_QR)]).then(
      ([svg, png]) => live && setMade({ svg, png, text }),
      () => live && setMade({ text, problem: "This is too much text for one QR code. Shorten it." }),
    );
    return () => {
      live = false;
    };
  }, [text]);

  if (!config) return <p role="alert">This tool is not configured.</p>;
  const current = made.text === text && text ? made : null;
  const shown = current?.svg ? current : null;

  function downloadPng() {
    downloadBlob(new Blob([dataUrlBytes(shown!.png!)], { type: "image/png" }), `${config.file}.png`);
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_auto]">
      <div className="space-y-4">
        <FieldsForm fields={config.fields} values={values} onChange={set} />
        {current?.problem && (
          <p role="alert" className="text-sm text-destructive">
            {current.problem}
          </p>
        )}
        {result && "error" in result && (
          <p role="alert" className="text-sm text-destructive">
            {result.error}
          </p>
        )}
        {config.note && <p className="text-sm text-muted-foreground">{config.note}</p>}
      </div>
      <div className="space-y-3 md:w-64">
        <div className="grid aspect-square place-items-center rounded-xl border bg-white p-2">
          {shown?.png ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown.png} alt="Your QR code" className="size-full" />
          ) : (
            <span className="px-6 text-center text-sm text-neutral-500">Fill in the details to see your QR code</span>
          )}
        </div>
        <div className="flex gap-2">
          <Button className="flex-1" disabled={!shown?.png} onClick={downloadPng}>
            <Download className="size-4" aria-hidden /> PNG
          </Button>
          <Button className="flex-1" variant="outline" disabled={!shown?.svg} onClick={() => downloadBlob(new Blob([shown!.svg!], { type: "image/svg+xml" }), `${config.file}.svg`)}>
            <Download className="size-4" aria-hidden /> SVG
          </Button>
        </div>
      </div>
    </div>
  );
}
