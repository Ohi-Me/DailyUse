"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, type ComponentType } from "react";
import type { ToolProps } from "./params";

function Loading() {
  return <p className="py-10 text-center text-sm text-muted-foreground">Loading tool…</p>;
}

/** Tool id → UI. Each UI (and its engine) is its own chunk. */
export const TOOL_UIS: Record<string, ComponentType<ToolProps>> = {
  "pdf.merge": dynamic(() => import("./tools/merge-pdf"), { loading: Loading }),
  "image.compress": dynamic(() => import("./tools/compress-image"), { loading: Loading }),
  "image.resize": dynamic(() => import("./tools/resize-image"), { loading: Loading }),
  "text.word-counter": dynamic(() => import("./tools/word-counter"), { loading: Loading }),
  "text.case-converter": dynamic(() => import("./tools/case-converter"), { loading: Loading }),
  "developer.json-formatter": dynamic(() => import("./tools/json-formatter"), { loading: Loading }),
  "developer.base64": dynamic(() => import("./tools/base64"), { loading: Loading }),
  "calculators.percentage": dynamic(() => import("./tools/percentage"), { loading: Loading }),
  "finance.emi": dynamic(() => import("./tools/emi"), { loading: Loading }),
  "converters.length": dynamic(() => import("./tools/length"), { loading: Loading }),
  "qr-barcode.qr-generator": dynamic(() => import("./tools/qr-generator"), { loading: Loading }),
  "security.password-generator": dynamic(() => import("./tools/password-generator"), { loading: Loading }),
};

function WithParams({ Tool }: { Tool: ComponentType<ToolProps> }) {
  const query = useSearchParams();
  // Keyed on the query so that following a preset link re-applies it.
  return <Tool key={query.toString()} params={Object.fromEntries(query)} />;
}

export function ToolHost({ id }: { id: string }) {
  const Tool = TOOL_UIS[id];
  if (!Tool) return <p role="alert">This tool could not be loaded.</p>;
  return (
    // The fallback is the tool without presets, so the static page already shows the real controls.
    <Suspense fallback={<Tool params={{}} />}>
      <WithParams Tool={Tool} />
    </Suspense>
  );
}
