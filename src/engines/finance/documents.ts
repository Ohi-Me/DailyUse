/**
 * Business documents (invoice, quotation, receipt, purchase order, proforma, credit note, delivery challan):
 * line totals, discounts, GST/VAT split, amount in words and a printable HTML page. Pure functions, no DOM.
 */
import { numberToWords } from "../text/extra";

export type DocKind = "invoice" | "quotation" | "receipt" | "purchase-order" | "proforma" | "credit-note" | "delivery-challan";
export type TaxMode = "none" | "gst-intra" | "gst-inter" | "vat";

export interface DocLine { description: string; hsn?: string; qty: number; unit?: string; rate: number; discountPct?: number; taxPct?: number }
export interface DocParty { name: string; address?: string; taxId?: string; email?: string; phone?: string }

export interface BusinessDoc {
  kind: DocKind;
  number: string;
  date: string; // YYYY-MM-DD
  dueDate?: string;
  currency: string; // ISO 4217, e.g. INR, USD
  locale?: string;
  from: DocParty;
  to: DocParty;
  shipTo?: string;
  placeOfSupply?: string;
  lines: DocLine[];
  taxMode: TaxMode;
  /** Extra discount on the whole document, after line discounts and before tax. */
  overallDiscount?: { type: "pct" | "amount"; value: number };
  shipping?: number;
  /** Amount already paid (receipts, part payments). */
  paid?: number;
  roundOff?: boolean;
  notes?: string;
  terms?: string;
  bank?: string;
  upiId?: string;
  signatory?: string;
  logo?: string; // data: URL
  accent?: string; // CSS colour
}

export interface DocTotals {
  lines: { gross: number; discount: number; taxable: number; tax: number; total: number }[];
  subtotal: number; // sum of taxable before overall discount
  lineDiscounts: number;
  overallDiscount: number;
  taxable: number;
  tax: number;
  /** Tax grouped by rate, e.g. 18 → { taxable, tax }. */
  byRate: { rate: number; taxable: number; tax: number }[];
  shipping: number;
  roundOff: number;
  total: number;
  paid: number;
  balance: number;
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const fin = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? n : 0);

export const DOC_TITLES: Record<DocKind, string> = {
  invoice: "Invoice",
  quotation: "Quotation",
  receipt: "Payment Receipt",
  "purchase-order": "Purchase Order",
  proforma: "Proforma Invoice",
  "credit-note": "Credit Note",
  "delivery-challan": "Delivery Challan",
};

/** What each kind calls the parties and dates. */
export const DOC_LABELS: Record<DocKind, { from: string; to: string; number: string; due?: string; showPrices: boolean }> = {
  invoice: { from: "From", to: "Bill to", number: "Invoice no.", due: "Due date", showPrices: true },
  quotation: { from: "From", to: "Quotation for", number: "Quote no.", due: "Valid until", showPrices: true },
  receipt: { from: "Received by", to: "Received from", number: "Receipt no.", showPrices: true },
  "purchase-order": { from: "Buyer", to: "Vendor", number: "PO no.", due: "Delivery by", showPrices: true },
  proforma: { from: "From", to: "Bill to", number: "Proforma no.", due: "Valid until", showPrices: true },
  "credit-note": { from: "From", to: "Credit to", number: "Credit note no.", showPrices: true },
  "delivery-challan": { from: "Consignor", to: "Consignee", number: "Challan no.", showPrices: false },
};

/**
 * Totals: each line's discount comes off first; the overall discount is spread across lines in proportion to
 * their taxable value (so tax is charged on the discounted price, as GST requires); then tax by line rate.
 */
