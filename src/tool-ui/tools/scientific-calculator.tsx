"use client";

import { Delete, History, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { calcEvaluate, ExprError } from "@/engines/calc/expr";
import { CopyButton } from "../parts/controls";
import { useStoredState } from "../parts/live";

interface Entry { expr: string; result: string }

/** Shows up to 12 significant digits, switching to e-notation for very large or small values. */
export function formatResult(v: number): string {
  if (!Number.isFinite(v)) return v > 0 ? "∞" : v < 0 ? "−∞" : "Error";
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e15 || a < 1e-9)) return v.toExponential(10).replace(/\.?0+e/, "e");
  return String(Number(v.toPrecision(12)));
}

type Key = { label: string; insert?: string; action?: "eq" | "ac" | "del" | "ans"; wide?: boolean; tone?: "op" | "fn" | "eq"; aria?: string };
const K = (label: string, insert = label, tone?: Key["tone"], aria?: string): Key => ({ label, insert, tone, aria });

const SCI: Key[] = [
  K("sin", "sin(", "fn"), K("cos", "cos(", "fn"), K("tan", "tan(", "fn"), K("(", "(", "fn"), K(")", ")", "fn"),
  K("sin⁻¹", "asin(", "fn", "inverse sine"), K("cos⁻¹", "acos(", "fn", "inverse cosine"), K("tan⁻¹", "atan(", "fn", "inverse tangent"), K("x²", "²", "fn", "square"), K("xʸ", "^", "fn", "power"),
  K("ln", "ln(", "fn"), K("log", "log(", "fn"), K("√", "√(", "fn", "square root"), K("∛", "cbrt(", "fn", "cube root"), K("n!", "!", "fn", "factorial"),
  K("π", "π", "fn", "pi"), K("e", "e", "fn"), K("eˣ", "exp(", "fn", "e to the power"), K("1/x", "1/(", "fn", "reciprocal"), K("|x|", "abs(", "fn", "absolute value"),
  K("nCr", "nCr(", "fn", "combinations"), K("nPr", "nPr(", "fn", "permutations"), K(",", ",", "fn", "comma"), K("mod", "%", "fn", "modulo"), K("EXP", "*10^", "fn", "times ten to the power"),
];
const BASIC: Key[] = [
  K("7"), K("8"), K("9"), { label: "⌫", action: "del", tone: "op", aria: "delete" }, { label: "AC", action: "ac", tone: "op", aria: "clear all" },
  K("4"), K("5"), K("6"), K("×", "×", "op", "times"), K("÷", "÷", "op", "divide"),
  K("1"), K("2"), K("3"), K("+", "+", "op", "plus"), K("−", "−", "op", "minus"),
  K("0"), K("."), K("%", "%", "op", "percent"), { label: "Ans", action: "ans", tone: "op", aria: "last answer" }, { label: "=", action: "eq", tone: "eq", aria: "equals" },
];

