import { describe, expect, it } from "vitest";
import { sheetRows, xlsxParts } from "@/engines/document/office";
import { parseMoney, readStatement, statementTable, wordLines } from "@/engines/finance/statement";
import type { TextPiece } from "@/engines/pdf/text";

/** All names, numbers and amounts here are made up. */
const CHAR = 4.5;
const at = (str: string, x: number, y: number): TextPiece => ({ str, transform: [9, 0, 0, 9, x, y], width: str.length * CHAR, height: 9 });
/** Text whose right edge is at x, as amounts are set. */
const right = (str: string, x: number, y: number) => at(str, x - str.length * CHAR, y);
const today = "2026-12-30";
const brief = (s: ReturnType<typeof readStatement>) => s.rows.map((r) => [r.date, r.description, r.amount, r.balance, r.check]);

/** Date | Narration | Chq/Ref No. | Value Dt | Withdrawal Amt. | Deposit Amt. | Closing Balance, details wrapped. */
function indian(): TextPiece[][] {
  const head = (y: number) => [at("Date", 40, y), at("Narration", 150, y), at("Chq./Ref.No.", 290, y), at("Value Dt", 360, y), at("Withdrawal Amt.", 400, y), at("Deposit Amt.", 480, y), at("Closing Balance", 550, y)];
  const row = (y: number, d: string, text: string, ref: string, out: string, into: string, bal: string) =>
    [at(d, 32, y), at(text, 70, y), at(ref, 283, y), at(d, 358, y), ...(out ? [right(out, 466, y)] : []), ...(into ? [right(into, 540, y)] : []), right(bal, 620, y)];
  return [
    [
      at("MR SAMPLE PERSON", 40, 800), at("Account opened 02/01/2015", 40, 788), at("Statement From : 01/04/2026 To : 30/04/2026", 40, 776), ...head(740),
      ...row(720, "01/04/26", "UPI-TEA STALL-TEA@BANK-", "0000609112233445", "45.00", "", "1,04,955.00"), at("609112233445-PAYMENT", 70, 710),
      ...row(690, "03/04/26", "SALARY APR ACME LTD", "0000000000001234", "", "1,20,000.00", "2,24,955.00"),
      ...row(670, "13/04/26", "ATM WDL 04/05 MAIN ROAD", "0000000000005678", "10,000.00", "", "2,14,955.00"),
      at("Page No .: 1", 280, 60),
    ],
    [
      ...head(740), at("NEAR STATION", 70, 725),
      ...row(700, "30/04/26", "INTEREST PAID", "", "", "12.35", "2,14,967.35"),
      at("STATEMENT SUMMARY :-", 40, 660), at("Opening Balance", 60, 645), at("Closing Bal", 400, 645), right("1,05,000.00", 120, 630), right("2,14,967.35", 460, 630),
    ],
  ];
}

describe("bank statement reader: words and amounts", () => {
  it("splits pieces into placed words and joins broken ones", () => {
    const [line] = wordLines([at("01/04/26 Tea", 40, 700), at("1,2", 200, 700), at("34.50", 200 + 3 * CHAR, 700.5)]);
    expect(line.words.map((w) => w.text)).toEqual(["01/04/26", "Tea", "1,234.50"]);
    expect(line.words[1].x0).toBeCloseTo(40 + 9 * CHAR);
  });
  it.each([
    ["1,23,456.50", 123456.5, 0], ["1,234.50Cr", 1234.5, 1], ["45.00(Dr)", 45, -1], ["(45.00)", 45, -1], ["-45.00", 45, -1], ["45.00-", 45, -1],
    ["₹500", 500, 0], ["Rs.1,500.00", 1500, 0], ["$1,234.56", 1234.56, 0], ["1.234,56", 1234.56, 0], ["500,00", 500, 0], ["+20.00", 20, 1],
  ])("reads %s", (raw, value, sign) => expect(parseMoney(raw)).toMatchObject({ value, sign }));
  it.each(["12/04/26", "UPI", "1.2.3", "12:30", "609112233445", "", "A1.00"])("does not take %s for money", (raw) => expect(parseMoney(raw)).toBeUndefined());
});

