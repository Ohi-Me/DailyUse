/**
 * Calendar maths on plain dates ("YYYY-MM-DD"), done in UTC so daylight-saving changes
 * never shift a day. Time-zone conversion uses the browser's Intl time-zone database.
 */

const DAY = 86_400_000;
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function parseYmd(s: string | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? "");
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 ? d : null;
}

export function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function formatLong(d: Date): string {
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

/** Whole days from a to b (negative if b is earlier). */
export function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / DAY);
}

/** Calendar difference a → b (a ≤ b) in years, months and days. */
export function diffYmd(a: Date, b: Date) {
  // Whole months first: step forward from a (clamping to month ends), then count the days left.
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  let anchor = addToDate(a, months, "months");
  if (anchor > b) {
    months--;
    anchor = addToDate(a, months, "months");
  }
  return { years: Math.floor(months / 12), months: months % 12, days: daysBetween(anchor, b) };
}

export function age(birth: Date, on: Date) {
  if (on < birth) throw new Error("The date of birth is after the 'age on' date");
  const { years, months, days } = diffYmd(birth, on);
  const totalDays = daysBetween(birth, on);
  const bm = birth.getUTCMonth();
  const bd = birth.getUTCDate();
  const birthdayIn = (y: number) => new Date(Date.UTC(y, bm, Math.min(bd, daysInMonth(y, bm))));
  let next = birthdayIn(on.getUTCFullYear());
  if (next < on) next = birthdayIn(on.getUTCFullYear() + 1);
  return {
    years,
    months,
    days,
    totalMonths: years * 12 + months,
    totalWeeks: Math.floor(totalDays / 7),
    totalDays,
    nextBirthdayInDays: daysBetween(on, next) % 366,
    bornOn: WEEKDAYS[birth.getUTCDay()],
  };
}

/** Adds days, weeks, months or years. Month and year steps clamp to the month's last day (31 Jan + 1 month = 28/29 Feb). */
export function addToDate(d: Date, n: number, unit: "days" | "weeks" | "months" | "years"): Date {
  if (unit === "days") return new Date(d.getTime() + n * DAY);
  if (unit === "weeks") return new Date(d.getTime() + n * 7 * DAY);
  const months = unit === "months" ? n : n * 12;
  const total = d.getUTCFullYear() * 12 + d.getUTCMonth() + months;
  const y = Math.floor(total / 12);
  const m = total - y * 12;
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), daysInMonth(y, m))));
}

/** Moves n working days forward (or back), skipping weekend days and holidays. */
export function addWorkingDays(d: Date, n: number, weekend: readonly number[], holidays: ReadonlySet<string> = new Set()): Date {
  const step = n < 0 ? -1 : 1;
  let left = Math.abs(n);
  let cur = d;
  while (left > 0) {
    cur = new Date(cur.getTime() + step * DAY);
    if (!weekend.includes(cur.getUTCDay()) && !holidays.has(ymd(cur))) left--;
  }
  return cur;
}

/** Counts working days between two dates, both included. */
export function workingDays(a: Date, b: Date, weekend: readonly number[], holidays: ReadonlySet<string> = new Set()) {
  const [start, end] = a <= b ? [a, b] : [b, a];
  let working = 0;
  let weekendDays = 0;
  let holidayDays = 0;
  for (let t = start.getTime(); t <= end.getTime(); t += DAY) {
    const day = new Date(t);
    if (weekend.includes(day.getUTCDay())) weekendDays++;
    else if (holidays.has(ymd(day))) holidayDays++;
    else working++;
  }
  return { working, weekendDays, holidayDays, total: daysBetween(start, end) + 1 };
}

/** Parses holiday lists like "2026-01-26, 2026-08-15" (one per line or comma separated). */
export function parseHolidays(text: string): { dates: Set<string>; bad: string[] } {
  const dates = new Set<string>();
  const bad: string[] = [];
  for (const part of text.split(/[\s,;]+/).filter(Boolean)) {
    const d = parseYmd(part);
    if (d) dates.add(ymd(d));
    else bad.push(part);
  }
  return { dates, bad };
}

// ---------------------------------------------------------------- time zones

/** Offset of a zone from UTC at an instant, in milliseconds. */
export function zoneOffset(zone: string, at: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(at));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(at / 1000) * 1000;
}

/** Interprets a wall-clock time ("YYYY-MM-DDTHH:mm") in a zone and returns the UTC instant. */
export function wallTimeToUtc(local: string, zone: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return null;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  // Two passes settle the offset correctly around daylight-saving changes.
  let utc = guess - zoneOffset(zone, guess);
  utc = guess - zoneOffset(zone, utc);
  return utc;
}

export function formatInZone(at: number, zone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(at));
}

export function offsetLabel(zone: string, at: number): string {
  const mins = Math.round(zoneOffset(zone, at) / 60_000);
  const sign = mins < 0 ? "−" : "+";
  const abs = Math.abs(mins);
  return `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

export const TIME_ZONES = [
  ["Asia/Kolkata", "India (IST)"], ["UTC", "UTC"], ["Europe/London", "London"], ["Europe/Paris", "Paris, Berlin, Rome"],
  ["Europe/Moscow", "Moscow"], ["Asia/Dubai", "Dubai"], ["Asia/Riyadh", "Riyadh"], ["Asia/Karachi", "Karachi"],
  ["Asia/Kathmandu", "Kathmandu"], ["Asia/Dhaka", "Dhaka"], ["Asia/Jakarta", "Jakarta"], ["Asia/Singapore", "Singapore"],
  ["Asia/Hong_Kong", "Hong Kong"], ["Asia/Shanghai", "Beijing, Shanghai"], ["Asia/Seoul", "Seoul"], ["Asia/Tokyo", "Tokyo"],
  ["Australia/Perth", "Perth"], ["Australia/Sydney", "Sydney"], ["Pacific/Auckland", "Auckland"], ["Africa/Lagos", "Lagos"],
  ["Africa/Nairobi", "Nairobi"], ["Africa/Johannesburg", "Johannesburg"], ["America/Sao_Paulo", "São Paulo"],
  ["America/New_York", "New York, Toronto"], ["America/Chicago", "Chicago"], ["America/Denver", "Denver"],
  ["America/Los_Angeles", "Los Angeles, Vancouver"], ["America/Mexico_City", "Mexico City"],
] as const;