/** Scientific calculator: keypad and keyboard input, degree/radian modes, live preview, Ans and a saved history. */
export default function ScientificCalculator() {
  const [expr, setExpr] = useState("");
  const [deg, setDeg] = useStoredState<boolean>("scientific-deg", true);
  const [history, setHistory] = useStoredState<Entry[]>("scientific-history", [], [{ expr: "", result: "" }]);
  const [shown, setShown] = useState<{ result: string; error?: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const ans = useMemo(() => { const last = history[0]?.result; const n = last ? Number(last.replace("−", "-")) : 0; return Number.isFinite(n) ? n : 0; }, [history]);

  const preview = useMemo(() => {
    if (!expr.trim()) return "";
    try { return formatResult(calcEvaluate(expr, deg, ans)); } catch { return ""; }
  }, [expr, deg, ans]);

  const insert = (text: string) => {
    const el = input.current;
    const start = el?.selectionStart ?? expr.length, end = el?.selectionEnd ?? expr.length;
    const base = shown && !shown.error && /^[×÷+−^%²!]/.test(text) ? "Ans" : shown ? "" : null;
    const current = base !== null ? base : expr;
    const [s, e] = base !== null ? [current.length, current.length] : [start, end];
    const next = current.slice(0, s) + text + current.slice(e);
    setExpr(next); setShown(null);
    requestAnimationFrame(() => { el?.focus(); const p = s + text.length; el?.setSelectionRange(p, p); });
  };
  const equals = () => {
    if (!expr.trim()) return;
    try {
      const r = formatResult(calcEvaluate(expr, deg, ans));
      setShown({ result: r });
      setHistory((h) => [{ expr, result: r }, ...h.filter((x) => x.expr !== expr)].slice(0, 30));
    } catch (e) {
      setShown({ result: "", error: e instanceof ExprError ? e.message : "That can't be worked out." });
    }
  };
  const press = (k: Key) => {
    if (k.action === "eq") return equals();
    if (k.action === "ac") { setExpr(""); setShown(null); return; }
    if (k.action === "del") { setExpr((x) => x.slice(0, -1)); setShown(null); return; }
    if (k.action === "ans") return insert("Ans");
    insert(k.insert ?? k.label);
  };

  const keyClass = (k: Key) =>
    `h-11 rounded-lg text-base font-medium transition-colors ${k.tone === "eq" ? "bg-primary text-primary-foreground hover:bg-primary/90" : k.tone === "op" ? "bg-muted hover:bg-muted/70" : k.tone === "fn" ? "border bg-background text-sm hover:bg-muted" : "border bg-background hover:bg-muted"}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-3">
        <div className="rounded-2xl border bg-muted/40 p-4">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <div role="radiogroup" aria-label="Angle unit" className="flex gap-1">
              {[true, false].map((d) => (
                <button key={String(d)} type="button" role="radio" aria-checked={deg === d} onClick={() => setDeg(d)} className={`rounded px-2 py-0.5 font-semibold ${deg === d ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>
                  {d ? "DEG" : "RAD"}
                </button>
              ))}
            </div>
            <span>Type or tap · Enter = equals · Esc = clear</span>
          </div>
          <input
            ref={input} value={expr} aria-label="Expression" spellCheck={false} autoComplete="off" inputMode="decimal"
            onChange={(e) => { setExpr(e.target.value); setShown(null); }}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === "=") { e.preventDefault(); equals(); } else if (e.key === "Escape") { setExpr(""); setShown(null); } }}
            className="w-full bg-transparent text-right font-mono text-xl outline-none"
            placeholder="2 × sin(30) + √(16)"
          />
          <output aria-live="polite" aria-label="Result" className="mt-1 flex min-h-12 items-center justify-end gap-2 text-right font-mono text-4xl font-semibold tabular">
            {shown?.error ? <span className="text-base font-normal text-destructive">{shown.error}</span> : shown ? <>= {shown.result}<CopyButton text={shown.result} label="Copy result" /></> : <span className="text-2xl text-muted-foreground">{preview && `= ${preview}`}</span>}
          </output>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {SCI.map((k) => <button key={k.label} type="button" aria-label={k.aria} className={keyClass(k)} onMouseDown={(e) => e.preventDefault()} onClick={() => press(k)}>{k.label}</button>)}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {BASIC.map((k) => <button key={k.label} type="button" aria-label={k.aria} className={keyClass(k)} onMouseDown={(e) => e.preventDefault()} onClick={() => press(k)}>{k.label}</button>)}
        </div>
        <p className="text-xs text-muted-foreground">
          {deg ? "Degrees: sin(30) = 0.5." : "Radians: sin(π/6) = 0.5."} 50% means 50/100, so 200 × 15% = 30. “mod” gives the remainder. Brackets after a function are needed in degree mode.
        </p>
      </div>
      <aside className="space-y-2" aria-label="History">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold"><History className="size-4" aria-hidden="true" /> History</h2>
          {history.length > 0 && <Button variant="ghost" size="sm" onClick={() => setHistory([])}><Trash2 aria-hidden="true" /> Clear</Button>}
        </div>
        {history.length === 0 ? <p className="text-sm text-muted-foreground">Results you work out appear here and stay in this browser.</p> : (
          <ul className="max-h-[26rem] space-y-1 overflow-auto">
            {history.map((h, i) => (
              <li key={`${h.expr}-${i}`}>
                <button type="button" onClick={() => { setExpr(h.expr); setShown(null); input.current?.focus(); }} className="w-full rounded-md px-2 py-1.5 text-right hover:bg-muted">
                  <span className="block truncate font-mono text-xs text-muted-foreground">{h.expr}</span>
                  <span className="block font-mono text-sm font-semibold">= {h.result}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <Button variant="outline" size="sm" className="w-full" onClick={() => press({ label: "⌫", action: "del" })}><Delete aria-hidden="true" /> Delete last character</Button>
      </aside>
    </div>
  );
}
