"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, type ComponentType } from "react";
import type { ToolProps } from "./params";
import { TEMPLATE_TOOL_IDS, type TemplateKind } from "./template-ids";

function Loading() {
  return <p className="py-10 text-center text-sm text-muted-foreground">Loading tool…</p>;
}

/** Shared templates: one chunk each, serving every tool listed for it in template-ids.ts. */
const TEMPLATES: Record<TemplateKind, ComponentType<ToolProps>> = {
  unit: dynamic(() => import("./templates/unit-converter"), { loading: Loading }),
  calc: dynamic(() => import("./templates/calculator"), { loading: Loading }),
  text: dynamic(() => import("./templates/text-tool"), { loading: Loading }),
  image: dynamic(() => import("./templates/image-tool"), { loading: Loading }),
  qr: dynamic(() => import("./templates/qr-form"), { loading: Loading }),
  file: dynamic(() => import("./templates/file-tool"), { loading: Loading }),
};

/** Tool id → UI. Each bespoke UI (and its engine) is its own chunk. */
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
  "productivity.stopwatch": dynamic(() => import("./tools/stopwatch"), { loading: Loading }),
  "productivity.pomodoro": dynamic(() => import("./tools/pomodoro"), { loading: Loading }),
  "productivity.countdown-timers": dynamic(() => import("./tools/countdown-timers"), { loading: Loading }),
  "productivity.notepad": dynamic(() => import("./tools/notepad"), { loading: Loading }),
  "productivity.checklist": dynamic(() => import("./tools/checklist"), { loading: Loading }),
  "productivity.habit-tracker": dynamic(() => import("./tools/habit-tracker"), { loading: Loading }),
  "date-time.world-clock": dynamic(() => import("./tools/world-clock"), { loading: Loading }),
  "education.typing-test": dynamic(() => import("./tools/typing-test"), { loading: Loading }),
  "education.flashcards": dynamic(() => import("./tools/flashcards"), { loading: Loading }),
  "education.maths-drill": dynamic(() => import("./tools/maths-drill"), { loading: Loading }),
  "fun.number-puzzle": dynamic(() => import("./tools/number-puzzle"), { loading: Loading }),
  "fun.decision-wheel": dynamic(() => import("./tools/decision-wheel"), { loading: Loading }),
  "business.invoice-generator": dynamic(() => import("./tools/business-document"), { loading: Loading }),
  "business.quotation-generator": dynamic(() => import("./tools/business-document"), { loading: Loading }),
  "business.receipt-generator": dynamic(() => import("./tools/business-document"), { loading: Loading }),
  "business.purchase-order-generator": dynamic(() => import("./tools/business-document"), { loading: Loading }),
  "business.proforma-invoice-generator": dynamic(() => import("./tools/business-document"), { loading: Loading }),
  "business.credit-note-generator": dynamic(() => import("./tools/business-document"), { loading: Loading }),
  "business.delivery-challan-generator": dynamic(() => import("./tools/business-document"), { loading: Loading }),
  "education.upsc-answer-writing": dynamic(() => import("./tools/answer-writing"), { loading: Loading }),
  "calculators.scientific": dynamic(() => import("./tools/scientific-calculator"), { loading: Loading }),
  "education.timetable-maker": dynamic(() => import("./tools/timetable-maker"), { loading: Loading }),
  "data.bank-statement-to-csv": dynamic(() => import("./tools/bank-statement"), { loading: Loading }),
  "image.avatar-maker": dynamic(() => import("./tools/avatar-maker"), { loading: Loading }),
  "developer.code-to-image": dynamic(() => import("./tools/code-to-image"), { loading: Loading }),
  "developer.keycode-viewer": dynamic(() => import("./tools/keycode-viewer"), { loading: Loading }),
  "business.resume-builder": dynamic(() => import("./tools/resume-builder"), { loading: Loading }),
  "business.cover-letter-builder": dynamic(() => import("./tools/cover-letter"), { loading: Loading }),
  "health.period-tracker": dynamic(() => import("./tools/period-tracker"), { loading: Loading }),
  ...Object.fromEntries(
    (Object.keys(TEMPLATE_TOOL_IDS) as TemplateKind[]).flatMap((kind) => TEMPLATE_TOOL_IDS[kind].map((id) => [id, TEMPLATES[kind]])),
  ),
};

/** Reports the page's query. It draws nothing, so waiting for the query never replaces the tool. */
function QueryReader({ onQuery }: { onQuery: (query: string) => void }) {
  const query = useSearchParams().toString();
  useEffect(() => onQuery(query), [query, onQuery]);
  return null;
}

export function ToolHost({ id }: { id: string }) {
  const [query, setQuery] = useState("");
  const params = useMemo(() => Object.fromEntries(new URLSearchParams(query)), [query]);
  const Tool = TOOL_UIS[id];
  if (!Tool) return <p role="alert">This tool could not be loaded.</p>;
  return (
    <>
      <Suspense>
        <QueryReader onQuery={setQuery} />
      </Suspense>
      {/* The static page already holds the real controls. They stay in place, and only a preset link starts them again. */}
      <Tool key={query} toolId={id} params={params} />
    </>
  );
}
