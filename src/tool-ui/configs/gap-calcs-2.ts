/** Batch N11 (2026-12-22): housing, seller, fitness, home and date calculators. Merged by ./calculators.ts. */
import { num } from "../parts/fields";
import type { CalcConfig } from "../templates/calc-types";
import { addDaysU, addMonthsU, clock, dateF, flag, fmtDate, money, nstat, numF, payment, pctS, pos, r1, r2, seg, select, sipFv, todayU, toggle, txt, ymd } from "./gap-calcs";

const DAY = 86400000, RAD = Math.PI / 180;
const or0 = (s: string | undefined) => num(s) || 0;

/** Sunrise, solar noon and sunset in minutes after midnight at the given UTC offset; null times mean polar day or night. */
export function sunTimes(date: Date, lat: number, lon: number, tzHours: number): { rise: number | null; noon: number; set: number | null; polar?: "day" | "night" } {
  const n = Math.round(date.getTime() / DAY - 10957), j = n - lon / 360;
  const M = (357.5291 + 0.98560028 * j) * RAD, C = 1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M);
  const L = M + (C + 180 + 102.9372) * RAD, transit = 720 + (-lon / 360 + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L)) * 1440;
  const sinD = Math.sin(L) * Math.sin(23.4397 * RAD), cosD = Math.sqrt(1 - sinD * sinD);
  const cosH = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sinD) / (Math.cos(lat * RAD) * cosD), noon = transit + tzHours * 60;
  if (cosH < -1) return { rise: null, noon, set: null, polar: "day" };
  if (cosH > 1) return { rise: null, noon, set: null, polar: "night" };
  const half = (Math.acos(cosH) / RAD) * 4;
  return { rise: noon - half, noon, set: noon + half };
}