describe("bank statement reader: layouts", () => {
  it("reads withdrawal and deposit columns, wrapped details and references over two pages", () => {
    const s = readStatement(indian(), { today });
    expect(brief(s)).toEqual([
      ["2026-04-01", "UPI-TEA STALL-TEA@BANK- 609112233445-PAYMENT", -45, 104955, "open"],
      ["2026-04-03", "SALARY APR ACME LTD", 120000, 224955, "ok"],
      ["2026-04-13", "ATM WDL 04/05 MAIN ROAD NEAR STATION", -10000, 214955, "ok"],
      ["2026-04-30", "INTEREST PAID", 12.35, 214967.35, "ok"],
    ]);
    expect(s.rows.map((r) => r.reference)).toEqual(["0000609112233445", "0000000000001234", "0000000000005678", ""]);
    expect(s).toMatchObject({ opening: 105000, closing: 214967.35, dateOrder: "dmy", dateUnsure: false, kind: "bank", skipped: 0, hasText: true });
  });

  it("reads newest-first statements with one amount column and signs taken from the balance", () => {
    const row = (y: number, d: string, t: string, a: string, b: string) => [at(d, 40, y), at(t, 120, y), right(a, 420, y), right(b, 520, y)];
    const s = readStatement([[
      at("Date", 40, 700), at("Description", 120, 700), right("Amount", 420, 700), right("Balance", 520, 700),
      ...row(680, "15 Jan 2026", "Coffee", "4.50", "1,095.50"), ...row(660, "14 Jan 2026", "Refund", "100.00", "1,100.00"), ...row(640, "12 Jan 2026", "Groceries", "50.00", "1,000.00"),
    ]], { today });
    expect(brief(s)).toEqual([
      ["2026-01-12", "Groceries", -50, 1000, "guess"], ["2026-01-14", "Refund", 100, 1100, "ok"], ["2026-01-15", "Coffee", -4.5, 1095.5, "ok"],
    ]);
  });

  it("reads a date once for several payments, amounts on a later line and balances once a day", () => {
    const s = readStatement([[
      at("Date", 40, 700), at("Payment type and details", 100, 700), right("Paid out", 380, 700), right("Paid in", 450, 700), right("Balance", 530, 700),
      at("BALANCE BROUGHT FORWARD", 100, 685), right("500.00", 530, 685),
      at("28 Dec 25", 40, 670), at("VIS CORNER SHOP", 100, 670), at("LONDON", 100, 660), right("12.00", 380, 660),
      at("DD WATER COMPANY", 100, 645), right("30.00", 380, 645), right("458.00", 530, 645),
      at("02 Jan 26", 40, 630), at("CR J SMITH RENT", 100, 630), right("200.00", 450, 630), right("658.00", 530, 630),
      at("BALANCE CARRIED FORWARD", 100, 610), right("658.00", 530, 610),
    ]], { today });
    expect(brief(s)).toEqual([
      ["2025-12-28", "VIS CORNER SHOP LONDON", -12, undefined, "ok"], ["2025-12-28", "DD WATER COMPANY", -30, 458, "ok"], ["2026-01-02", "CR J SMITH RENT", 200, 658, "ok"],
    ]);
    expect(s.opening).toBe(500);
  });

  it("reads a US card statement: month first, no year, minus is money back", () => {
    const row = (y: number, d: string, t: string, a: string) => [at(d, 40, y), at(d, 90, y), at(t, 150, y), right(a, 480, y)];
    const s = readStatement([[
      at("Credit limit $5,000.00", 40, 760), at("Statement closing date 01/20/2026", 40, 745),
      at("Trans date", 40, 700), at("Post date", 90, 700), at("Description", 150, 700), right("Amount", 480, 700),
      ...row(680, "12/28", "BOOK STORE", "$25.10"), ...row(665, "01/03", "PAYMENT THANK YOU", "-$100.00"), ...row(650, "01/11", "CINEMA", "$18.00"),
    ]], { today });
    expect(s).toMatchObject({ kind: "card", dateOrder: "mdy" });
    expect(brief(s)).toEqual([
      ["2025-12-28", "BOOK STORE", -25.1, undefined, "open"], ["2026-01-03", "PAYMENT THANK YOU", 100, undefined, "open"], ["2026-01-11", "CINEMA", -18, undefined, "open"],
    ]);
  });

  it("reads lines without any heading, with Dr and Cr standing apart", () => {
    const row = (y: number, d: string, t: string, a: string, way: string, b: string) => [at(d, 40, y), at(t, 100, y), right(a, 400, y), at(way, 405, y), right(b, 500, y), at("Cr", 505, y)];
    const s = readStatement([[...row(700, "05-02-2026", "NEFT RAVI", "900.00", "Cr", "1,900.00"), ...row(685, "25-02-2026", "CHQ 000123", "400.00", "Dr", "1,500.00")]], { today });
    expect(brief(s)).toEqual([["2026-02-05", "NEFT RAVI", 900, 1900, "open"], ["2026-02-25", "CHQ 000123", -400, 1500, "ok"]]);
  });

  it("reads details centred around their line and a year on the line below", () => {
    const s = readStatement([[
      at("Txn Date", 40, 700), at("Particulars", 100, 700), right("Debit", 400, 700), right("Credit", 460, 700), right("Balance", 540, 700),
      at("TO TRANSFER", 100, 680), at("1 Apr", 40, 675), right("10.00", 400, 675), right("90.00", 540, 675), at("SHOP ONE", 100, 670), at("2025", 40, 666),
      at("TO TRANSFER", 100, 640), at("2 Apr", 40, 635), right("20.00", 400, 635), right("70.00", 540, 635), at("SHOP TWO", 100, 630), at("2025", 40, 626),
    ]], { today });
    expect(brief(s)).toEqual([["2025-04-01", "TO TRANSFER SHOP ONE", -10, 90, "open"], ["2025-04-02", "TO TRANSFER SHOP TWO", -20, 70, "ok"]]);
  });

  it("reads an overdraft that prints what is owed as a plain number", () => {
    const row = (y: number, d: string, out: string, into: string, b: string) => [at(d, 40, y), at("Entry", 100, y), ...(out ? [right(out, 400, y)] : []), ...(into ? [right(into, 460, y)] : []), right(b, 540, y)];
    const s = readStatement([[
      at("Date", 40, 700), at("Description", 100, 700), right("Debit", 400, 700), right("Credit", 460, 700), right("Balance", 540, 700),
      ...row(680, "01/02/2026", "100.00", "", "600.00"), ...row(665, "02/02/2026", "50.00", "", "650.00"), ...row(650, "20/02/2026", "", "200.00", "450.00"),
    ]], { today });
    expect(s.rows.map((r) => [r.amount, r.balance, r.check])).toEqual([[-100, -600, "open"], [-50, -650, "ok"], [200, -450, "ok"]]);
  });

  it("marks amounts that don't add up and leaves the rest alone", () => {
    const pages = indian();
    pages[0] = pages[0].map((p) => (p.str === "2,24,955.00" ? { ...p, str: "2,24,950.00" } : p));
    expect(readStatement(pages, { today }).rows.map((r) => r.check)).toEqual(["open", "wrong", "wrong", "ok"]);
  });

  it("says when day and month can't be told apart, and follows the visitor's choice", () => {
    const page = [at("01/02/2026", 40, 700), at("A", 100, 700), right("5.00", 400, 700), right("95.00", 500, 700), at("02/02/2026", 40, 680), at("B", 100, 680), right("5.00", 400, 680), right("90.00", 500, 680)];
    expect(readStatement([page], { today }).dateUnsure).toBe(true);
    expect(readStatement([page], { today, dateOrder: "mdy" })).toMatchObject({ dateUnsure: false, rows: [{ date: "2026-01-02" }, { date: "2026-02-02" }] });
  });

  it("finds nothing in a scan or a letter, and survives odd input", () => {
    expect(readStatement([[]], { today })).toMatchObject({ rows: [], hasText: false });
    expect(readStatement([[at("Dear customer, on 01/02/2026 we changed our terms.", 40, 700)]], { today })).toMatchObject({ rows: [], hasText: true });
    expect(readStatement([[{ str: "1.00", transform: [0, 0, 0, 0, NaN, 5], width: 0, height: 0 }]], { today }).rows).toEqual([]);
  });

  it("stays fast on 10,000 payments and on one endless line", () => {
    const pages = Array.from({ length: 200 }, (_, p) => Array.from({ length: 50 }, (_, i) => {
      const n = p * 50 + i;
      const y = 740 - i * 14;
      return [at("05/02/2026", 40, y), at(`SHOP ${n}`, 100, y), right("1.00", 400, y), right((20000 - n).toFixed(2), 500, y)];
    }).flat());
    const t = performance.now();
    const s = readStatement(pages, { today });
    readStatement([Array.from({ length: 40000 }, (_, i) => at("9.99 01/02", i * 60, 700))], { today });
    expect(performance.now() - t).toBeLessThan(8000);
    expect(s.rows).toHaveLength(10000);
    expect(s.rows.slice(1).every((r) => r.check === "ok" && r.amount === -1)).toBe(true);
  });
});

