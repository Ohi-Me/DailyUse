/** Everyday shopping and business maths. */

/** GST added on top of a price, or taken out of a GST-inclusive price. */
export function gst(amount: number, ratePct: number, mode: "add" | "remove") {
  const base = mode === "add" ? amount : (amount * 100) / (100 + ratePct);
  const tax = (base * ratePct) / 100;
  return { base, tax, total: base + tax, half: tax / 2 };
}

/** A discount, optionally followed by a second discount on the reduced price. */
export function discount(price: number, pct: number, extraPct = 0) {
  const final = price * (1 - pct / 100) * (1 - extraPct / 100);
  return { final, saved: price - final, effectivePct: price ? ((price - final) / price) * 100 : 0 };
}

export function tip(bill: number, pct: number, people: number, roundUp = false) {
  const tipAmount = (bill * pct) / 100;
  const total = bill + tipAmount;
  let perPerson = total / people;
  if (roundUp) perPerson = Math.ceil(perPerson);
  return { tip: tipAmount, total, perPerson };
}

/** Profit from cost and selling price. Margin is on price; markup is on cost. */
export function margin(cost: number, price: number) {
  const profit = price - cost;
  return {
    profit,
    marginPct: price ? (profit / price) * 100 : Number.NaN,
    markupPct: cost ? (profit / cost) * 100 : Number.NaN,
  };
}