const SYNODIC = 29.530588853, NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const PHASES = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
/** Mean moon phase: age in days, lit share and the phase name. */
export function moonPhase(at: Date): { age: number; lit: number; name: string } {
  const age = ((((at.getTime() - NEW_MOON) / DAY) % SYNODIC) + SYNODIC) % SYNODIC;
  // The four main phases are moments, so they are named only within a day of the event.
  const quarter = (age / SYNODIC) * 4, near = (Math.abs(quarter - Math.round(quarter)) * SYNODIC) / 4;
  return { age, lit: (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2, name: PHASES[near < 1 ? (2 * Math.round(quarter)) % 8 : 2 * Math.floor(quarter) + 1] };
}

/** Tyre outer diameter in mm from a size such as 195/55 R16. */
export function tyreDiameter(size: string): number | null {
  const m = size.trim().match(/^(\d{3})\s*\/\s*(\d{2,3})\s*[-/ ]?\s*[A-Z]*\s*(\d{2}(?:\.5)?)$/i);
  return m ? +m[3] * 25.4 + (2 * +m[1] * +m[2]) / 100 : null;
}

const CITIES: Record<string, [string, number, number]> = {
  delhi: ["New Delhi", 28.6139, 77.209], mumbai: ["Mumbai", 19.076, 72.8777], kolkata: ["Kolkata", 22.5726, 88.3639], chennai: ["Chennai", 13.0827, 80.2707], bengaluru: ["Bengaluru", 12.9716, 77.5946], hyderabad: ["Hyderabad", 17.385, 78.4867],
  ahmedabad: ["Ahmedabad", 23.0225, 72.5714], pune: ["Pune", 18.5204, 73.8567], jaipur: ["Jaipur", 26.9124, 75.7873], lucknow: ["Lucknow", 26.8467, 80.9462], patna: ["Patna", 25.5941, 85.1376], guwahati: ["Guwahati", 26.1445, 91.7362], bhopal: ["Bhopal", 23.2599, 77.4126], srinagar: ["Srinagar", 34.0837, 74.7973],
};
const hms = (sec: number) => { const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`; };

export const CALC_CONFIGS_N11: Record<string, CalcConfig> = {
  "finance.rental-yield": {
    money: true,
    fields: [numF("price", "Property price", "6000000", { min: 0 }), numF("rent", "Monthly rent", "18000", { min: 0 }), numF("vac", "Empty months a year", "1", { min: 0, max: 12, step: "any" }), numF("cost", "Yearly costs (tax, society, repairs)", "30000", { min: 0 })],
    compute: (v) => {
      const p = num(v.price), rent = num(v.rent), got = rent * (12 - Math.min(12, or0(v.vac))) - or0(v.cost);
      if (!pos(p, rent)) return null;
      return { stats: [pctS("Net rental yield", r2((got / p) * 100), true), pctS("Gross yield", r2(((rent * 12) / p) * 100)), money("Income after costs, per year", got), ...(got > 0 ? [nstat("Years of rent to equal the price", r1(p / got))] : [])], note: "Homes in Indian cities often yield 2–4% a year; shops and offices more. Yield leaves out any rise in the property's price, income tax and loan interest." };
    },
  },
  "finance.home-buying-cost": {
    money: true,
    fields: [numF("price", "Agreed price", "6000000", { min: 0 }), numF("stamp", "Stamp duty", "6", { suffix: "%", min: 0, max: 20, step: "any" }), numF("reg", "Registration", "1", { suffix: "%", min: 0, max: 10, step: "any" }), select("gst", "GST", [["0", "None (ready to move, with completion certificate)"], ["5", "5% (under construction)"], ["1", "1% (affordable, under construction)"]]), numF("brok", "Brokerage", "1", { suffix: "%", min: 0, max: 10, step: "any" }), numF("other", "Interiors, moving and legal", "300000", { min: 0 }), numF("loan", "Home loan", "75", { suffix: "% of price", min: 0, max: 90, step: "any" })],
    compute: (v) => {
      const p = num(v.price);
      if (!pos(p)) return null;
      const part = (x: string | undefined) => (p * or0(x)) / 100, items: [string, number][] = [["Stamp duty", part(v.stamp)], ["Registration", part(v.reg)], ["GST", part(v.gst)], ["Brokerage", part(v.brok)], ["Interiors, moving, legal", or0(v.other)]];
      const extra = items.reduce((s, i) => s + i[1], 0), loan = part(v.loan);
      return { stats: [money("Money you need ready", p - loan + extra, true), money("Total cost of the home", p + extra), money("Extra over the price", extra, false, "warn"), pctS("Extra as a share", r1((extra / p) * 100)), money("Down payment", p - loan)], table: { caption: "Extra costs", head: ["Item", "Amount"], rows: items, fmt: ["text", "money"] }, note: "Stamp duty and registration differ by state, and many states charge women buyers less; some cap the registration fee. Banks lend 75–90% of the price and usually don't fund these extras." };
    },
  },
  "finance.education-loan": {
    money: true,
    fields: [numF("p", "Loan amount", "1500000", { min: 0 }), numF("r", "Interest rate", "10", { suffix: "% a year", min: 0, max: 40, step: "any" }), numF("course", "Course length", "24", { suffix: "months", min: 0 }), numF("grace", "Break after the course", "6", { suffix: "months", min: 0 }), numF("n", "Repayment", "120", { suffix: "months", min: 1, max: 240 }), toggle("pay", "Pay the interest while studying")],
    compute: (v) => {
      const [p, r, n] = [num(v.p), num(v.r), Math.round(num(v.n))], wait = or0(v.course) + or0(v.grace);
      if (!pos(p, n) || !(r >= 0)) return null;
      const during = (p * r * wait) / 1200, start = flag(v.pay) ? p : p + during, emi = payment(start, r, n), total = emi * n + (flag(v.pay) ? during : 0), other = flag(v.pay) ? payment(p + during, r, n) * n : payment(p, r, n) * n + during;
      return { stats: [money("EMI after studies", emi, true), money("Loan when EMIs start", start), money("Total interest", total - p, false, "warn"), money(flag(v.pay) ? "Saved by paying interest early" : "You'd save by paying interest while studying", Math.abs(total - other), false, "good"), ...(flag(v.pay) ? [money("Interest per month while studying", (p * r) / 1200)] : [])], note: "Assumes the full loan is given at the start and simple interest is charged during studies, as most banks do; loans released in parts cost less. Interest may be tax-deductible under section 80E in the old regime." };
    },
  },
  "finance.child-education-cost": {
    money: true,
    fields: [numF("cost", "Cost of the course today", "1500000", { min: 0 }), numF("age", "Child's age", "5", { min: 0, max: 25 }), numF("at", "Age when it starts", "18", { min: 1, max: 35 }), numF("inf", "Education inflation", "9", { suffix: "%", min: 0, max: 30, step: "any" }), numF("ret", "Return on investment", "11", { suffix: "%", min: 0, max: 30, step: "any" }), numF("have", "Already saved", "0", { min: 0 })],
    compute: (v) => {
      const c = num(v.cost), y = num(v.at) - num(v.age), r = or0(v.ret);
      if (!pos(c) || !Number.isFinite(y)) return null;
      if (y <= 0) return { error: "The starting age must be higher than the child's age." };
      const fut = c * (1 + or0(v.inf) / 100) ** y, grown = or0(v.have) * (1 + r / 100) ** y, need = Math.max(0, fut - grown);
      return { stats: [money("Monthly SIP needed", need / sipFv(1, r, Math.round(y * 12)), true), money("Course cost then", fut, false, "warn"), money("Your savings will grow to", grown), nstat("Years to save", y)], note: "Education costs have been rising faster than general inflation. Move the money to safer options two or three years before it's needed. Returns aren't guaranteed." };
    },
  },
  "finance.credit-utilization": {
    money: true,
    fields: [numF("limit", "Total limit of all cards", "200000", { min: 0 }), numF("used", "Total balance used", "85000", { min: 0 }), numF("goal", "Target", "30", { suffix: "%", min: 1, max: 100 })],
    compute: (v) => {
      const l = num(v.limit), u = num(v.used), g = num(v.goal) || 30;
      if (!pos(l) || !(u >= 0)) return null;
      const x = (u / l) * 100, pay = Math.max(0, u - (l * g) / 100);
      return { stats: [pctS("Credit utilisation", r1(x), true, x <= 30 ? "good" : x <= 50 ? "warn" : "bad"), money(`Pay before the bill to reach ${g}%`, pay), money("Or raise the limit to", Math.max(l, (u * 100) / g)), txt("Rating", x <= 10 ? "Excellent" : x <= 30 ? "Good" : x <= 50 ? "High" : "Very high")], note: "Staying under about 30% helps a CIBIL or other credit score. Card companies usually report the balance on the bill date, so pay part of it a few days before." };
    },
  },
  "finance.car-ownership-cost": {
    money: true,
    fields: [numF("price", "On-road price", "1000000", { min: 0 }), numF("yrs", "Years you'll keep it", "7", { min: 1, max: 30 }), numF("resale", "Resale value", "40", { suffix: "% of price", min: 0, max: 100 }), numF("km", "Kilometres a year", "10000", { min: 0 }), numF("kmpl", "Mileage", "16", { suffix: "km per litre", min: 0, step: "any" }), numF("fuel", "Fuel price per litre", "100", { min: 0, step: "any" }), numF("ins", "Insurance a year", "20000", { min: 0 }), numF("serv", "Service, tyres and repairs a year", "15000", { min: 0 }), numF("park", "Parking, tolls and cleaning a month", "1500", { min: 0 }), numF("cab", "Cab fare per km (to compare)", "20", { min: 0, step: "any" })],
    compute: (v) => {
      const [p, y, km, ml, f] = [num(v.price), num(v.yrs), num(v.km), num(v.kmpl), num(v.fuel)];
      if (!pos(p, y, km, ml, f)) return null;
      const parts: [string, number][] = [["Loss in value", (p * (1 - or0(v.resale) / 100)) / y], ["Fuel", (km / ml) * f], ["Insurance", or0(v.ins)], ["Service and repairs", or0(v.serv)], ["Parking, tolls, cleaning", or0(v.park) * 12]], yr = parts.reduce((s, x) => s + x[1], 0), cab = km * or0(v.cab);
      return { stats: [money("Real cost per month", yr / 12, true), money("Cost per km", yr / km), money("Over the years you keep it", yr * y), ...(cab > 0 ? [money(cab > yr ? "Cheaper than cabs by, a year" : "Cabs would be cheaper by, a year", Math.abs(cab - yr), false, cab > yr ? "good" as const : "warn" as const)] : [])], split: parts.map(([label, value]) => ({ label, value })), note: "Loan interest isn't included; add it with the EMI calculator. The loss in value is usually the biggest cost, and the easiest one to forget." };
    },
  },
  "business.online-seller-profit": {
    money: true,
    fields: [numF("sp", "Selling price (with GST)", "999", { min: 0 }), numF("gst", "GST on the product", "18", { suffix: "%", min: 0, max: 40 }), numF("cost", "Product cost (without GST)", "400", { min: 0 }), numF("com", "Marketplace commission", "12", { suffix: "%", min: 0, max: 60, step: "any" }), numF("fix", "Fixed and closing fee", "30", { min: 0 }), numF("ship", "Shipping per order", "70", { min: 0 }), numF("pack", "Packing and ads per order", "40", { min: 0 }), numF("ret", "Orders returned", "10", { suffix: "%", min: 0, max: 100 }), numF("rship", "Cost of each return", "120", { min: 0 })],
    compute: (v) => {
      const sp = num(v.sp), cost = num(v.cost), rr = Math.min(1, or0(v.ret) / 100);
      if (!pos(sp) || !(cost >= 0)) return null;
      const net = sp / (1 + or0(v.gst) / 100), com = (sp * or0(v.com)) / 100, fees = com + or0(v.fix) + or0(v.ship), kept = net - cost - fees - or0(v.pack), avg = kept * (1 - rr) - rr * (or0(v.rship) + or0(v.pack));
      return { stats: [money("Average profit per order", avg, true, avg > 0 ? "good" : "bad"), money("Profit on a kept order", kept), pctS("Margin on the price without GST", r1((avg / net) * 100)), money("Loss from returns, per order", kept - avg, false, "warn")], table: { caption: "One kept order", head: ["Item", "Amount"], rows: [["Price without GST", net], ["Product cost", -cost], ["Commission", -com], ["Fixed fee and shipping", -(or0(v.fix) + or0(v.ship))], ["Packing and ads", -or0(v.pack)]], fmt: ["text", "money"] }, note: "For GST-registered sellers: GST on fees and purchases is left out because it can be claimed back. Returned items are assumed to be sold again. Use the exact fees on your marketplace's rate card." };
    },
  },
  "business.reorder-point": {
    fields: [numF("sales", "Average sales a day", "12", { suffix: "units", min: 0, step: "any" }), numF("lead", "Days for a new order to arrive", "7", { min: 0, step: "any" }), numF("max", "Sales on your busiest day", "18", { suffix: "units", min: 0, step: "any" }), numF("late", "Longest delivery time", "10", { suffix: "days", min: 0, step: "any" }), numF("stock", "Stock now", "150", { min: 0 })],
    compute: (v) => {
      const s = num(v.sales), l = num(v.lead);
      if (!pos(s, l)) return null;
      const safety = Math.max(0, or0(v.max) * or0(v.late) - s * l), point = s * l + safety, st = or0(v.stock), left = st / s, wait = Math.floor((st - point) / s);
      return { stats: [nstat("Reorder when stock falls to", Math.ceil(point), true, "units"), nstat("Safety stock", Math.ceil(safety), false, "units"), nstat("Stock lasts", Math.floor(left), false, "days"), txt("Next order", wait <= 0 ? "Order now" : fmtDate(addDaysU(todayU(), wait)), false, wait <= 0 ? "bad" : "good")], note: "Safety stock = busiest day × longest delivery − average day × usual delivery. It protects you from a rush and a late delivery at the same time." };
    },
  },
  "business.engagement-rate": {
    fields: [numF("fol", "Followers", "12000", { min: 0 }), numF("posts", "Posts counted", "10", { min: 1 }), numF("likes", "Total likes", "4800", { min: 0 }), numF("com", "Total comments", "260", { min: 0 }), numF("share", "Total shares and saves", "340", { min: 0 }), numF("reach", "Total reach (optional)", "0", { min: 0 })],
    compute: (v) => {
      const f = num(v.fol), n = num(v.posts), all = or0(v.likes) + or0(v.com) + or0(v.share), reach = or0(v.reach);
      if (!pos(f, n)) return null;
      const e = (all / n / f) * 100;
      return { stats: [pctS("Engagement rate by followers", r2(e), true, e >= 3 ? "good" : e >= 1 ? undefined : "warn"), ...(reach ? [pctS("By reach", r2((all / reach) * 100))] : []), nstat("Interactions per post", Math.round(all / n)), txt("Level", e >= 6 ? "Very high" : e >= 3 ? "High" : e >= 1 ? "Average" : "Low")], note: "A rough guide for Instagram: 1–3% is average, and small accounts usually score higher than large ones. Brands look at this more than at followers." };
    },
  },
  "health.race-time-predictor": {
    fields: [select("d", "Distance you ran", [["5", "5 km"], ["10", "10 km"], ["21.0975", "Half marathon"], ["3", "3 km"], ["1.609344", "1 mile"], ["42.195", "Marathon"]]), numF("h", "Hours", "0", { min: 0, max: 12 }), numF("m", "Minutes", "28", { min: 0, max: 59 }), numF("s", "Seconds", "0", { min: 0, max: 59 })],
    compute: (v) => {
      const d = num(v.d), t = or0(v.h) * 3600 + or0(v.m) * 60 + or0(v.s);
      if (!pos(d, t)) return null;
      const at = (x: number) => t * (x / d) ** 1.06, list: [string, number][] = [["1 km", 1], ["3 km", 3], ["5 km", 5], ["10 km", 10], ["Half marathon", 21.0975], ["Marathon", 42.195]];
      return { stats: [txt("10 km", hms(at(10)), true), txt("Half marathon", hms(at(21.0975))), txt("Marathon", hms(at(42.195)))], table: { caption: "Predicted times", head: ["Race", "Time", "Pace per km"], rows: list.map(([n, x]) => [n, hms(at(x)), hms(at(x) / x)]) }, note: "Riegel's formula: time grows with distance to the power 1.06. It assumes you have trained for the longer distance, so first marathons are often slower." };
    },
  },
  "health.vo2-max": {
    fields: [seg("how", "Method", [["run", "12-minute run"], ["hr", "Resting heart rate"]]), numF("dist", "Distance in 12 minutes", "2200", { suffix: "m", min: 0, show: (v) => v.how !== "hr" }), numF("age", "Age", "28", { min: 10, max: 100, show: (v) => v.how === "hr" }), numF("rest", "Resting heart rate", "65", { suffix: "bpm", min: 25, max: 150, show: (v) => v.how === "hr" })],
    compute: (v) => {
      const hr = v.how === "hr", x = hr ? (15.3 * (220 - num(v.age))) / num(v.rest) : (num(v.dist) - 504.9) / 44.73;
      if (!Number.isFinite(x) || x <= 0) return hr ? null : { error: "Enter the distance you covered in 12 minutes, in metres (more than 505)." };
      return { stats: [nstat("Estimated VO₂ max", r1(x), true, "ml/kg/min"), txt("Rough level", x >= 52 ? "Excellent" : x >= 43 ? "Good" : x >= 34 ? "Average" : "Needs work")], note: `${hr ? "Uses 15.3 × maximum ÷ resting heart rate, with maximum = 220 − age." : "Cooper test: (metres − 504.9) ÷ 44.73."} The level is a guide for young adults; women and older people have lower typical values. Don't do an all-out run without a doctor's advice if you have a heart condition.` };
    },
  },
  "health.medicine-refill": {
    fields: [numF("have", "Tablets you have", "30", { min: 0 }), numF("dose", "Tablets each time", "1", { min: 0, step: "any" }), numF("times", "Times a day", "2", { min: 1, max: 12 }), dateF("start", "Counting from", "today"), numF("buf", "Order this many days before", "5", { min: 0 }), numF("pack", "Tablets in a strip", "10", { min: 1 }), numF("for", "Days of medicine to buy", "30", { min: 1 })],
    compute: (v) => {
      const d = num(v.dose) * num(v.times), have = num(v.have), start = ymd(v.start) ?? todayU();
      if (!pos(d) || !(have >= 0)) return null;
      const days = Math.floor(have / d + 1e-9), need = Math.ceil(or0(v.for) * d - 1e-9);
      return { stats: [txt("Last full day", days ? fmtDate(addDaysU(start, days - 1)) : "Not enough for one day", true), txt("Buy more by", fmtDate(addDaysU(start, Math.max(0, days - 1 - or0(v.buf))))), nstat("Full days left", days), txt("Next purchase", `${need} tablets, ${Math.ceil(need / Math.max(1, num(v.pack) || 1))} strips`)], note: "Follow your doctor's prescription, and never stop or change a dose to make tablets last longer." };
    },
  },
  "calculators.plaster": {
    fields: [numF("area", "Wall area", "50", { suffix: "m²", min: 0, step: "any" }), select("t", "Thickness", [["12", "12 mm (inside wall)"], ["15", "15 mm (rough side)"], ["20", "20 mm (outside wall)"], ["6", "6 mm (ceiling)"]]), select("mix", "Cement : sand", [["4", "1 : 4"], ["5", "1 : 5"], ["6", "1 : 6"], ["3", "1 : 3"]]), numF("waste", "Wastage", "10", { suffix: "%", min: 0, max: 50 })],
    compute: (v) => {
      const a = num(v.area), t = num(v.t), s = num(v.mix);
      if (!pos(a, t, s)) return null;
      const wet = (a * t) / 1000, dry = wet * 1.33 * (1 + or0(v.waste) / 100);
      return { stats: [nstat("Cement", r1((dry / (1 + s) * 1440) / 50), true, "bags of 50 kg"), nstat("Sand", r2((dry * s) / (1 + s)), false, "m³"), nstat("Sand in cubic feet", Math.round((dry * s) / (1 + s) * 35.3147), false, "cu ft"), nstat("Wet mortar", r2(wet), false, "m³")], note: "Adds 33% for dry volume. Uneven walls need more. 1 : 6 or 1 : 5 is common inside, 1 : 4 outside and on ceilings." };
    },
  },
  "calculators.wallpaper": {
    fields: [numF("per", "Total width of the walls", "14", { suffix: "m", min: 0, step: "any" }), numF("h", "Wall height", "2.8", { suffix: "m", min: 0, step: "any" }), numF("rw", "Roll width", "53", { suffix: "cm", min: 1, step: "any" }), numF("rl", "Roll length", "10", { suffix: "m", min: 1, step: "any" }), numF("rep", "Pattern repeat (0 = plain)", "0", { suffix: "cm", min: 0 }), numF("price", "Price per roll", "1500", { min: 0 })],
    money: true,
    compute: (v) => {
      const [w, h, rw, rl] = [num(v.per), num(v.h), num(v.rw) / 100, num(v.rl)], rep = or0(v.rep) / 100;
      if (!pos(w, h, rw, rl)) return null;
      const cut = rep ? Math.ceil((h + 0.1) / rep - 1e-9) * rep : h + 0.1, per = Math.floor(rl / cut + 1e-9), strips = Math.ceil(w / rw - 1e-9);
      if (per < 1) return { error: "One roll is shorter than a single strip at this height." };
      const rolls = Math.ceil(strips / per);
      return { stats: [nstat("Rolls to buy", rolls, true), nstat("Strips", strips), nstat("Strips from each roll", per), money("Cost", rolls * or0(v.price))], note: "Adds 10 cm to each strip for trimming. Doors and windows aren't taken off, which leaves a little spare. Buy all rolls from the same batch so the colour matches." };
    },
  },
  "calculators.potting-soil": {
    fields: [seg("shape", "Pot", [["round", "Round"], ["box", "Box or grow bag"]]), numF("d", "Width at the top", "12", { suffix: "inch", min: 0, step: "any" }), numF("w", "Second side", "12", { suffix: "inch", min: 0, step: "any", show: (v) => v.shape === "box" }), numF("h", "Height", "12", { suffix: "inch", min: 0, step: "any" }), numF("n", "Number of pots", "5", { min: 1 }), numF("bag", "Bag size", "20", { suffix: "litres", min: 1 })],
    compute: (v) => {
      const [d, h, n] = [num(v.d) * 2.54, num(v.h) * 2.54, num(v.n)], w = num(v.w) * 2.54;
      // Round pots taper: base about 70% of the top width. Filled to 90%.
      const cm3 = v.shape === "box" ? d * w * h : (Math.PI * h * (1 + 0.7 + 0.49) * (d / 2) ** 2) / 3;
      if (!pos(cm3, n)) return null;
      const l = (cm3 * 0.9) / 1000;
      return { stats: [nstat("Potting mix needed", r1(l * n), true, "litres"), nstat("Per pot", r1(l), false, "litres"), nstat("Bags", Math.ceil((l * n) / Math.max(1, num(v.bag) || 1)))], table: { caption: "Simple home mix", head: ["Part", "Litres"], rows: [["Cocopeat (40%)", r1(l * n * 0.4)], ["Compost or vermicompost (30%)", r1(l * n * 0.3)], ["Garden soil (30%)", r1(l * n * 0.3)]] }, note: "Round pots are taken as narrower at the base, and pots are filled to 90%. Use more sand or perlite for succulents." };
    },
  },
  "calculators.rainwater-harvesting": {
    fields: [numF("area", "Roof area", "100", { suffix: "m²", min: 0, step: "any" }), numF("rain", "Yearly rainfall", "800", { suffix: "mm", min: 0 }), select("c", "Roof", [["0.85", "Concrete or tiles"], ["0.9", "Metal sheet"], ["0.6", "Rough or sloping ground"]]), numF("use", "Household use a day", "540", { suffix: "litres", min: 1 })],
    compute: (v) => {
      const [a, r, c] = [num(v.area), num(v.rain), num(v.c)];
      if (!pos(a, r, c)) return null;
      const l = a * r * c, use = num(v.use);
      return { stats: [nstat("Water you can collect a year", Math.round(l), true, "litres"), ...(pos(use) ? [nstat("Covers", Math.round(l / use), false, "days of use")] : []), nstat("From one 20 mm shower", Math.round(a * 20 * c), false, "litres")], note: "1 mm of rain on 1 m² is 1 litre. Let the first few minutes of rain run off, and filter the water before storing. Use it for washing and plants, or to recharge a borewell." };
    },
  },
  "calculators.ev-charging": {
    money: true,
    fields: [numF("kwh", "Battery size", "30", { suffix: "kWh", min: 0, step: "any" }), numF("a", "Charge now", "20", { suffix: "%", min: 0, max: 100 }), numF("b", "Charge to", "80", { suffix: "%", min: 0, max: 100 }), select("kw", "Charger", [["3.3", "Home socket, 3.3 kW"], ["7.2", "Wall box, 7.2 kW"], ["25", "Public fast, 25 kW"], ["50", "Public fast, 50 kW"], ["0.75", "Scooter charger, 0.75 kW"]]), numF("rate", "Price per unit", "8", { min: 0, step: "any" }), numF("range", "Range on a full charge", "250", { suffix: "km", min: 0 })],
    compute: (v) => {
      const [k, a, b, kw] = [num(v.kwh), num(v.a), num(v.b), num(v.kw)];
      if (!pos(k, kw) || !(a >= 0)) return null;
      if (!(b > a) || b > 100) return { error: "The target charge must be higher than the charge now, and at most 100%." };
      const need = (k * (b - a)) / 100, units = need / 0.88, h = units / kw, cost = units * or0(v.rate), km = (or0(v.range) * (b - a)) / 100, m = Math.round(h * 60);
      return { stats: [txt("Charging time", m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`, true), money("Cost", cost), nstat("Units used", r1(units), false, "kWh"), ...(km > 0 ? [nstat("Range added", Math.round(km), false, "km"), money("Cost per km", cost / km)] : [])], note: "Includes about 12% charging loss. Fast charging slows down above 80%, so the last part takes longer than shown, and your car may accept less than the charger's maximum." };
    },
  },
  "calculators.power-bank": {
    fields: [numF("bank", "Power bank", "10000", { suffix: "mAh", min: 0 }), numF("phone", "Phone battery", "5000", { suffix: "mAh", min: 0 }), select("eff", "Efficiency", [["0.85", "Good (85%)"], ["0.75", "Average (75%)"], ["0.65", "Wireless or old (65%)"]])],
    compute: (v) => {
      const [b, p, e] = [num(v.bank), num(v.phone), num(v.eff)];
      if (!pos(b, p, e)) return null;
      const wh = (b * 3.7) / 1000;
      return { stats: [nstat("Full phone charges", r1((b * 3.7 * e) / (p * 3.85)), true), nstat("Energy", r1(wh), false, "Wh"), nstat("Real output at 5 V", Math.round((b * 3.7 * e) / 5), false, "mAh"), txt("In cabin baggage", wh <= 100 ? "Usually allowed" : wh <= 160 ? "Needs airline approval" : "Not allowed", false, wh <= 100 ? "good" : wh <= 160 ? "warn" : "bad")], note: "A 10,000 mAh power bank never gives 10,000 mAh to your phone: it is rated at 3.7 V and loses energy as heat. Airlines count watt-hours: up to 100 Wh is generally fine, and only in cabin baggage. Check your airline's rules." };
    },
  },
  "calculators.photo-print-size": {
    fields: [numF("w", "Image width", "4000", { suffix: "px", min: 1 }), numF("h", "Image height", "3000", { suffix: "px", min: 1 }), select("dpi", "Print quality", [["300", "300 DPI (photo quality)"], ["200", "200 DPI (good)"], ["150", "150 DPI (poster, seen from a distance)"]])],
    compute: (v) => {
      const [w, h, d] = [num(v.w), num(v.h), num(v.dpi)];
      if (!pos(w, h, d)) return null;
      const L = Math.max(w, h), S = Math.min(w, h), sizes: [string, number, number][] = [["Passport 3.5 × 4.5 cm", 1.77, 1.38], ["4 × 6 inch", 6, 4], ["5 × 7 inch", 7, 5], ["A5", 8.27, 5.83], ["8 × 10 inch", 10, 8], ["A4", 11.69, 8.27], ["12 × 18 inch", 18, 12], ["A3", 16.54, 11.69], ["24 × 36 inch", 36, 24]];
      return { stats: [txt("Largest sharp print", `${(w / d).toFixed(1)} × ${(h / d).toFixed(1)} inch`, true), txt("In centimetres", `${((w / d) * 2.54).toFixed(1)} × ${((h / d) * 2.54).toFixed(1)} cm`), nstat("Megapixels", r1((w * h) / 1e6))], table: { caption: "Will it print well?", head: ["Paper", "DPI you get", "Result"], rows: sizes.map(([n, a, b]) => { const q = Math.min(L / a, S / b); return [n, Math.round(q), q >= 300 ? "Excellent" : q >= 200 ? "Good" : q >= 150 ? "Fine from a distance" : "Blurry"]; }) }, note: "Enlarging a small photo in an editor adds pixels, not detail. WhatsApp shrinks photos, so ask for the original file before printing." };
    },
  },
  "calculators.tyre-size": {
    fields: [{ id: "a", label: "Current tyre", kind: "text", default: "185/65 R15", placeholder: "185/65 R15" }, { id: "b", label: "New tyre", kind: "text", default: "195/60 R15", placeholder: "195/60 R15" }, numF("sp", "Speedometer shows", "100", { suffix: "km/h", min: 1 })],
    compute: (v) => {
      const a = tyreDiameter(v.a ?? ""), b = tyreDiameter(v.b ?? "");
      if (!a || !b) return { error: "Write both sizes like 185/65 R15, as printed on the side of the tyre." };
      const diff = (b / a - 1) * 100;
      return { stats: [txt("Difference in height", `${diff >= 0 ? "+" : ""}${diff.toFixed(1)}%`, true, Math.abs(diff) <= 3 ? "good" : "bad"), nstat("Real speed", r1(or0(v.sp) * (b / a)), false, "km/h"), nstat("Current diameter", Math.round(a), false, "mm"), nstat("New diameter", Math.round(b), false, "mm"), nstat("Ground clearance change", r1((b - a) / 2), false, "mm")], note: "Keep the difference within 3%, so the speedometer, ABS and clearance stay right. Also check the rim width, load index and speed rating, and tell your insurer about a size change." };
    },
  },
  "date-time.retirement-date": {
    fields: [dateF("dob", "Date of birth", "1970-06-15"), numF("age", "Retirement age", "60", { min: 40, max: 80 }), select("rule", "Last working day", [["month", "End of the month (government rule)"], ["day", "The birthday itself"]])],
    compute: (v) => {
      const dob = ymd(v.dob), age = Math.round(num(v.age));
      if (!dob || !pos(age)) return null;
      const y = dob.getUTCFullYear() + age, m = dob.getUTCMonth(), d = dob.getUTCDate();
      // Born on the 1st: retires on the last day of the previous month.
      const at = v.rule === "day" ? new Date(Date.UTC(y, m, d)) : new Date(Date.UTC(y, d === 1 ? m : m + 1, 0)), left = Math.round((+at - +todayU()) / DAY);
      return { stats: [txt("Retirement date", fmtDate(at), true), txt(left >= 0 ? "Time left" : "Retired", left >= 0 ? `${Math.floor(left / 365.25)} years, ${Math.floor((left % 365.25) / 30.44)} months` : `${Math.floor(-left / 365.25)} years ago`), nstat(left >= 0 ? "Days left" : "Days since", Math.abs(left)), txt("Day of the week", at.toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" }))], note: "Central government employees retire on the last day of the month in which they turn 60; someone born on the 1st retires at the end of the month before. States, banks and private firms can use other ages." };
    },
  },
  "date-time.milestones": {
    fields: [dateF("start", "Start date (birth, wedding, first day)", "2024-01-01")],
    compute: (v) => {
      const s = ymd(v.start);
      if (!s) return null;
      const now = todayU(), days = Math.round((+now - +s) / DAY), list: [string, Date][] = [...[100, 500, 1000, 2000, 5000, 7500, 10000, 15000, 20000, 25000].map((n): [string, Date] => [`${n.toLocaleString("en-IN")} days`, addDaysU(s, n)]), ...[6, 100, 500, 1000].map((n): [string, Date] => [`${n.toLocaleString("en-IN")} months`, addMonthsU(s, n)]), ...[1000, 2000].map((n): [string, Date] => [`${n.toLocaleString("en-IN")} weeks`, addDaysU(s, n * 7)]), ["1 billion seconds", new Date(+s + 1e12)]];
      list.sort((a, b) => +a[1] - +b[1]);
      const next = list.find((x) => +x[1] >= +now);
      return { stats: [nstat(days >= 0 ? "Days so far" : "Days to go", Math.abs(days), true), ...(next ? [txt("Next milestone", `${next[0]} on ${fmtDate(next[1])}`, false, "good")] : [])], table: { caption: "Milestones", head: ["Milestone", "Date", "Status"], rows: list.map(([n, d]) => [n, fmtDate(d), +d < +now ? "Passed" : +d - +now < DAY ? "Today" : `in ${Math.round((+d - +now) / DAY).toLocaleString("en-IN")} days`]) }, note: "The start date counts as day 0. Nice for baby photos, anniversaries, and clean or smoke-free streaks." };
    },
  },
  "date-time.sunrise-sunset": {
    fields: [select("city", "City", [...Object.entries(CITIES).map(([k, c]): [string, string] => [k, c[0]]), ["custom", "Other place (latitude and longitude)"]]), numF("lat", "Latitude (south is minus)", "28.61", { min: -90, max: 90, step: "any", show: (v) => v.city === "custom" }), numF("lon", "Longitude (west is minus)", "77.21", { min: -180, max: 180, step: "any", show: (v) => v.city === "custom" }), numF("tz", "Hours ahead of UTC", "5.5", { min: -12, max: 14, step: "any", show: (v) => v.city === "custom" }), dateF("date", "Date", "today")],
    compute: (v) => {
      const own = v.city === "custom", c = CITIES[v.city] ?? CITIES.delhi, [lat, lon, tz] = own ? [num(v.lat), num(v.lon), num(v.tz)] : [c[1], c[2], 5.5], date = ymd(v.date) ?? todayU();
      if (![lat, lon, tz].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
      const s = sunTimes(date, lat, lon, tz);
      if (s.rise === null || s.set === null) return { stats: [txt("On this date", s.polar === "day" ? "The sun doesn't set" : "The sun doesn't rise", true)] };
      const len = Math.round(s.set - s.rise);
      return { stats: [txt("Sunrise", clock(s.rise), true), txt("Sunset", clock(s.set), true), txt("Day length", `${Math.floor(len / 60)} h ${len % 60} min`), txt("Solar noon", clock(s.noon)), txt("Golden hour (evening, about)", `${clock(s.set - 45)} – ${clock(s.set)}`)], table: { caption: "Coming weeks", head: ["Date", "Sunrise", "Sunset"], rows: Array.from({ length: 8 }, (_, i) => { const d = addDaysU(date, i * 7), t = sunTimes(d, lat, lon, tz); return [fmtDate(d), t.rise === null ? "none" : clock(t.rise), t.set === null ? "none" : clock(t.set)]; }) }, note: "Worked out on your device, accurate to a couple of minutes for a flat horizon. Hills and buildings change what you see. For places with daylight saving, enter the summer offset." };
    },
  },
  "date-time.moon-phase": {
    fields: [dateF("date", "Date", "today")],
    compute: (v) => {
      const noon = new Date(+(ymd(v.date) ?? todayU()) + DAY / 2), p = moonPhase(noon), to = (target: number) => (((target - p.age) % SYNODIC) + SYNODIC) % SYNODIC;
      return { stats: [txt("Moon phase", p.name, true), pctS("Lit up", Math.round(p.lit * 100)), txt("Next full moon (Purnima), about", fmtDate(new Date(+noon + to(SYNODIC / 2) * DAY))), txt("Next new moon (Amavasya), about", fmtDate(new Date(+noon + to(0) * DAY))), nstat("Moon's age", r1(p.age), false, "days")], note: "Uses the moon's average cycle of 29.53 days, so dates can be off by up to a day. For festivals and fasts, follow a panchang, which uses exact tithi timings for your city." };
    },
  },
};
