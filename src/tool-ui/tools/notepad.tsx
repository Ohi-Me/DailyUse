"use client";

import { Download, FilePlus2, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton, NativeSelect } from "../parts/controls";
import { downloadText, useStoredState } from "../parts/live";

interface Note { id: string; text: string; updated: number }

const first = (): Note[] => [{ id: "note-1", text: "", updated: 0 }];
const titleOf = (n: Note) => n.text.trim().split("\n")[0].slice(0, 40) || "Untitled note";

/** Notepad that saves as you type, only in this browser's storage. Several notes, word count, download. */
export default function Notepad() {
  const [notes, setNotes, loaded] = useStoredState<Note[]>("notepad", first());
  const [currentId, setCurrentId] = useStoredState<string>("notepad-current", "note-1");
  const [confirming, setConfirming] = useState(false);
  const note = notes.find((n) => n.id === currentId) ?? notes[0];

  const stats = useMemo(() => {
    const t = note?.text ?? "";
    const words = t.trim() ? t.trim().split(/\s+/).length : 0;
    return { words, chars: t.length, lines: t ? t.split("\n").length : 0, minutes: Math.max(1, Math.round(words / 230)) };
  }, [note?.text]);

  if (!note) return null;
  const edit = (text: string) => setNotes((all) => all.map((n) => (n.id === note.id ? { ...n, text, updated: Date.now() } : n)));
  const create = () => {
    const id = `note-${Date.now()}`;
    setNotes((all) => [...all, { id, text: "", updated: Date.now() }]);
    setCurrentId(id);
  };
  const remove = () => {
    const rest = notes.filter((n) => n.id !== note.id);
    setNotes(rest.length ? rest : first());
    setCurrentId((rest[0] ?? first()[0]).id);
    setConfirming(false);
  };
  const fileName = `${titleOf(note).replace(/[^\p{L}\p{N} _-]+/gu, "").trim().replace(/\s+/g, "-").toLowerCase() || "note"}`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect aria-label="Choose a note" value={note.id} onChange={(e) => { setCurrentId(e.target.value); setConfirming(false); }} className="max-w-64">
          {notes.map((n) => <option key={n.id} value={n.id}>{titleOf(n)}</option>)}
        </NativeSelect>
        <Button variant="outline" size="sm" onClick={create} disabled={notes.length >= 100}><FilePlus2 aria-hidden="true" /> New note</Button>
        <span className="ml-auto text-xs text-muted-foreground" aria-live="polite">{loaded ? (note.updated ? "Saved on this device" : "Notes save on this device as you type") : "Loading…"}</span>
      </div>
      <textarea
        aria-label="Note"
        value={note.text}
        onChange={(e) => edit(e.target.value)}
        placeholder="Start typing. Your note is saved in this browser only, never uploaded."
        spellCheck
        className="min-h-[50vh] w-full resize-y rounded-lg border border-input bg-background p-4 text-base leading-relaxed outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <p className="text-sm text-muted-foreground tabular">
        {stats.words.toLocaleString()} words · {stats.chars.toLocaleString()} characters · {stats.lines.toLocaleString()} lines · about {stats.minutes} min read
      </p>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={note.text} />
        <Button variant="outline" onClick={() => downloadText(`${fileName}.txt`, note.text)} disabled={!note.text}><Download aria-hidden="true" /> .txt</Button>
        <Button variant="outline" onClick={() => downloadText(`${fileName}.md`, note.text, "text/markdown;charset=utf-8")} disabled={!note.text}><Download aria-hidden="true" /> .md</Button>
        {confirming ? (
          <span className="flex items-center gap-2 text-sm">
            Delete “{titleOf(note)}” for good?
            <Button variant="destructive" size="sm" onClick={remove}>Delete</Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>Keep</Button>
          </span>
        ) : (
          <Button variant="ghost" onClick={() => setConfirming(true)}><Trash2 aria-hidden="true" /> Delete note</Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Notes live in this browser&apos;s local storage. Clearing site data or using a private window removes them, so download anything important.</p>
    </div>
  );
}
