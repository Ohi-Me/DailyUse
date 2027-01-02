"use client";

import { ArrowLeftRight, Download } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { KeepButton } from "@/components/site/keep-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toCsv, xlsxParts } from "@/engines/document/office";
import { readStatement, statementTable, type DateOrder, type SheetRow, type StatementKind } from "@/engines/finance/statement";
import type { TextPiece } from "@/engines/pdf/text";
import { isAbortError, throwIfAborted, ToolError } from "@/engines/types";
import { baseName, downloadBlob } from "@/lib/files";
import { CopyButton, ErrorNote, Field, NativeSelect, Segmented, Stat } from "../parts/controls";
import { describeError } from "../parts/errors";
import { Dropzone, FileList, type PickedFile } from "../parts/files";

const TOOL = "data.bank-statement-to-csv";
const SHORT = 60;
const cash = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const show = (n?: number) => (n === undefined ? "–" : cash.format(n));
const plural = (n: number, one: string) => `${n.toLocaleString()} ${one}${n === 1 ? "" : "s"}`;
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

type Row = SheetRow & { key: string };

export default function BankStatement() {
  const [files, setFiles] = useState<PickedFile[]>([]);
  /** The text of every statement read so far, by file key. Kept only while the page is open. */
  const [texts, setTexts] = useState<Record<string, TextPiece[][]>>({});
  const [locked, setLocked] = useState<{ name: string; wrong: boolean }>();
  const [password, setPassword] = useState("");
  const passwords = useRef<string[]>([]);
  const [dateOrder, setDateOrder] = useState<"auto" | DateOrder>("auto");
  const [kind, setKind] = useState<"auto" | StatementKind>("auto");
  const [style, setStyle] = useState<"two" | "one">("two");
  const [swapped, setSwapped] = useState<Record<string, boolean>>({});
  const [all, setAll] = useState(false);
  const [error, setError] = useState<{ message: string; hint?: string }>();
  const [progress, setProgress] = useState<string>();
  const abort = useRef<AbortController>(null);
  const busy = progress !== undefined;
  const done = files.length > 0 && files.every((f) => texts[f.key]);

  function change(next: PickedFile[]) {
    setFiles(next);
    setTexts((t) => Object.fromEntries(next.flatMap((f) => (t[f.key] ? [[f.key, t[f.key]]] : []))));
    setLocked(undefined);
    setError(undefined);
    setAll(false);
  }

  async function run(extra?: string) {
    if (extra) passwords.current = [extra, ...passwords.current.filter((p) => p !== extra)];
    const controller = new AbortController();
    abort.current = controller;
    setError(undefined);
    setLocked(undefined);
    setProgress("Starting…");
    try {
      const { closePdf, eachPage, loadPdf, pagePieces, PasswordError } = await import("@/engines/pdf/render");
      for (const { key, file } of files) {
        if (texts[key]) continue;
        const name = `“${file.name}”`;
        let doc: Awaited<ReturnType<typeof loadPdf>> | undefined;
        for (const p of [undefined, ...passwords.current]) {
          throwIfAborted(controller.signal);
          try {
            doc = await loadPdf(file, name, p);
            break;
          } catch (e) {
            if (!(e instanceof PasswordError)) throw e;
          }
        }
        if (!doc) {
          setLocked({ name: file.name, wrong: !!extra });
          return;
        }
        try {
          const pages = await eachPage(doc, Array.from({ length: doc.numPages }, (_, i) => i + 1), controller.signal, (s) => setProgress(files.length > 1 ? `${file.name}: ${s}` : s), pagePieces);
          if (!pages.some((p) => p.some((t) => t.str.trim()))) throw new ToolError(`${name} is a scan, so it has no text to read`, "Download the statement as a PDF from your bank's website or app instead.");
          setTexts((t) => ({ ...t, [key]: pages }));
        } finally {
          await closePdf(doc);
        }
      }
      setPassword("");
    } catch (e) {
      if (!isAbortError(e)) setError(describeError(e));
    } finally {
      setProgress(undefined);
    }
  }

  const statements = useMemo(() => {
    if (!done) return [];
    const today = localDay();
    return files
      .map(({ key, file }) => ({
        key, name: file.name,
        ...readStatement(texts[key], { today, dateOrder: dateOrder === "auto" ? undefined : dateOrder, kind: kind === "auto" ? undefined : kind }),
      }))
      .sort((a, b) => (a.rows[0]?.date ?? "").localeCompare(b.rows[0]?.date ?? ""));
  }, [done, files, texts, dateOrder, kind]);

  const rows = useMemo(
    () => statements.flatMap((s): Row[] => s.rows.map((r, i) => {
      const key = `${s.key}-${i}`;
      return { ...r, key, amount: swapped[key] ? -r.amount : r.amount, source: statements.length > 1 ? baseName(s.name) : undefined };
    })),
    [statements, swapped],
  );
  const table = useMemo(() => statementTable(rows, style), [rows, style]);
  const csv = useMemo(() => new Blob([`\ufeff${toCsv(table)}`], { type: "text/csv;charset=utf-8" }), [table]);

  const name = files.length === 1 ? baseName(files[0].file.name) : "statements";
  const sum = (sign: number) => rows.reduce((t, r) => (Math.sign(r.amount) === sign ? t + Math.abs(r.amount) : t), 0);
  const markOf = (r: Row) => (swapped[r.key] ? "" : r.check === "wrong" ? "Doesn't add up with the balance" : r.check === "guess" ? "In or out is a guess" : "");
  const marked = rows.filter(markOf).length;
  const checked = rows.filter((r) => r.check === "ok").length;
  const skipped = statements.reduce((t, s) => t + s.skipped, 0);
  const empty = statements.filter((s) => !s.rows.length);
  const hasBalance = rows.some((r) => r.balance !== undefined);
  const hasRef = rows.some((r) => r.reference);
  const shown = all ? rows : rows.slice(0, SHORT);

  async function excel() {
    try {
      const { zipSync, strToU8 } = await import("fflate");
      const parts = xlsxParts([{ name: "Transactions", rows: table }], { header: true, dates: true });
      const zip = zipSync(Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, strToU8(v)])));
      downloadBlob(new Blob([zip as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${name}.xlsx`);
    } catch (e) {
      setError(describeError(e));
    }
  }

  return (
    <div className="space-y-5">
      <div inert={busy}>
        <Dropzone accept={["pdf"]} maxSizeMB={50} label="Choose statement PDFs" onFiles={(f) => change([...files, ...f])} />
      </div>
      <FileList files={files} onChange={change} disabled={busy} />

      {locked && (
        <form
          className="space-y-3 rounded-xl border bg-brand-soft/40 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (password) void run(password);
          }}
        >
          <Field
            label={`Password for ${locked.name}`}
            hint="Banks often use your birth date, customer number or part of your name. The email with the statement usually says which. The password stays on this page and is never saved or sent."
          >
            {(id) => (
              <Input id={id} type="password" autoComplete="off" autoFocus className="max-w-xs" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={locked.wrong} />
            )}
          </Field>
          {locked.wrong && <p role="alert" className="text-sm text-danger">That password didn&apos;t open it. Check capital letters and try again.</p>}
          <Button type="submit" disabled={!password || busy}>Open statement</Button>
        </form>
      )}

      {!done && !locked && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="lg" onClick={() => run()} disabled={busy || !files.length}>Read statement</Button>
          {busy && <Button variant="outline" size="lg" onClick={() => abort.current?.abort()}>Cancel</Button>}
          <p role="status" className="text-sm text-muted-foreground">{progress ?? (files.length ? "" : "Add a statement to start.")}</p>
        </div>
      )}
      <ErrorNote {...error} />

      {done && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Field label="Statement type">
              {(id) => (
                <NativeSelect id={id} value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); setSwapped({}); }}>
                  <option value="auto">Detect{kind === "auto" && statements[0] ? ` (${statements[0].kind === "card" ? "credit card" : "bank account"})` : ""}</option>
                  <option value="bank">Bank account</option>
                  <option value="card">Credit card</option>
                </NativeSelect>
              )}
            </Field>
            <Field label="Dates are written">
              {(id) => (
                <NativeSelect id={id} value={dateOrder} onChange={(e) => { setDateOrder(e.target.value as typeof dateOrder); setSwapped({}); }}>
                  <option value="auto">Detect{dateOrder === "auto" && statements[0] ? ` (${statements[0].dateOrder === "mdy" ? "month first" : "day first"})` : ""}</option>
                  <option value="dmy">Day first (31/12)</option>
                  <option value="mdy">Month first (12/31)</option>
                </NativeSelect>
              )}
            </Field>
            <Segmented label="Amount columns" value={style} onChange={setStyle} options={[{ value: "two", label: "Money out and in" }, { value: "one", label: "One amount, + or −" }]} />
          </div>

          {empty.length > 0 && (
            <ErrorNote
              message={`No payments found in ${empty.map((s) => `“${s.name}”`).join(", ")}`}
              hint="The tool needs lines with a date and an amount. If this is a statement, its layout is one the tool can't read yet."
            />
          )}

          {rows.length > 0 && (
            <>
              <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                <Stat label="Money in" value={show(sum(1))} />
                <Stat label="Money out" value={show(sum(-1))} />
                {statements.length === 1 && hasBalance ? (
                  <>
                    <Stat label="Opening balance" value={show(statements[0].opening)} />
                    <Stat label="Closing balance" value={show(statements[0].closing)} />
                  </>
                ) : (
                  <Stat label="Payments" value={rows.length.toLocaleString()} />
                )}
              </dl>

              <div role="status" className={cn("space-y-1 rounded-lg px-3 py-2 text-sm", marked || !checked ? "bg-muted" : "bg-success-soft text-success")}>
                <p className="font-medium">
                  {checked
                    ? `${checked === rows.length ? `All ${plural(checked, "payment")}` : `${checked.toLocaleString()} of ${plural(rows.length, "payment")}`} agree with the running balance.`
                    : `Found ${plural(rows.length, "payment")}. There was no running balance to check them against, so compare the totals with your statement.`}
                </p>
                {checked > 0 && marked === 0 && checked < rows.length && (
                  <p>{rows.length - checked === 1 ? "The other one has" : "The others have"} no balance on both sides to compare with, which is normal for the first line.</p>
                )}
                {marked > 0 && <p>{plural(marked, "line")} to look at. If money in and out are the wrong way round, swap them with the arrows.</p>}
                {statements.some((s) => s.dateUnsure) && <p>Nothing here shows whether the day or the month comes first. Check one date and change it above if needed.</p>}
                {skipped > 0 && <p>{plural(skipped, "dated line")} had no amount and {skipped === 1 ? "was" : "were"} left out.</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button size="lg" onClick={() => downloadBlob(csv, `${name}.csv`)}><Download aria-hidden="true" /> Download CSV</Button>
                <Button size="lg" variant="outline" onClick={excel}><Download aria-hidden="true" /> Download Excel</Button>
                <CopyButton text={toCsv(table, "\t")} label="Copy table" />
                <KeepButton key={`${name}-${rows.length}`} name={`${name}.csv`} blob={csv} tool={TOOL} />
              </div>

              <div className="max-h-[36rem] overflow-auto rounded-xl border" tabIndex={0} role="region" aria-label="Payments found">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 z-10 bg-muted text-left text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">Date</th>
                      <th scope="col" className="px-3 sm:min-w-48 py-2 font-medium">Description</th>
                      {hasRef && <th scope="col" className="hidden px-3 py-2 font-medium sm:table-cell">Reference</th>}
                      {style === "two" ? (
                        <>
                          <th scope="col" className="hidden px-3 py-2 text-right font-medium sm:table-cell">Money out</th>
                          <th scope="col" className="hidden px-3 py-2 text-right font-medium sm:table-cell">Money in</th>
                        </>
                      ) : <th scope="col" className="hidden px-3 py-2 text-right font-medium sm:table-cell">Amount</th>}
                      {hasBalance && <th scope="col" className="hidden px-3 py-2 text-right font-medium sm:table-cell">Balance</th>}
                      <th scope="col" className="px-2 py-2"><span className="sr-only">Swap</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {shown.map((r) => {
                      const mark = markOf(r);
                      return (
                        <tr key={r.key} className={cn("align-top", mark && "bg-danger-soft/60")}>
                          <td className="px-3 py-2 whitespace-nowrap tabular">{r.date}</td>
                          <td className="px-3 py-2 [overflow-wrap:anywhere]">
                            {r.description || "–"}
                            {/* On a phone the amount columns would be out of sight, so they stand under the details. */}
                            <span className="mt-0.5 flex flex-wrap justify-between gap-x-3 tabular sm:hidden">
                              <span className={cn("font-medium", r.amount > 0 && "text-success")}>{r.amount > 0 ? "+" : "−"}{show(Math.abs(r.amount))}</span>
                              {r.balance !== undefined && <span className="text-muted-foreground">Balance {show(r.balance)}</span>}
                            </span>
                            {r.source && <span className="block text-xs text-muted-foreground">{r.source}</span>}
                            {mark && <span className="block text-xs font-medium text-danger">{mark}</span>}
                          </td>
                          {hasRef && <td className="hidden px-3 py-2 text-xs text-muted-foreground [overflow-wrap:anywhere] sm:table-cell">{r.reference}</td>}
                          {style === "two" ? (
                            <>
                              <td className="hidden px-3 py-2 text-right whitespace-nowrap sm:table-cell tabular">{r.amount < 0 ? show(-r.amount) : ""}</td>
                              <td className="hidden px-3 py-2 text-right whitespace-nowrap sm:table-cell text-success tabular">{r.amount < 0 ? "" : show(r.amount)}</td>
                            </>
                          ) : <td className={cn("hidden px-3 py-2 text-right whitespace-nowrap sm:table-cell tabular", r.amount > 0 && "text-success")}>{show(r.amount)}</td>}
                          {hasBalance && <td className="hidden px-3 py-2 text-right whitespace-nowrap sm:table-cell tabular">{r.balance === undefined ? "" : show(r.balance)}</td>}
                          <td className="px-2 py-1">
                            {(r.check !== "ok" || swapped[r.key]) && (
                              <Button size="icon-sm" variant="ghost" aria-label={`Swap money in and out: ${r.date} ${show(Math.abs(r.amount))}`} onClick={() => setSwapped((s) => ({ ...s, [r.key]: !s[r.key] }))}>
                                <ArrowLeftRight />
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {rows.length > SHORT && !all && <Button variant="outline" onClick={() => setAll(true)}>Show all {rows.length.toLocaleString()} payments</Button>}
              <p className="text-sm text-muted-foreground">Compare the totals with your statement before you use the sheet for tax or accounts.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
