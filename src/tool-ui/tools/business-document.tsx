"use client";

import { Copy, Download, FilePlus2, History, ImagePlus, Plus, Printer, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DOC_LABELS, DOC_TITLES, docCsv, docHtml, docTotals, formatMoney, nextDocNumber, upiLink,
  type BusinessDoc, type DocKind, type DocLine, type DocParty, type TaxMode,
} from "@/engines/finance/documents";
import type { ToolProps } from "../params";
import { Field, NativeSelect, SwitchRow } from "../parts/controls";
import { downloadText, printHtml, useStoredState } from "../parts/live";
import { maybe, oneOf } from "../parts/shape";

const KIND_BY_TOOL: Record<string, DocKind> = {
  "business.invoice-generator": "invoice",
  "business.quotation-generator": "quotation",
  "business.receipt-generator": "receipt",
  "business.purchase-order-generator": "purchase-order",
  "business.proforma-invoice-generator": "proforma",
  "business.credit-note-generator": "credit-note",
  "business.delivery-challan-generator": "delivery-challan",
};
const PREFIX: Record<DocKind, string> = { invoice: "INV-0001", quotation: "QT-0001", receipt: "RCPT-0001", "purchase-order": "PO-0001", proforma: "PI-0001", "credit-note": "CN-0001", "delivery-challan": "DC-0001" };
const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SAR", "SGD", "AUD", "CAD", "JPY", "CNY", "BDT", "NPR", "LKR", "PKR", "MYR", "IDR", "PHP", "THB", "NGN", "KES", "ZAR", "BRL", "MXN", "CHF"];
const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28];

/** Seller details reused on every document type. */
interface Profile { from: DocParty; bank: string; upiId: string; terms: string; signatory: string; logo: string; accent: string; currency: string; taxMode: TaxMode }
const EMPTY_PROFILE: Profile = { from: { name: "" }, bank: "", upiId: "", terms: "", signatory: "", logo: "", accent: "#1f4e79", currency: "INR", taxMode: "gst-intra" };

