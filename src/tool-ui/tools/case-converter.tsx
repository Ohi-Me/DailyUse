"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { CASES, convertCase, type CaseId } from "@/engines/text/case";
import { CopyButton, Segmented } from "../parts/controls";

const OPTIONS = CASES.map((c) => ({ value: c.id, label: c.label }));

export default function CaseConverter() {
  const [text, setText] = useState("");
  const [to, setTo] = useState<CaseId>("title");
  const output = convertCase(text, to);

  return (
    <div className="space-y-4">
      <Segmented label="Case" value={to} options={OPTIONS} onChange={setTo} />
      <div className="grid gap-3 md:grid-cols-2">
        <Textarea aria-label="Your text" placeholder="Paste your text" className="min-h-56" value={text} onChange={(e) => setText(e.target.value)} />
        <Textarea aria-label="Converted text" placeholder="Result" className="min-h-56" value={output} readOnly />
      </div>
      <CopyButton text={output} label="Copy result" />
    </div>
  );
}
