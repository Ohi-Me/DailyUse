import { defineTool } from "../define";
import type { ToolInput } from "../schema";

/** Business documents (one shared editor, src/tool-ui/tools/business-document.tsx) — batch M1, 2026-12-21. */
const ADDED = "2026-12-21";
const SAVED: [string, string] = ["Where are my details saved?", "Your business details, drafts and saved documents stay in this browser's local storage on your device. Nothing is uploaded."];
const PDF: [string, string] = ["How do I get a PDF?", "Select “Print / Save as PDF” and choose “Save as PDF” as the printer. The PDF keeps real, selectable text."];

const doc = (id: string, slug: string, name: string, icon: string, popularity: number, summary: string, tags: string[], aliases: string[], faq: [string, string][], related: string[], howTo: string[]): ToolInput =>
  defineTool({
    id: `business.${id}`, slug, name, category: "business", template: "custom", icon, popularity, summary, tags, aliases, verbs: [],
    input: { kind: "form" }, output: { kind: "file", formats: ["pdf", "html", "csv"] }, presets: [], faq: [...faq, PDF, SAVED], related, howTo, addedAt: ADDED,
    description: `${summary} It runs in your browser: your details and drafts stay in this browser's storage on your device and are never uploaded.`,
  });

const STEPS = (what: string) => [`Fill in your business details once; they are remembered for every ${what}.`, "Add the customer and the line items; totals and tax update as you type.", "Select “Print / Save as PDF”, or download HTML or CSV."];

export const businessDocTools: ToolInput[] = [
  doc("invoice-generator", "invoice-generator", "Invoice Generator (GST, VAT, UPI QR)", "ReceiptText", 82,
    "Make professional invoices with GST (CGST/SGST or IGST) or VAT, discounts, a UPI pay QR, logo and PDF download.",
    ["invoice", "gst invoice", "bill", "tax invoice", "freelancer"], ["invoice generator", "gst invoice format", "free invoice maker", "bill maker", "tax invoice generator", "invoice template pdf", "freelance invoice"],
    [["Does it split GST into CGST and SGST?", "Yes. Choose “same state” to split each rate into CGST and SGST, or “other state” to charge IGST. Tax is worked out on the price after discounts."],
      ["Can customers pay by scanning?", "Add your UPI ID and the invoice shows a QR code with the amount due and the invoice number, which any UPI app can read."],
      ["Does it number invoices for me?", "“New” saves the current invoice and starts the next number in the series, keeping your prefix and zero padding (INV-0009 → INV-0010)."]],
    ["business.quotation-generator", "business.receipt-generator", "finance.gst", "calculators.gstin-validator"], STEPS("invoice")),
  doc("quotation-generator", "quotation-generator", "Quotation & Estimate Maker", "FileSignature", 64,
    "Create quotations and estimates with line items, discounts, tax, validity date and your terms, ready as a PDF.",
    ["quotation", "estimate", "quote", "price quote"], ["quotation format", "estimate maker", "quotation maker online", "price quotation template", "job estimate"],
    [["What's the difference between a quotation and an invoice?", "A quotation offers a price before work starts and is valid until a date; an invoice asks for payment after you deliver."]],
    ["business.invoice-generator", "business.proforma-invoice-generator"], STEPS("quotation")),
  doc("receipt-generator", "receipt-generator", "Payment Receipt Maker", "Receipt", 62,
    "Make a payment or rent receipt with the amount received in words, payment mode, balance left and a signature line.",
    ["receipt", "payment receipt", "rent receipt", "cash receipt"], ["receipt maker", "rent receipt generator", "cash receipt format", "payment receipt template", "money receipt"],
    [["Can I use it for rent receipts?", "Yes. Put the month's rent as an item, enter the amount received and note the period and payment mode. Check what your employer needs for HRA claims (often the landlord's PAN above a yearly limit)."]],
    ["business.invoice-generator", "finance.hra"], STEPS("receipt")),
  doc("purchase-order-generator", "purchase-order-generator", "Purchase Order (PO) Generator", "ClipboardList", 44,
    "Raise a purchase order to a vendor with items, quantities, agreed rates, tax and a delivery date.",
    ["purchase order", "po", "procurement", "vendor"], ["purchase order format", "po generator", "purchase order template", "create purchase order"],
    [["Who fills which side?", "You are the buyer (saved details); the vendor goes in the second box. The PO number lets the vendor quote it on their invoice."]],
    ["business.invoice-generator", "business.delivery-challan-generator"], STEPS("purchase order")),
  doc("proforma-invoice-generator", "proforma-invoice-generator", "Proforma Invoice Generator", "FileClock", 40,
    "Send a proforma invoice for advance payment, customs or approval, with the same totals and tax as a real invoice.",
    ["proforma invoice", "advance payment", "export", "pro forma"], ["proforma invoice format", "pro forma invoice template", "proforma for advance payment"],
    [["Is a proforma invoice a tax invoice?", "No. It's a preliminary bill used for advance payment, import permits or approvals. Issue a proper tax invoice when you supply the goods."]],
    ["business.invoice-generator", "business.quotation-generator"], STEPS("proforma invoice")),
  doc("credit-note-generator", "credit-note-generator", "Credit Note Generator", "FileMinus", 32,
    "Issue a credit note for returns, overbilling or discounts after an invoice, with tax reversed at the same rates.",
    ["credit note", "refund", "returns", "gst credit note"], ["credit note format", "gst credit note", "credit memo template"],
    [["What should a credit note mention?", "The original invoice number and date (put them in Notes), the reason, and the items or amount being credited at the original tax rate."]],
    ["business.invoice-generator"], STEPS("credit note")),
  doc("delivery-challan-generator", "delivery-challan-generator", "Delivery Challan & Packing Slip", "Truck", 36,
    "Make a delivery challan or packing slip listing items and quantities without prices, with consignor and consignee.",
    ["delivery challan", "packing slip", "delivery note", "dispatch"], ["delivery challan format", "packing slip template", "delivery note maker", "challan format"],
    [["Why are there no prices?", "A challan or packing slip records what was sent. Prices go on the invoice; hide them here so the receiver can check quantities only."]],
    ["business.invoice-generator", "business.purchase-order-generator"], STEPS("challan")),
];