export function docTotals(doc: Pick<BusinessDoc, "lines" | "taxMode" | "overallDiscount" | "shipping" | "paid" | "roundOff">): DocTotals {
  const base = doc.lines.map((l) => {
    const gross = fin(l.qty) * fin(l.rate);
    const discount = (gross * Math.min(100, Math.max(0, fin(l.discountPct)))) / 100;
    return { gross, discount, net: gross - discount };
  });
  const subtotal = base.reduce((s, b) => s + b.net, 0);
  const od = doc.overallDiscount;
  let overall = od ? (od.type === "pct" ? (subtotal * Math.min(100, Math.max(0, fin(od.value)))) / 100 : Math.min(subtotal, Math.max(0, fin(od.value)))) : 0;
  overall = r2(overall);
  const taxOn = doc.taxMode !== "none";
  const byRate = new Map<number, { taxable: number; tax: number }>();
  const lines = base.map((b, i) => {
    const share = subtotal > 0 ? (b.net / subtotal) * overall : 0;
    const taxable = b.net - share;
    const rate = taxOn ? Math.max(0, fin(doc.lines[i].taxPct)) : 0;
    const tax = (taxable * rate) / 100;
    if (taxOn) {
      const g = byRate.get(rate) ?? { taxable: 0, tax: 0 };
      g.taxable += taxable; g.tax += tax;
      byRate.set(rate, g);
    }
    return { gross: r2(b.gross), discount: r2(b.discount), taxable: r2(taxable), tax: r2(tax), total: r2(taxable + tax) };
  });
  const taxable = r2(subtotal - overall);
  const tax = r2([...byRate.values()].reduce((s, g) => s + g.tax, 0));
  const shipping = r2(Math.max(0, fin(doc.shipping)));
  const raw = taxable + tax + shipping;
  const total = doc.roundOff ? Math.round(raw) : r2(raw);
  const paid = r2(Math.max(0, fin(doc.paid)));
  return {
    lines,
    subtotal: r2(subtotal),
    lineDiscounts: r2(base.reduce((s, b) => s + b.discount, 0)),
    overallDiscount: overall,
    taxable,
    tax,
    byRate: [...byRate.entries()].filter(([, g]) => g.tax > 0 || g.taxable > 0).sort((a, b) => a[0] - b[0]).map(([rate, g]) => ({ rate, taxable: r2(g.taxable), tax: r2(g.tax) })),
    shipping,
    roundOff: r2(total - raw),
    total,
    paid,
    balance: r2(total - paid),
  };
}

/** Amount in words for INR (lakh/crore) and USD; other currencies use international words plus the code. */
export function amountInWords(amount: number, currency: string): string {
  const s = Math.abs(amount).toFixed(2);
  if (currency === "INR") return numberToWords(s, "indian", "inr") ?? "";
  if (currency === "USD") return numberToWords(s, "international", "usd") ?? "";
  const words = numberToWords(Math.floor(Math.abs(amount)).toString(), "international", "none") ?? "";
  const cents = Math.round((Math.abs(amount) % 1) * 100);
  return `${currency} ${words}${cents ? ` and ${cents}/100` : ""} only`;
}

/** UPI deep link (NPCI format) that any UPI app reads when scanned as a QR code. */
export function upiLink(upiId: string, payee: string, amount: number, note: string): string | null {
  if (!/^[\w.-]{2,256}@[a-zA-Z][\w.-]{1,64}$/.test(upiId.trim())) return null;
  const p = new URLSearchParams({ pa: upiId.trim(), pn: payee.slice(0, 50) || "Payee", cu: "INR" });
  if (amount > 0) p.set("am", amount.toFixed(2));
  if (note) p.set("tn", note.slice(0, 50));
  return `upi://pay?${p.toString().replace(/\+/g, "%20")}`;
}

/** Next number in a series: "INV-2026-009" → "INV-2026-010"; keeps zero padding. */
export function nextDocNumber(current: string): string {
  const m = /^(.*?)(\d+)(\D*)$/.exec(current);
  if (!m) return `${current}-1`;
  const n = (BigInt(m[2]) + BigInt(1)).toString().padStart(m[2].length, "0");
  return `${m[1]}${n}${m[3]}`;
}

export function formatMoney(n: number, currency: string, locale = currency === "INR" ? "en-IN" : "en-US"): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const nl = (s?: string) => esc(s).replace(/\n/g, "<br>");
const fmtDate = (d?: string, locale = "en-IN") => {
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return esc(d);
  const [y, m, day] = d.split("-").map(Number);
  return esc(new Date(Date.UTC(y, m - 1, day)).toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }));
};

