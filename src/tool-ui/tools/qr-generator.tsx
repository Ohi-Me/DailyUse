"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_QR, qrContrastWarning, qrPngDataUrl, qrSvg, type QrEcc, type QrOptions } from "@/engines/qr/qr";
import { downloadBlob } from "@/lib/files";
import { ErrorNote, Field, NativeSelect } from "../parts/controls";
import { describeError } from "../parts/errors";

export default function QrGenerator() {
  const [text, setText] = useState("");
  const [options, setOptions] = useState<QrOptions>(DEFAULT_QR);
  const [made, setMade] = useState<{ svg?: string; png?: string; error?: { message: string; hint?: string } }>({});
  const set = <K extends keyof QrOptions>(key: K, value: QrOptions[K]) => setOptions((o) => ({ ...o, [key]: value }));

  useEffect(() => {
    let stale = false;
    const build = text
      ? Promise.all([qrSvg(text, options), qrPngDataUrl(text, options)]).then(([svg, png]) => ({ svg, png }))
      : Promise.resolve({});
    build.then(
      (r) => !stale && setMade(r),
      (e) => !stale && setMade({ error: describeError(e) }),
    );
    return () => {
      stale = true;
    };
  }, [text, options]);

  const warning = qrContrastWarning(options.dark, options.light);

  async function downloadPng() {
    // The data URL is turned into a Blob without fetch(), which the CSP would block for data: URLs.
    const [, data] = made.png!.split(",");
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    downloadBlob(new Blob([bytes], { type: "image/png" }), "qr-code.png");
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_16rem]">
      <div className="space-y-4">
        <Field label="Link or text">
          {(id) => <Textarea id={id} placeholder="https://example.com" className="min-h-28" value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Error correction">
            {(id) => (
              <NativeSelect id={id} value={options.ecc} onChange={(e) => set("ecc", e.target.value as QrEcc)}>
                <option value="L">Low (7%)</option>
                <option value="M">Medium (15%)</option>
                <option value="Q">Quartile (25%)</option>
                <option value="H">High (30%)</option>
              </NativeSelect>
            )}
          </Field>
          <Field label="PNG size">
            {(id) => (
              <NativeSelect id={id} value={options.size} onChange={(e) => set("size", Number(e.target.value))}>
                {[256, 512, 1024, 2048].map((s) => (
                  <option key={s} value={s}>
                    {s} px
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Code colour">
            {(id) => <input id={id} type="color" className="h-8 w-14 rounded-lg border bg-background" value={options.dark} onChange={(e) => set("dark", e.target.value)} />}
          </Field>
          <Field label="Background">
            {(id) => <input id={id} type="color" className="h-8 w-14 rounded-lg border bg-background" value={options.light} onChange={(e) => set("light", e.target.value)} />}
          </Field>
        </div>
        {warning && <p className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">{warning}</p>}
        <ErrorNote {...made.error} />
      </div>
      <div className="space-y-3">
        <div className="flex aspect-square items-center justify-center rounded-xl border p-2">
          {made.png ? (
            // eslint-disable-next-line @next/next/no-img-element -- generated data URL
            <img src={made.png} alt="Your QR code" className="size-full rounded-md" />
          ) : (
            <p className="text-center text-sm text-muted-foreground">Your QR code appears here</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button className="flex-1" disabled={!made.png} onClick={downloadPng}>
            <Download aria-hidden="true" />
            PNG
          </Button>
          <Button className="flex-1" variant="outline" disabled={!made.svg} onClick={() => downloadBlob(new Blob([made.svg!], { type: "image/svg+xml" }), "qr-code.svg")}>
            <Download aria-hidden="true" />
            SVG
          </Button>
        </div>
      </div>
    </div>
  );
}