type Draft = Omit<BusinessDoc, "kind" | "from" | "bank" | "upiId" | "signatory" | "logo" | "accent" | "currency" | "taxMode"> & { termsOverride?: string };
const today = () => new Date().toLocaleDateString("en-CA");
const plusDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00`); x.setDate(x.getDate() + n); return x.toLocaleDateString("en-CA"); };
const newDraft = (kind: DocKind, number = PREFIX[kind]): Draft => ({
  number, date: today(), dueDate: DOC_LABELS[kind].due ? plusDays(today(), kind === "invoice" ? 15 : 30) : undefined,
  to: { name: "" }, lines: [{ description: "", qty: 1, rate: 0, taxPct: 18 }], roundOff: false, notes: "",
});

const HISTORY = [{ id: "", kind: oneOf(...Object.keys(PREFIX)), savedAt: 0, total: 0, currency: oneOf(...CURRENCIES), draft: { number: "", date: "", dueDate: maybe("string"), to: { name: "" }, lines: [{ description: "", qty: 0, rate: 0, taxPct: maybe("number") }], notes: maybe("string") } }];
interface Saved { id: string; kind: DocKind; savedAt: number; draft: Draft; total: number; currency: string }

const n = (s: string) => { const v = Number(s); return Number.isFinite(v) ? v : 0; };

function PartyFields({ title, value, onChange, taxLabel }: { title: string; value: DocParty; onChange: (p: DocParty) => void; taxLabel: string }) {
  const set = (k: keyof DocParty) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value.slice(0, k === "address" ? 300 : 120) });
  return (
    <fieldset className="space-y-2 rounded-xl border p-3">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      <Input aria-label={`${title}: name`} placeholder="Name or business name" value={value.name} onChange={set("name")} />
      <Textarea aria-label={`${title}: address`} placeholder="Address" rows={2} value={value.address ?? ""} onChange={set("address")} />
      <div className="grid gap-2 sm:grid-cols-3">
        <Input aria-label={`${title}: ${taxLabel}`} placeholder={taxLabel} value={value.taxId ?? ""} onChange={set("taxId")} />
        <Input aria-label={`${title}: email`} placeholder="Email" type="email" value={value.email ?? ""} onChange={set("email")} />
        <Input aria-label={`${title}: phone`} placeholder="Phone" value={value.phone ?? ""} onChange={set("phone")} />
      </div>
    </fieldset>
  );
}

/** One editor for invoices, quotations, receipts, purchase orders, proforma invoices, credit notes and challans. */
export default function BusinessDocument({ toolId, params }: ToolProps) {
  const kind = KIND_BY_TOOL[toolId] ?? "invoice";
  const L = DOC_LABELS[kind];
  const [profile, setProfile] = useStoredState<Profile>("bizdoc-profile", EMPTY_PROFILE);
  const [draft, setDraft] = useStoredState<Draft>(`bizdoc-${kind}`, newDraft(kind));
  const [saved, setSaved] = useStoredState<Saved[]>("bizdoc-history", [], HISTORY);
  const [qrState, setQrState] = useState<{ key: string; svg: string }>({ key: "", svg: "" });
  const [showHistory, setShowHistory] = useState(false);

  const currency = params.currency && CURRENCIES.includes(params.currency) ? params.currency : profile.currency;
  const taxMode = profile.taxMode;
  const gstLike = taxMode === "gst-intra" || taxMode === "gst-inter";
  const taxLabel = gstLike ? "GSTIN" : taxMode === "vat" ? "VAT number" : "Tax ID";

  const doc: BusinessDoc = useMemo(() => ({
    ...draft, kind, from: profile.from, currency, taxMode: L.showPrices ? taxMode : "none",
    bank: kind === "invoice" || kind === "proforma" ? profile.bank : undefined,
    upiId: profile.upiId, signatory: profile.signatory, logo: profile.logo, accent: profile.accent,
    terms: draft.termsOverride ?? profile.terms,
  }), [draft, kind, profile, currency, taxMode, L.showPrices]);
  const t = useMemo(() => docTotals(doc), [doc]);
  const due = t.paid ? t.balance : t.total;
  const upi = currency === "INR" && (kind === "invoice" || kind === "proforma") && profile.upiId ? upiLink(profile.upiId, profile.from.name, due, draft.number) : null;

  useEffect(() => {
    if (!upi) return;
    let live = true;
    import("@/engines/qr/qr")
      .then(({ qrSvg }) => qrSvg(upi, { ecc: "M", margin: 2, dark: "#111111", light: "#ffffff", size: 256 }))
      .then((svg) => { if (live) setQrState({ key: upi, svg }); })
      .catch(() => {});
    return () => { live = false; };
  }, [upi]);
  const qr = upi && qrState.key === upi ? qrState.svg : "";

  const html = useMemo(() => docHtml(doc, qr || undefined), [doc, qr]);
  const money = (v: number) => formatMoney(v, currency);
  const setD = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setLine = (i: number, patch: Partial<DocLine>) => setDraft((d) => ({ ...d, lines: d.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) }));
  const setP = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch }));
  const fileName = `${DOC_TITLES[kind].toLowerCase().replace(/\s+/g, "-")}-${draft.number.replace(/[^\w-]+/g, "_")}`;

  const saveToHistory = () => setSaved((all) => [{ id: `${kind}-${draft.number}`, kind, savedAt: Date.now(), draft, total: t.total, currency }, ...all.filter((s) => s.id !== `${kind}-${draft.number}`)].slice(0, 60));
  const startNext = () => { saveToHistory(); setDraft({ ...newDraft(kind, nextDocNumber(draft.number)), lines: [{ description: "", qty: 1, rate: 0, taxPct: draft.lines[0]?.taxPct ?? 18 }] }); };
  const duplicate = () => { saveToHistory(); setD({ number: nextDocNumber(draft.number), date: today() }); };
  const onLogo = (file?: File) => {
    if (!file || !file.type.startsWith("image/")) return;
    if (file.size > 400_000) { alert("Please use a logo under 400 KB (it is stored in this browser)."); return; }
    const r = new FileReader();
    r.onload = () => setP({ logo: String(r.result) });
    r.readAsDataURL(file);
  };
  const history = saved.filter((s) => s.kind === kind);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => { saveToHistory(); printHtml(html); }}><Printer aria-hidden="true" /> Print / Save as PDF</Button>
        <Button variant="outline" onClick={() => { saveToHistory(); downloadText(`${fileName}.html`, html, "text/html;charset=utf-8"); }}><Download aria-hidden="true" /> HTML</Button>
        {L.showPrices && <Button variant="outline" onClick={() => downloadText(`${fileName}.csv`, docCsv(doc), "text/csv;charset=utf-8")}><Download aria-hidden="true" /> CSV</Button>}
        <Button variant="outline" onClick={startNext}><FilePlus2 aria-hidden="true" /> New ({nextDocNumber(draft.number)})</Button>
        <Button variant="ghost" onClick={duplicate}><Copy aria-hidden="true" /> Duplicate</Button>
        <Button variant="ghost" onClick={() => setShowHistory((s) => !s)} aria-expanded={showHistory}><History aria-hidden="true" /> Saved ({history.length})</Button>
      </div>

      {showHistory && (
        <ul className="divide-y rounded-xl border">
          {history.length === 0 && <li className="p-3 text-sm text-muted-foreground">Documents are saved here when you print, download or start a new one.</li>}
          {history.map((s) => (
            <li key={s.id} className="flex items-center gap-2 px-3 py-2 text-sm">
              <button type="button" className="min-w-0 flex-1 truncate text-left hover:underline" onClick={() => { setDraft(s.draft); setShowHistory(false); }}>
                <strong>{s.draft.number}</strong> · {s.draft.to.name || "No customer"} · {s.draft.date}
              </button>
              <span className="tabular text-muted-foreground">{formatMoney(s.total, s.currency)}</span>
              <Button size="icon-sm" variant="ghost" aria-label={`Delete ${s.draft.number}`} onClick={() => setSaved((all) => all.filter((x) => x.id !== s.id))}><X aria-hidden="true" /></Button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-3 sm:grid-cols-4">
        <Field label={L.number}>{(id) => <Input id={id} value={draft.number} onChange={(e) => setD({ number: e.target.value.slice(0, 40) })} />}</Field>
        <Field label="Date">{(id) => <Input id={id} type="date" value={draft.date} onChange={(e) => setD({ date: e.target.value })} />}</Field>
        {L.due ? <Field label={L.due}>{(id) => <Input id={id} type="date" value={draft.dueDate ?? ""} onChange={(e) => setD({ dueDate: e.target.value })} />}</Field> : <div />}
        <Field label="Currency">{(id) => (
          <NativeSelect id={id} value={currency} onChange={(e) => setP({ currency: e.target.value })}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </NativeSelect>
        )}</Field>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <PartyFields title={`${L.from} (saved for next time)`} value={profile.from} onChange={(from) => setP({ from })} taxLabel={taxLabel} />
        <PartyFields title={L.to} value={draft.to} onChange={(to) => setD({ to })} taxLabel={taxLabel} />
      </div>

      {L.showPrices && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Tax" hint={taxMode === "gst-intra" ? "Same state: tax splits into CGST + SGST." : taxMode === "gst-inter" ? "Other state: charged as IGST." : undefined}>{(id) => (
            <NativeSelect id={id} value={taxMode} onChange={(e) => setP({ taxMode: e.target.value as TaxMode })}>
              <option value="gst-intra">GST: same state (CGST + SGST)</option>
              <option value="gst-inter">GST: other state (IGST)</option>
              <option value="vat">VAT / sales tax</option>
              <option value="none">No tax</option>
            </NativeSelect>
          )}</Field>
          {gstLike ? <Field label="Place of supply">{(id) => <Input id={id} placeholder="e.g. Maharashtra (27)" value={draft.placeOfSupply ?? ""} onChange={(e) => setD({ placeOfSupply: e.target.value.slice(0, 60) })} />}</Field> : <div />}
          <Field label="Ship to (optional)">{(id) => <Input id={id} value={draft.shipTo ?? ""} onChange={(e) => setD({ shipTo: e.target.value.slice(0, 200) })} />}</Field>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr><th className="p-2">Item / service</th><th className="p-2 w-24">HSN/SAC</th><th className="p-2 w-20">Qty</th><th className="p-2 w-20">Unit</th>
              {L.showPrices && <><th className="p-2 w-28">Rate</th><th className="p-2 w-20">Disc %</th>{taxMode !== "none" && <th className="p-2 w-24">Tax %</th>}<th className="p-2 w-28 text-right">Amount</th></>}<th className="w-8" /></tr>
          </thead>
          <tbody>
            {draft.lines.map((l, i) => (
              <tr key={i} className="border-t align-top">
                <td className="p-1.5"><Textarea aria-label={`Item ${i + 1} description`} rows={1} value={l.description} onChange={(e) => setLine(i, { description: e.target.value.slice(0, 300) })} placeholder="Description" className="min-h-9" /></td>
                <td className="p-1.5"><Input aria-label={`Item ${i + 1} HSN or SAC`} value={l.hsn ?? ""} onChange={(e) => setLine(i, { hsn: e.target.value.slice(0, 12) })} /></td>
                <td className="p-1.5"><Input aria-label={`Item ${i + 1} quantity`} type="number" min={0} step="any" value={l.qty} onChange={(e) => setLine(i, { qty: n(e.target.value) })} /></td>
                <td className="p-1.5"><Input aria-label={`Item ${i + 1} unit`} placeholder="pcs" value={l.unit ?? ""} onChange={(e) => setLine(i, { unit: e.target.value.slice(0, 10) })} /></td>
                {L.showPrices && <>
                  <td className="p-1.5"><Input aria-label={`Item ${i + 1} rate`} type="number" min={0} step="any" value={l.rate} onChange={(e) => setLine(i, { rate: n(e.target.value) })} /></td>
                  <td className="p-1.5"><Input aria-label={`Item ${i + 1} discount percent`} type="number" min={0} max={100} step="any" value={l.discountPct ?? 0} onChange={(e) => setLine(i, { discountPct: n(e.target.value) })} /></td>
                  {taxMode !== "none" && <td className="p-1.5">
                    {gstLike
                      ? <NativeSelect aria-label={`Item ${i + 1} GST rate`} value={String(l.taxPct ?? 0)} onChange={(e) => setLine(i, { taxPct: n(e.target.value) })}>{GST_RATES.map((r) => <option key={r} value={r}>{r}%</option>)}</NativeSelect>
                      : <Input aria-label={`Item ${i + 1} tax percent`} type="number" min={0} step="any" value={l.taxPct ?? 0} onChange={(e) => setLine(i, { taxPct: n(e.target.value) })} />}
                  </td>}
                  <td className="p-2 text-right tabular">{money(t.lines[i]?.taxable ?? 0)}</td>
                </>}
                <td className="p-1.5"><Button size="icon-sm" variant="ghost" aria-label={`Remove item ${i + 1}`} disabled={draft.lines.length === 1} onClick={() => setD({ lines: draft.lines.filter((_, j) => j !== i) })}><Trash2 aria-hidden="true" /></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t p-2"><Button size="sm" variant="outline" disabled={draft.lines.length >= 100} onClick={() => setD({ lines: [...draft.lines, { description: "", qty: 1, rate: 0, taxPct: draft.lines.at(-1)?.taxPct ?? 18 }] })}><Plus aria-hidden="true" /> Add item</Button></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          {L.showPrices && (
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Overall discount">{(id) => (
                <div className="flex gap-1">
                  <Input id={id} type="number" min={0} step="any" value={draft.overallDiscount?.value ?? 0} onChange={(e) => setD({ overallDiscount: { type: draft.overallDiscount?.type ?? "pct", value: n(e.target.value) } })} />
                  <NativeSelect aria-label="Discount type" className="w-20" value={draft.overallDiscount?.type ?? "pct"} onChange={(e) => setD({ overallDiscount: { type: e.target.value as "pct" | "amount", value: draft.overallDiscount?.value ?? 0 } })}><option value="pct">%</option><option value="amount">{currency}</option></NativeSelect>
                </div>
              )}</Field>
              <Field label="Shipping / other charges">{(id) => <Input id={id} type="number" min={0} step="any" value={draft.shipping ?? 0} onChange={(e) => setD({ shipping: n(e.target.value) })} />}</Field>
              <Field label={kind === "receipt" ? "Amount received" : "Already paid (advance)"}>{(id) => <Input id={id} type="number" min={0} step="any" value={draft.paid ?? 0} onChange={(e) => setD({ paid: n(e.target.value) })} />}</Field>
            </div>
          )}
          {L.showPrices && <SwitchRow label="Round the total to a whole number" checked={!!draft.roundOff} onChange={(v) => setD({ roundOff: v })} />}
          <Field label="Notes (shown on this document)">{(id) => <Textarea id={id} rows={2} value={draft.notes ?? ""} onChange={(e) => setD({ notes: e.target.value.slice(0, 600) })} placeholder={kind === "receipt" ? "e.g. Paid by UPI, ref 4182…" : "e.g. Thank you for your business"} />}</Field>
          <Field label="Terms (saved for next time)">{(id) => <Textarea id={id} rows={2} value={profile.terms} onChange={(e) => setP({ terms: e.target.value.slice(0, 800) })} placeholder="e.g. Payment within 15 days. Goods once sold will not be taken back." />}</Field>
          {(kind === "invoice" || kind === "proforma") && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Bank details (saved)">{(id) => <Textarea id={id} rows={3} value={profile.bank} onChange={(e) => setP({ bank: e.target.value.slice(0, 300) })} placeholder={"Bank, A/c no., IFSC / SWIFT"} />}</Field>
              <Field label="UPI ID for a pay-by-QR code (INR)" hint={profile.upiId && !upi && currency === "INR" ? "That doesn't look like a UPI ID (name@bank)." : "The QR carries the amount due and the invoice number."}>{(id) => <Input id={id} value={profile.upiId} onChange={(e) => setP({ upiId: e.target.value.slice(0, 80) })} placeholder="yourname@okbank" />}</Field>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Signatory">{(id) => <Input id={id} value={profile.signatory} onChange={(e) => setP({ signatory: e.target.value.slice(0, 60) })} placeholder="Authorised signatory" />}</Field>
            <Field label="Accent colour">{(id) => <Input id={id} type="color" value={profile.accent} onChange={(e) => setP({ accent: e.target.value })} className="h-9 p-1" />}</Field>
            <Field label="Logo (optional)">{(id) => (
              <div className="flex gap-1">
                <label htmlFor={id} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-sm hover:bg-muted"><ImagePlus className="size-4" aria-hidden="true" /> {profile.logo ? "Change" : "Add logo"}</label>
                <input id={id} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => onLogo(e.target.files?.[0])} />
                {profile.logo && <Button size="icon" variant="ghost" aria-label="Remove logo" onClick={() => setP({ logo: "" })}><X aria-hidden="true" /></Button>}
              </div>
            )}</Field>
          </div>
        </div>

        {L.showPrices && (
          <aside className="h-fit space-y-1.5 rounded-xl border bg-muted/30 p-4 text-sm tabular" aria-label="Totals">
            <div className="flex justify-between"><span>Subtotal</span><span>{money(t.subtotal)}</span></div>
            {t.overallDiscount > 0 && <div className="flex justify-between"><span>Discount</span><span>− {money(t.overallDiscount)}</span></div>}
            {t.byRate.map((g) => taxMode === "gst-intra"
              ? <div key={g.rate} className="flex justify-between text-muted-foreground"><span>CGST + SGST @ {g.rate / 2}% + {g.rate / 2}%</span><span>{money(g.tax)}</span></div>
              : <div key={g.rate} className="flex justify-between text-muted-foreground"><span>{taxMode === "gst-inter" ? "IGST" : "Tax"} @ {g.rate}%</span><span>{money(g.tax)}</span></div>)}
            {t.shipping > 0 && <div className="flex justify-between"><span>Shipping</span><span>{money(t.shipping)}</span></div>}
            {t.roundOff !== 0 && <div className="flex justify-between"><span>Round off</span><span>{money(t.roundOff)}</span></div>}
            <div className="flex justify-between border-t pt-2 text-lg font-semibold"><span>Total</span><span>{money(t.total)}</span></div>
            {t.paid > 0 && <div className="flex justify-between font-medium"><span>Balance</span><span>{money(t.balance)}</span></div>}
          </aside>
        )}
      </div>

      <section aria-label="Preview" className="space-y-2">
        <h2 className="text-sm font-semibold">Preview</h2>
        <iframe title={`${DOC_TITLES[kind]} preview`} sandbox="" srcDoc={html} className="h-[40rem] w-full rounded-xl border bg-white" />
      </section>
      <p className="text-xs text-muted-foreground">Your business details, drafts and saved documents stay in this browser&apos;s storage on your device. Nothing is uploaded. Check tax rates and invoice rules for your country before you send a document.</p>
    </div>
  );
}
