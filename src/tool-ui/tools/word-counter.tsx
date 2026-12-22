"use client";

import { useDeferredValue, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { analyzeText } from "@/engines/text/count";
import { CopyButton, Field, Stat } from "../parts/controls";

function duration(minutes: number) {
  const seconds = Math.round(minutes * 60);
  return seconds < 60 ? `${seconds} sec` : `${Math.floor(seconds / 60)} min ${seconds % 60} sec`;
}

function Limit({ used, limit, unit }: { used: number; limit: number; unit: string }) {
  if (!(limit > 0)) return null;
  const left = limit - used;
  return (
    <p className={cn("text-sm tabular", left < 0 ? "text-danger" : "text-muted-foreground")}>
      {left < 0 ? `${-left} ${unit} over the limit` : `${left} ${unit} left`}
    </p>
  );
}

export default function WordCounter() {
  const [text, setText] = useState("");
  const [wordLimit, setWordLimit] = useState("");
  const [charLimit, setCharLimit] = useState("");
  const stats = analyzeText(useDeferredValue(text));

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_18rem]">
      <div className="space-y-2">
        <Textarea aria-label="Your text" placeholder="Type or paste your text" className="min-h-72" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex gap-2">
          <CopyButton text={text} label="Copy text" />
          <Button variant="ghost" onClick={() => setText("")} disabled={!text}>
            Clear
          </Button>
        </div>
      </div>
      <div className="space-y-3">
        <dl className="grid grid-cols-2 gap-2">
          <Stat label="Words" value={stats.words} />
          <Stat label="Characters" value={stats.characters} />
          <Stat label="Without spaces" value={stats.charactersNoSpaces} />
          <Stat label="Sentences" value={stats.sentences} />
          <Stat label="Paragraphs" value={stats.paragraphs} />
          <Stat label="Lines" value={stats.lines} />
        </dl>
        <p className="text-sm text-muted-foreground">
          Reading {duration(stats.readingMinutes)} · speaking {duration(stats.speakingMinutes)}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Word limit">
            {(id) => <Input id={id} type="number" min={1} inputMode="numeric" value={wordLimit} onChange={(e) => setWordLimit(e.target.value)} />}
          </Field>
          <Field label="Character limit">
            {(id) => <Input id={id} type="number" min={1} inputMode="numeric" value={charLimit} onChange={(e) => setCharLimit(e.target.value)} />}
          </Field>
        </div>
        <Limit used={stats.words} limit={Number(wordLimit)} unit="words" />
        <Limit used={stats.characters} limit={Number(charLimit)} unit="characters" />
      </div>
    </div>
  );
}