describe("bank statement tables", () => {
  const rows = readStatement(indian(), { today }).rows;
  it("saves two columns or one, and leaves out empty columns", () => {
    expect(statementTable(rows, "two").slice(0, 2)).toEqual([
      ["Date", "Description", "Reference", "Money out", "Money in", "Balance"],
      ["2026-04-01", "UPI-TEA STALL-TEA@BANK- 609112233445-PAYMENT", "0000609112233445", "45.00", "", "104955.00"],
    ]);
    const plain = rows.map((r) => ({ ...r, reference: "", balance: undefined, source: "April" }));
    expect(statementTable(plain, "one").slice(0, 2)).toEqual([["Date", "Description", "Amount", "Statement"], ["2026-04-01", "UPI-TEA STALL-TEA@BANK- 609112233445-PAYMENT", "-45.00", "April"]]);
  });
  it("keeps a formula hidden in the details as text", () => {
    expect(statementTable([{ ...rows[0], description: '=HYPERLINK("http://x")' }], "two")[1][1]).toBe('\'=HYPERLINK("http://x")');
  });
  it("writes real dates to Excel, and only when asked", () => {
    const sheet = (dates: boolean) => xlsxParts([{ name: "T", rows: [["Date"], ["2026-04-01"]] }], { header: true, dates })["xl/worksheets/sheet1.xml"];
    expect(sheet(true)).toContain('<c r="A2" s="2"><v>46113</v></c>');
    expect(sheetRows(sheet(true), [], new Set([2]))).toEqual([["Date"], ["2026-04-01"]]);
    expect(sheet(false)).toContain("2026-04-01");
  });
});
