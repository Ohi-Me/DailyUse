import { describe, expect, it } from "vitest";
import { amountInWords, docCsv, docHtml, docTotals, nextDocNumber, upiLink, type BusinessDoc } from "@/engines/finance/documents";

const base: BusinessDoc = {
  kind: "invoice", number: "INV-009", date: "2026-12-21", currency: "INR", taxMode: "gst-intra",
  from: { name: "Acme <Traders>", taxId: "27AAPFU0939F1ZV" }, to: { name: "Client" },
  lines: [{ description: "Design", qty: 2, rate: 1000, taxPct: 18 }, { description: "Print", qty: 10, rate: 50, discountPct: 10, taxPct: 12 }],
};

describe("business documents", () => {
  it("totals lines, discounts and tax by rate", () => {
    const t = docTotals(base);
    expect(t.subtotal).toBe(2450); // 2000 + 450
    expect(t.lineDiscounts).toBe(50);
    expect(t.byRate).toEqual([{ rate: 12, taxable: 450, tax: 54 }, { rate: 18, taxable: 2000, tax: 360 }]);
    expect(t.tax).toBe(414);
    expect(t.total).toBe(2864);
  });
  it("spreads an overall discount before tax and rounds off", () => {
    const t = docTotals({ ...base, overallDiscount: { type: "amount", value: 245 }, shipping: 100.4, roundOff: true });
    expect(t.taxable).toBe(2205);
    expect(t.tax).toBeCloseTo(372.6, 2); // 10% off each line's taxable
    expect(t.total).toBe(Math.round(2205 + 372.6 + 100.4));
    expect(Math.abs(t.roundOff)).toBeLessThan(0.5);
  });
  it("ignores tax when the mode is none, and tracks paid/balance", () => {
    const t = docTotals({ ...base, taxMode: "none", paid: 450 });
    expect(t.tax).toBe(0);
    expect(t.balance).toBe(2000);
  });
  it("words, numbers and UPI links", () => {
    expect(amountInWords(2864, "INR")).toBe("Rupees Two Thousand Eight Hundred Sixty-Four Only");
    expect(amountInWords(12.5, "USD")).toBe("Twelve Dollars and Fifty Cents Only");
    expect(nextDocNumber("INV-2026-009")).toBe("INV-2026-010");
    expect(nextDocNumber("Q99")).toBe("Q100");
    expect(upiLink("shop@okaxis", "Acme Traders", 2864, "INV-009")).toBe("upi://pay?pa=shop%40okaxis&pn=Acme%20Traders&cu=INR&am=2864.00&tn=INV-009");
    expect(upiLink("not an id", "x", 1, "")).toBeNull();
  });
  it("renders escaped HTML with a CGST/SGST split and CSV", () => {
    const html = docHtml(base);
    expect(html).toContain("Acme &lt;Traders&gt;");
    expect(html).toContain("CGST @ 9%");
    expect(html).toContain("GSTIN: 27AAPFU0939F1ZV");
    expect(docHtml({ ...base, taxMode: "gst-inter" })).toContain("IGST @ 18%");
    expect(docHtml({ ...base, kind: "delivery-challan" })).not.toContain("Amount in words");
    expect(docCsv(base).split("\n")).toHaveLength(4);
  });
});

import { CALC_CONFIGS_CAREER, depreciation, irr, npv, payback } from "@/tool-ui/configs/career-commerce";

describe("career and commerce calculators", () => {
  it("NPV, IRR and payback", () => {
    const c = [-1000, 500, 500, 500];
    expect(npv(0.1, c)).toBeCloseTo(243.43, 2);
    expect(irr(c)! * 100).toBeCloseTo(23.38, 1);
    expect(payback(c)).toBeCloseTo(2, 5);
    expect(irr([100, 200])).toBeNull();
  });
  it("depreciation SLM and WDV", () => {
    const s = depreciation(100000, 10000, 5, "slm");
    expect(s.rows[0][2]).toBe(18000);
    expect(s.closing).toBeCloseTo(10000, 6);
    const w = depreciation(100000, 10000, 5, "wdv");
    expect(w.closing).toBeCloseTo(10000, 0);
    expect(depreciation(100000, 0, 3, "wdv", 40).rows[1][2]).toBeCloseTo(24000, 6);
  });
  it("percentile, notice period and hike", () => {
    expect(CALC_CONFIGS_CAREER["education.percentile-to-rank"].compute({ mode: "percentile", value: "99", total: "1200000", seats: "" })?.stats?.[0].value).toBe(12001);
    const n = CALC_CONFIGS_CAREER["date-time.notice-period"].compute({ start: "2026-01-01", unit: "days", length: "30", count: "includes", leave: "0", basic: "", serve: "" });
    expect(String(n?.stats?.[0].value)).toMatch(/30 Jan,? 2026/);
    const m = CALC_CONFIGS_CAREER["date-time.notice-period"].compute({ start: "2026-01-15", unit: "months", length: "2", count: "includes", leave: "0", basic: "", serve: "" });
    expect(String(m?.stats?.[0].value)).toMatch(/14 Mar,? 2026/);
    expect(CALC_CONFIGS_CAREER["business.salary-hike"].compute({ current: "100000", mode: "pct", hike: "10", newSalary: "", inflation: "0" })?.stats?.[0].value).toBeCloseTo(110000, 6);
  });
});
