"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { decodeBase64, encodeBase64 } from "@/engines/dev/base64";
import { CopyButton, ErrorNote, Segmented, SwitchRow } from "../parts/controls";
import { describeError } from "../parts/errors";

export default function Base64Tool() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [input, setInput] = useState("");
  const [urlSafe, setUrlSafe] = useState(false);

  let output = "";
  let error: { message: string; hint?: string } | undefined;
  try {
    output = mode === "encode" ? encodeBase64(input, { urlSafe }) : decodeBase64(input);
  } catch (e) {
    error = describeError(e);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <Segmented
          label="Direction"
          value={mode}
          onChange={setMode}
          options={[
            { value: "encode", label: "Encode" },
            { value: "decode", label: "Decode" },
          ]}
        />
        {mode === "encode" && <SwitchRow label="URL-safe" checked={urlSafe} onChange={setUrlSafe} />}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Textarea aria-label={mode === "encode" ? "Text to encode" : "Base64 to decode"} placeholder={mode === "encode" ? "Text to encode" : "Base64 to decode"} spellCheck={false} className="max-h-[32rem] min-h-48 font-mono text-xs" value={input} onChange={(e) => setInput(e.target.value)} />
        <Textarea aria-label="Result" placeholder="Result" spellCheck={false} className="max-h-[32rem] min-h-48 font-mono text-xs" value={output} readOnly />
      </div>
      <ErrorNote {...error} />
      <CopyButton text={output} label="Copy result" />
    </div>
  );
}
