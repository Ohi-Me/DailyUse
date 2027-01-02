"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { calculateEmi, validateEmi } from "@/engines/finance/emi";
import { Field, NativeSelect, Segmented, Stat } from "../parts/controls";

export default function Emi() {
  const [amount, setAmount] = useState("1000000");
  const [rate, setRate] = useState("8.5");
  const [tenure, setTenure] = useState("20");
  const [unit, setUnit] = useState<"years" | "months">("years");
  const [locale, setLocale] = useState<"en-IN" | "en-US">("en-IN");

  const input = {
    principal: Number(amount),
    annualRate: rate.trim() ? Number(rate) : Number.NaN,
    months: Math.round(Number(tenure) * (unit === "years" ? 12 : 1)),
  };
  const error = validateEmi(input);
  const result = error ? undefined : calculateEmi(input);
  const money = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Loan amount">{(id) => <Input id={id} type="number" min={0} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />}</Field>
        <Field label="Interest rate (% a year)">{(id) => <Input id={id} type="number" min={0} step="0.05" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />}</Field>
        <Field label="Tenure">
          {(id) => (
            <div className="flex gap-2">
              <Input id={id} type="number" min={1} inputMode="numeric" value={tenure} onChange={(e) => setTenure(e.target.value)} />
              <NativeSelect aria-label="Tenure unit" value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}>
                <option value="years">years</option>
                <option value="months">months</option>
              </NativeSelect>
            </div>
          )}
        </Field>
      </div>
      <Segmented
        label="Number style"
        value={locale}
        onChange={setLocale}
        options={[
          { value: "en-IN", label: "12,34,567" },
          { value: "en-US", label: "1,234,567" },
        ]}
      />
      {error && <p role="status" className="text-sm text-danger">{error}</p>}
      {result && (
        <>
          <dl className="grid gap-2 sm:grid-cols-3" aria-live="polite">
            <Stat label="Monthly EMI" value={money.format(result.emi)} large />
            <Stat label="Total interest" value={money.format(result.totalInterest)} />
            <Stat label="Total payment" value={money.format(result.totalPayment)} />
          </dl>
          <div className="max-h-96 overflow-auto rounded-lg border">
            <table className="w-full text-right text-sm tabular">
              <caption className="sr-only">Repayment schedule by year</caption>
              <thead className="sticky top-0 bg-muted">
                <tr>
                  {["Year", "Principal", "Interest", "Balance"].map((h) => (
                    <th key={h} scope="col" className="px-3 py-2 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.schedule.map((row) => (
                  <tr key={row.year} className="border-t">
                    <td className="px-3 py-1.5">{row.year}</td>
                    <td className="px-3 py-1.5">{money.format(row.principalPaid)}</td>
                    <td className="px-3 py-1.5">{money.format(row.interestPaid)}</td>
                    <td className="px-3 py-1.5">{money.format(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