const calc = (t: Omit<Parameters<typeof defineTool>[0], "template" | "addedAt">) => defineTool({ ...t, template: "calculator", addedAt: ADDED });

/** Students, careers and commerce/CA calculators (batch M3/M4); configs in src/tool-ui/configs/career-commerce.ts. */
export const careerCommerceTools: ToolInput[] = [
  calc({
    id: "education.percentile-to-rank", slug: "percentile-to-rank-calculator", name: "Percentile to Rank Calculator (JEE, NEET, CAT)", category: "education",
    summary: "Estimate your rank from a percentile (or percentile from rank) for JEE Main, NEET, CAT, GATE or any exam.",
    tags: ["percentile", "rank", "jee main", "neet", "cat", "entrance exam"], aliases: ["jee percentile to rank", "percentile vs rank", "rank predictor", "cat percentile calculator", "neet rank from percentile"],
    faq: [["How is rank estimated?", "Rank ≈ (100 − percentile) × total candidates ÷ 100 + 1. With 12 lakh candidates, 99 percentile is about rank 12,001."], ["Why can my official rank differ?", "Ties, normalisation across sessions and category merit lists all change the final rank. Treat this as a guide only."]],
    related: ["calculators.z-score", "education.marks-percentage"], icon: "Trophy", popularity: 60,
  }),
  calc({
    id: "business.salary-hike", slug: "salary-hike-calculator", name: "Salary Hike Calculator (% and Real Hike)", category: "business",
    summary: "New salary from a hike %, or the hike % from a new offer, with the monthly increase and the real hike after inflation.",
    tags: ["salary hike", "increment", "appraisal", "raise", "offer"], aliases: ["hike percentage calculator", "salary increment calculator", "pay raise calculator", "appraisal hike calculator"],
    faq: [["What is a real hike?", "Your hike after inflation. A 6% hike in a year with 5% inflation is only about a 1% rise in what your money buys."]],
    related: ["finance.salary", "finance.pay-converter"], icon: "TrendingUp", popularity: 58,
  }),
  calc({
    id: "date-time.notice-period", slug: "notice-period-calculator", name: "Notice Period & Last Working Day Calculator", category: "date-time",
    summary: "Your last working day from the resignation date and notice period, with leave adjustment and an approximate buyout.",
    tags: ["notice period", "last working day", "resignation", "buyout"], aliases: ["last working day calculator", "notice period end date", "notice buyout calculator", "90 days notice period"],
    faq: [["Does the resignation day count?", "It depends on your company. Choose “Resignation day is day 1” or “Starts the next day” to see both."]],
    related: ["date-time.add-days", "date-time.working-days"], icon: "CalendarClock", popularity: 52,
  }),
  calc({
    id: "finance.depreciation", slug: "depreciation-calculator", name: "Depreciation Calculator (SLM & WDV)", category: "finance", group: "Tax",
    summary: "Straight-line or written-down-value depreciation with a year-by-year schedule, rate and closing book value.",
    tags: ["depreciation", "slm", "wdv", "accounting", "book value"], aliases: ["straight line depreciation", "written down value method", "wdv depreciation calculator", "depreciation schedule"],
    faq: [["Which method should I use?", "SLM spreads the cost evenly; WDV charges more in the early years. Companies Act schedules and tax block rates have their own rules, so check which one your books need."]],
    related: ["business.ratio-analysis", "finance.npv-irr"], icon: "TrendingDown", popularity: 46,
  }),
  calc({
    id: "business.ratio-analysis", slug: "ratio-analysis-calculator", name: "Financial Ratio Analysis Calculator", category: "business",
    summary: "Liquidity, solvency, profitability and efficiency ratios from a balance sheet and P&L, with rules of thumb.",
    tags: ["ratio analysis", "current ratio", "roe", "debt equity", "accounting"], aliases: ["current ratio calculator", "debt to equity ratio", "roe calculator", "quick ratio calculator", "financial ratios"],
    faq: [["What's a good current ratio?", "Around 1.5–2 for most businesses; below 1 means current liabilities exceed current assets."]],
    related: ["finance.depreciation", "business.profit-margin"], icon: "Scale", popularity: 50,
  }),
  calc({
    id: "finance.npv-irr", slug: "npv-irr-calculator", name: "NPV, IRR & Payback Calculator", category: "finance", group: "Planning",
    summary: "Net present value, internal rate of return, payback and discounted payback for any series of cash flows.",
    tags: ["npv", "irr", "payback", "capital budgeting", "dcf"], aliases: ["npv calculator", "irr calculator", "payback period calculator", "discounted cash flow calculator"],
    faq: [["When is there no IRR?", "When the cash flows never change sign (all positive or all negative), or change sign many times; then use NPV."]],
    related: ["finance.cagr", "finance.roi", "finance.depreciation"], icon: "LineChart", popularity: 48,
  }),
];