/** A complete, self-contained HTML page for printing or "Save as PDF". `qrSvg` is an optional UPI QR. */
export function docHtml(doc: BusinessDoc, qrSvg?: string): string {
  const t = docTotals(doc);
  const L = DOC_LABELS[doc.kind];
  const loc = doc.locale ?? (doc.currency === "INR" ? "en-IN" : "en-US");
  const m = (n: number) => esc(formatMoney(n, doc.currency, loc));
  const accent = /^#[0-9a-f]{3,8}$|^[a-z]+$/i.test(doc.accent ?? "") ? doc.accent! : "#1f4e79";
  const gstMode = doc.taxMode === "gst-intra" || doc.taxMode === "gst-inter";
  const taxLabel = doc.taxMode === "vat" ? "VAT" : "GST";
  const anyDisc = doc.lines.some((l) => fin(l.discountPct) > 0);
  const anyHsn = doc.lines.some((l) => l.hsn?.trim());
  const taxCol = doc.taxMode !== "none";
  const prices = L.showPrices;
  const party = (title: string, p: DocParty) => `<div class="party"><h3>${esc(title)}</h3><strong>${esc(p.name) || "—"}</strong>${p.address ? `<div>${nl(p.address)}</div>` : ""}${p.taxId ? `<div>${gstMode ? "GSTIN" : "Tax ID"}: ${esc(p.taxId)}</div>` : ""}${p.email ? `<div>${esc(p.email)}</div>` : ""}${p.phone ? `<div>${esc(p.phone)}</div>` : ""}</div>`;
  const head = ["#", "Item", anyHsn ? "HSN/SAC" : "", "Qty", prices ? "Rate" : "", prices && anyDisc ? "Disc." : "", prices && taxCol ? `${taxLabel} %` : "", prices ? "Amount" : ""].filter(Boolean);
  const rows = doc.lines.map((l, i) => {
    const lt = t.lines[i];
    const cells = [String(i + 1), nl(l.description), anyHsn ? esc(l.hsn) : null, `${esc(l.qty)}${l.unit ? ` ${esc(l.unit)}` : ""}`, prices ? m(fin(l.rate)) : null, prices && anyDisc ? (fin(l.discountPct) ? `${esc(l.discountPct)}%` : "—") : null, prices && taxCol ? `${esc(fin(l.taxPct))}%` : null, prices ? m(lt.taxable) : null].filter((c) => c !== null);
    return `<tr>${cells.map((c, j) => `<td class="${j >= 2 ? "n" : ""}">${c}</td>`).join("")}</tr>`;
  }).join("");
  const sum: [string, string, string?][] = [];
  if (prices) {
    sum.push(["Subtotal", m(t.subtotal)]);
    if (t.overallDiscount) sum.push(["Discount", `− ${m(t.overallDiscount)}`]);
    if (t.overallDiscount && taxCol) sum.push(["Taxable value", m(t.taxable)]);
    for (const g of t.byRate) {
      if (doc.taxMode === "gst-intra") {
        sum.push([`CGST @ ${g.rate / 2}%`, m(g.tax / 2)], [`SGST @ ${g.rate / 2}%`, m(g.tax / 2)]);
      } else if (taxCol) sum.push([`${doc.taxMode === "gst-inter" ? "IGST" : taxLabel} @ ${g.rate}%`, m(g.tax)]);
    }
    if (t.shipping) sum.push(["Shipping", m(t.shipping)]);
    if (t.roundOff) sum.push(["Round off", m(t.roundOff)]);
    sum.push(["Total", m(t.total), "total"]);
    if (t.paid) { sum.push(["Paid", `− ${m(t.paid)}`], [doc.kind === "receipt" ? "Balance" : "Balance due", m(t.balance), "total"]); }
  }
  const wordsAmount = doc.kind === "receipt" && t.paid ? t.paid : t.total;
  const meta: [string, string | undefined][] = [[L.number, esc(doc.number)], ["Date", fmtDate(doc.date, loc)], [L.due ?? "", L.due && doc.dueDate ? fmtDate(doc.dueDate, loc) : undefined], ["Place of supply", doc.placeOfSupply ? esc(doc.placeOfSupply) : undefined]];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(DOC_TITLES[doc.kind])} ${esc(doc.number)}</title><style>
