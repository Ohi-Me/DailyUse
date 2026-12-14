"use client";

import { ArrowDown, ArrowUp, Plus, Printer, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyButton, NativeSelect } from "../parts/controls";
import { useStoredState } from "../parts/live";

interface Item { id: string; text: string; done: boolean }
interface List { id: string; name: string; items: Item[] }

const uid = () => Math.random().toString(36).slice(2, 10);
const STARTERS: Record<string, string[]> = {
  "Blank list": [],
  "Travel packing": ["Passport / ID", "Tickets & bookings", "Phone charger", "Medicines", "Toothbrush & toiletries", "Clothes for each day", "Power bank", "Cash & cards"],
  "Grocery": ["Milk", "Bread", "Eggs", "Rice", "Vegetables", "Fruit", "Cooking oil"],
  "Moving house": ["Book movers", "Update address", "Transfer utilities", "Pack room by room", "Label boxes", "Final meter readings"],
};

/** Checklists saved in this browser: add, tick, reorder, print or copy as text. */
export default function Checklist() {
  const [lists, setLists] = useStoredState<List[]>("checklists", [{ id: "list-1", name: "My checklist", items: [] }]);
  const [currentId, setCurrentId] = useStoredState<string>("checklists-current", "list-1");
  const [draft, setDraft] = useState("");
  const list = lists.find((l) => l.id === currentId) ?? lists[0];
  if (!list) return null;

  const change = (f: (l: List) => List) => setLists((all) => all.map((l) => (l.id === list.id ? f(l) : l)));
  const addItems = (text: string) => {
    const lines = text.split(/\r?\n/).map((s) => s.replace(/^\s*(?:[-*•]|\[[ x]\]|\d+[.)])\s*/i, "").trim()).filter(Boolean);
    if (lines.length) change((l) => ({ ...l, items: [...l.items, ...lines.map((t) => ({ id: uid(), text: t.slice(0, 300), done: false }))] }));
    setDraft("");
  };
  const move = (i: number, d: number) => change((l) => {
    const items = [...l.items];
    const j = i + d;
    if (j < 0 || j >= items.length) return l;
    [items[i], items[j]] = [items[j], items[i]];
    return { ...l, items };
  });
  const newList = (starter: string) => {
    const id = `list-${uid()}`;
    setLists((all) => [...all, { id, name: starter === "Blank list" ? `Checklist ${all.length + 1}` : starter, items: STARTERS[starter].map((t) => ({ id: uid(), text: t, done: false })) }]);
    setCurrentId(id);
  };
  const done = list.items.filter((i) => i.done).length;
  const asText = [list.name, "", ...list.items.map((i) => `${i.done ? "[x]" : "[ ]"} ${i.text}`)].join("\n");

  const print = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    w.document.write(`<!doctype html><title>${esc(list.name)}</title><style>body{font:16px system-ui,sans-serif;margin:2cm}h1{font-size:22px}li{list-style:none;padding:8px 0;border-bottom:1px solid #ddd}span{display:inline-block;width:16px;height:16px;border:2px solid #333;border-radius:3px;margin-right:12px;vertical-align:-3px;text-align:center;line-height:14px;font-size:14px}.d{text-decoration:line-through;color:#777}</style><h1>${esc(list.name)}</h1><ul>${list.items.map((i) => `<li class="${i.done ? "d" : ""}"><span>${i.done ? "✓" : ""}</span>${esc(i.text)}</li>`).join("")}</ul>`);
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect aria-label="Choose a list" value={list.id} onChange={(e) => setCurrentId(e.target.value)} className="max-w-56">
          {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Start a new list" value="" onChange={(e) => e.target.value && newList(e.target.value)} className="max-w-52">
          <option value="">+ New list…</option>
          {Object.keys(STARTERS).map((k) => <option key={k} value={k}>{k}</option>)}
        </NativeSelect>
      </div>
      <Input aria-label="List name" value={list.name} onChange={(e) => change((l) => ({ ...l, name: e.target.value.slice(0, 80) }))} className="text-lg font-semibold" />
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addItems(draft); }}>
        <Input aria-label="New item" value={draft} onChange={(e) => setDraft(e.target.value)} onPaste={(e) => { const t = e.clipboardData.getData("text"); if (t.includes("\n")) { e.preventDefault(); addItems(t); } }} placeholder="Add an item and press Enter (paste many lines to add them all)" />
        <Button type="submit" disabled={!draft.trim()}><Plus aria-hidden="true" /> Add</Button>
      </form>
      {list.items.length > 0 && (
        <div>
          <div className="mb-1 flex justify-between text-sm text-muted-foreground tabular"><span>{done} of {list.items.length} done</span><span>{Math.round((done / list.items.length) * 100)}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={list.items.length} aria-label="Progress"><div className="h-full bg-success transition-[width]" style={{ width: `${(done / list.items.length) * 100}%` }} /></div>
        </div>
      )}
      <ul className="divide-y rounded-lg border">
        {list.items.length === 0 && <li className="p-4 text-sm text-muted-foreground">Nothing here yet.</li>}
        {list.items.map((it, i) => (
          <li key={it.id} className="flex items-center gap-2 px-3 py-2">
            <input type="checkbox" checked={it.done} onChange={() => change((l) => ({ ...l, items: l.items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)) }))} aria-label={`Done: ${it.text}`} className="size-5 accent-primary" />
            <input value={it.text} onChange={(e) => change((l) => ({ ...l, items: l.items.map((x) => (x.id === it.id ? { ...x, text: e.target.value } : x)) }))} aria-label="Item text" className={`min-w-0 flex-1 bg-transparent py-1 outline-none ${it.done ? "text-muted-foreground line-through" : ""}`} />
            <Button size="icon-sm" variant="ghost" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp aria-hidden="true" /></Button>
            <Button size="icon-sm" variant="ghost" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === list.items.length - 1}><ArrowDown aria-hidden="true" /></Button>
            <Button size="icon-sm" variant="ghost" aria-label={`Remove ${it.text}`} onClick={() => change((l) => ({ ...l, items: l.items.filter((x) => x.id !== it.id) }))}><X aria-hidden="true" /></Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={asText} label="Copy as text" />
        <Button variant="outline" onClick={print} disabled={!list.items.length}><Printer aria-hidden="true" /> Print</Button>
        <Button variant="outline" onClick={() => change((l) => ({ ...l, items: l.items.filter((x) => !x.done) }))} disabled={!done}>Clear done</Button>
        <Button variant="outline" onClick={() => change((l) => ({ ...l, items: l.items.map((x) => ({ ...x, done: false })) }))} disabled={!done}>Untick all</Button>
        {lists.length > 1 && <Button variant="ghost" onClick={() => { const rest = lists.filter((l) => l.id !== list.id); setLists(rest); setCurrentId(rest[0].id); }}><Trash2 aria-hidden="true" /> Delete list</Button>}
      </div>
      <p className="text-xs text-muted-foreground">Lists are saved in this browser only. Nothing is uploaded.</p>
    </div>
  );
}
