"use client";

import { Download } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatJson, type JsonIndent } from "@/engines/dev/json";
import { downloadBlob } from "@/lib/files";
import { CopyButton, ErrorNote, Segmented, SwitchRow } from "../parts/controls";

const INDENTS = [
  { value: "2", label: "2 spaces" },
  { value: "4", label: "4 spaces" },
  { value: "tab", label: "Tab" },
  { value: "minify", label: "Minify" },
] as const;

export default function JsonFormatter() {
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState<(typeof INDENTS)[number]["value"]>("2");
  const [sortKeys, setSortKeys] = useState(false);
  const deferred = useDeferredValue(input);
  const result = useMemo(() => {
    if (!deferred.trim()) return undefined;
    const parsed: JsonIndent = indent === "2" ? 2 : indent === "4" ? 4 : indent;
    return formatJson(deferred, { indent: parsed, sortKeys });
  }, [deferred, indent, sortKeys]);
  const output = result?.ok ? result.output : "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <Segmented label="Indentation" value={indent} options={INDENTS} onChange={setIndent} />
        <SwitchRow label="Sort keys" checked={sortKeys} onChange={setSortKeys} />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Textarea aria-label="JSON input" placeholder='{"paste": "your JSON here"}' spellCheck={false} className="max-h-[32rem] min-h-72 font-mono text-xs" value={input} onChange={(e) => setInput(e.target.value)} />
        <Textarea aria-label="Formatted JSON" placeholder="Result" spellCheck={false} className="max-h-[32rem] min-h-72 font-mono text-xs" value={output} readOnly />
      </div>
      {result?.ok === false && <ErrorNote message={result.error.message} hint={`Line ${result.error.line}, column ${result.error.column}`} />}
      {result?.ok && <p role="status" className="text-sm text-success">Valid JSON</p>}
      <div className="flex gap-2">
        <CopyButton text={output} label="Copy result" />
        <Button variant="outline" disabled={!output} onClick={() => downloadBlob(new Blob([output], { type: "application/json" }), "formatted.json")}>
          <Download aria-hidden="true" />
          Download .json
        </Button>
      </div>
    </div>
  );
}