@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:13px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif;color:#1a1a1a;margin:0}
.doc{max-width:190mm;margin:0 auto;padding:6mm 0}header{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;border-bottom:3px solid ${accent};padding-bottom:12px}
h1{font-size:26px;letter-spacing:.02em;margin:0;color:${accent}}h3{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#666;margin:0 0 4px}
.logo{max-height:64px;max-width:200px;object-fit:contain}.meta{text-align:right}.meta div{white-space:nowrap}.meta span{color:#666;margin-right:6px}
.parties{display:flex;gap:24px;margin:16px 0}.party{flex:1}table{width:100%;border-collapse:collapse;margin-top:8px}th{background:${accent};color:#fff;text-align:left;font-weight:600;font-size:12px;padding:7px 8px}
td{padding:7px 8px;border-bottom:1px solid #e3e3e3;vertical-align:top}.n{text-align:right;white-space:nowrap}th:nth-child(n+3){text-align:right}
.bottom{display:flex;gap:24px;justify-content:space-between;margin-top:14px}.sum{min-width:260px}.sum div{display:flex;justify-content:space-between;padding:4px 0}
.sum .total{border-top:2px solid #1a1a1a;font-weight:700;font-size:15px;margin-top:4px;padding-top:6px}.words{margin-top:10px;font-style:italic}
.box{margin-top:14px}.box h3{margin-bottom:2px}.qr{display:flex;gap:10px;align-items:center;margin-top:12px}.qr svg{width:110px;height:110px}
.sign{margin-top:40px;text-align:right}.sign div{display:inline-block;border-top:1px solid #1a1a1a;padding-top:4px;min-width:180px;text-align:center}
.foot{margin-top:24px;color:#888;font-size:11px;text-align:center}@media print{.doc{padding:0}}
</style></head><body><div class="doc">
<header><div>${doc.logo?.startsWith("data:image/") ? `<img class="logo" src="${esc(doc.logo)}" alt=""><br>` : ""}<h1>${esc(DOC_TITLES[doc.kind])}</h1></div>
<div class="meta">${meta.filter(([k, v]) => k && v).map(([k, v]) => `<div><span>${esc(k)}</span>${v}</div>`).join("")}</div></header>
<div class="parties">${party(L.from, doc.from)}${party(L.to, doc.to)}${doc.shipTo ? `<div class="party"><h3>Ship to</h3>${nl(doc.shipTo)}</div>` : ""}</div>
<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>
<div class="bottom"><div>${prices ? `<div class="words"><strong>Amount in words:</strong> ${esc(amountInWords(wordsAmount, doc.currency))}</div>` : ""}
${doc.bank ? `<div class="box"><h3>Bank details</h3>${nl(doc.bank)}</div>` : ""}
${qrSvg ? `<div class="qr">${qrSvg}<div><strong>Scan to pay with UPI</strong><br>${esc(doc.upiId)}</div></div>` : ""}</div>
${prices ? `<div class="sum">${sum.map(([k, v, c]) => `<div class="${c ?? ""}"><span>${esc(k)}</span><span>${v}</span></div>`).join("")}</div>` : ""}</div>
${doc.notes ? `<div class="box"><h3>Notes</h3>${nl(doc.notes)}</div>` : ""}${doc.terms ? `<div class="box"><h3>Terms</h3>${nl(doc.terms)}</div>` : ""}
<div class="sign"><div>${esc(doc.signatory || "Authorised signatory")}<br><small>for ${esc(doc.from.name)}</small></div></div>
${doc.kind === "proforma" ? `<div class="foot">This is a proforma invoice, not a demand for payment or a tax invoice.</div>` : ""}
</div></body></html>`;
}

/** Line items as CSV (for spreadsheets or accounting import). */
export function docCsv(doc: BusinessDoc): string {
  const t = docTotals(doc);
  const q = (s: unknown) => { const v = String(s ?? ""); return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  const rows = [["#", "Description", "HSN/SAC", "Qty", "Unit", "Rate", "Discount %", "Tax %", "Taxable", "Tax", "Total"]];
  doc.lines.forEach((l, i) => rows.push([String(i + 1), l.description, l.hsn ?? "", String(l.qty), l.unit ?? "", String(l.rate), String(l.discountPct ?? 0), String(l.taxPct ?? 0), String(t.lines[i].taxable), String(t.lines[i].tax), String(t.lines[i].total)]));
  rows.push(["", "Total", "", "", "", "", "", "", String(t.taxable), String(t.tax), String(t.total)]);
  return rows.map((r) => r.map(q).join(",")).join("\n");
}
