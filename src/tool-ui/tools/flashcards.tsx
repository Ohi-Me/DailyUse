"use client";

import { Check, Download, RotateCcw, Shuffle, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Segmented } from "../parts/controls";
import { downloadText, useKey, useStoredState } from "../parts/live";

const SAMPLE = `Capital of Japan\tTokyo
H2O\tWater
7 × 8\t56
Largest planet\tJupiter
"Bonjour" in English\tHello
Speed of light (approx.)\t300,000 km/s
Author of "Gitanjali"\tRabindranath Tagore
Square root of 144\t12`;

interface Card { front: string; back: string }

/** "front<TAB>back", "front, back", "front - back" or "front = back" per line. */
export function parseCards(text: string): Card[] {
  return text.split(/\r?\n/).map((line) => {
    const t = line.trim();
    if (!t) return null;
    const m = t.match(/^(.+?)\t(.+)$/) ?? t.match(/^(.+?)\s+[-–=:]\s+(.+)$/) ?? t.match(/^(.+?),\s*(.+)$/);
    return m ? { front: m[1].trim().replace(/^"|"$/g, ""), back: m[2].trim().replace(/^"|"$/g, "") } : null;
  }).filter((c): c is Card => !!c);
}

/** Flashcards: paste a deck, then study with flip, know / again, shuffle and progress. Deck saved on this device. */
export default function Flashcards() {
  const [text, setText] = useStoredState<string>("flashcards-deck", SAMPLE);
  const cards = useMemo(() => parseCards(text), [text]);
  const [mode, setMode] = useState<"study" | "edit">("study");
  const [order, setOrder] = useState<number[] | null>(null);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [known, setKnown] = useState<Set<number>>(new Set());

  const queue = (order ?? cards.map((_, i) => i)).filter((i) => i < cards.length && !known.has(i));
  const current = queue.length ? queue[pos % queue.length] : null;
  const card = current != null ? cards[current] : null;

  const restart = (shuffle: boolean) => {
    const idx = cards.map((_, i) => i);
    if (shuffle) for (let i = idx.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    setOrder(idx);
    setKnown(new Set());
    setPos(0);
    setFlipped(false);
  };
  const answer = (gotIt: boolean) => {
    if (current == null) return;
    if (gotIt) setKnown((k) => new Set(k).add(current));
    else setPos((p) => p + 1);
    setFlipped(false);
  };
  useKey((e) => {
    if (mode !== "study" || !card) return;
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); setFlipped((f) => !f); }
    else if (flipped && (e.key === "ArrowRight" || e.key.toLowerCase() === "k")) answer(true);
    else if (flipped && (e.key === "ArrowLeft" || e.key.toLowerCase() === "a")) answer(false);
  });

  const front = card ? (reverse ? card.back : card.front) : "";
  const back = card ? (reverse ? card.front : card.back) : "";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented label="Mode" value={mode} options={[{ value: "study", label: "Study" }, { value: "edit", label: `Edit deck (${cards.length})` }]} onChange={setMode} />
        {mode === "study" && <Button size="sm" variant="outline" aria-pressed={reverse} onClick={() => { setReverse(!reverse); setFlipped(false); }}>Show {reverse ? "fronts" : "backs"} first</Button>}
      </div>
      {mode === "edit" ? (
        <div className="space-y-2">
          <Field label="Cards, one per line" hint="Separate front and back with a Tab (paste from Excel/Sheets), a comma, or “ - ”. Saved on this device.">
            {(id) => <textarea id={id} value={text} onChange={(e) => { setText(e.target.value); setOrder(null); setKnown(new Set()); setPos(0); }} rows={14} className="w-full rounded-lg border border-input bg-background p-3 font-mono text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />}
          </Field>
          <Button variant="outline" onClick={() => downloadText("flashcards.csv", ["Front,Back", ...cards.map((c) => `"${c.front.replace(/"/g, '""')}","${c.back.replace(/"/g, '""')}"`)].join("\n"), "text/csv;charset=utf-8")} disabled={!cards.length}><Download aria-hidden="true" /> Export CSV</Button>
        </div>
      ) : cards.length === 0 ? (
        <p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">Your deck is empty. Choose “Edit deck” and add some cards.</p>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between text-sm text-muted-foreground tabular"><span>Known {known.size} of {cards.length}</span><span>{queue.length} left</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full bg-success transition-[width]" style={{ width: `${(known.size / cards.length) * 100}%` }} /></div>
          {card ? (
            <>
              <button type="button" onClick={() => setFlipped(!flipped)} aria-label={flipped ? `Answer: ${back}. Select to show the question.` : `Question: ${front}. Select to show the answer.`}
                className={`flex min-h-56 w-full flex-col items-center justify-center rounded-2xl border-2 p-6 text-center shadow-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 ${flipped ? "border-primary bg-primary/5" : "bg-card"}`}>
                <span className="mb-2 text-xs tracking-wide text-muted-foreground uppercase">{flipped ? "Answer" : "Question"}</span>
                <span className="text-2xl font-semibold break-words sm:text-3xl">{flipped ? back : front}</span>
                {!flipped && <span className="mt-4 text-xs text-muted-foreground">Tap or press Space to flip</span>}
              </button>
              <div className="flex flex-wrap justify-center gap-2">
                <Button size="lg" variant="outline" onClick={() => answer(false)} disabled={!flipped}><X aria-hidden="true" /> Again</Button>
                <Button size="lg" onClick={() => answer(true)} disabled={!flipped}><Check aria-hidden="true" /> I knew it</Button>
              </div>
              <p className="text-center text-xs text-muted-foreground">Keyboard: Space flip · → or K knew it · ← or A again</p>
            </>
          ) : (
            <div className="rounded-xl border border-success bg-success-soft p-6 text-center" aria-live="polite">
              <p className="text-xl font-semibold">All {cards.length} cards known. Well done!</p>
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => restart(true)}><Shuffle aria-hidden="true" /> Shuffle & restart</Button>
            <Button variant="ghost" onClick={() => restart(false)}><RotateCcw aria-hidden="true" /> Restart in order</Button>
          </div>
        </div>
      )}
    </div>
  );
}
