/** Clock-time and calendar helpers: ISO weeks, leap years, durations and timesheets. Dates are UTC. */

export const isLeapYear = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function dayOfYear(d: Date): number {
  return Math.round((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86_400_000) + 1;
}

/** ISO 8601 week: weeks start on Monday; week 1 holds the year's first Thursday. */
export function isoWeek(d: Date): { year: number; week: number } {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const year = t.getUTCFullYear();
  return { year, week: Math.ceil(((t.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7) };
}

/** Monday of the given ISO week. */
export function isoWeekStart(year: number, week: number): Date {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const monday = new Date(jan4.getTime() - ((jan4.getUTCDay() || 7) - 1) * 86_400_000);
  return new Date(monday.getTime() + (week - 1) * 7 * 86_400_000);
}

export const isoWeeksInYear = (year: number) => isoWeek(new Date(Date.UTC(year, 11, 28))).week;

/** "9", "9:30", "09:30:15", "9.30 pm", "21:05" → seconds after midnight. */
export function parseClock(text: string): number | null {
  const m = /^\s*(\d{1,2})(?:[:.](\d{2}))?(?:[:.](\d{2}))?\s*([ap]\.?m\.?)?\s*$/i.exec(text);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  const s = Number(m[3] ?? 0);
  if (min > 59 || s > 59) return null;
  if (m[4]) {
    if (h < 1 || h > 12) return null;
    const pm = m[4].toLowerCase().startsWith("p");
    h = (h % 12) + (pm ? 12 : 0);
  } else if (h > 24 || (h === 24 && (min || s))) return null;
  return h * 3600 + min * 60 + s;
}

/** Duration from start to end; an end earlier than the start is taken as the next day. */
export function clockSpan(start: number, end: number): number {
  return end >= start ? end - start : end + 86_400 - start;
}

export function hms(seconds: number): string {
  const s = Math.round(Math.abs(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${seconds < 0 ? "-" : ""}${h}:${String(m).padStart(2, "0")}${r ? `:${String(r).padStart(2, "0")}` : ""}`;
}

/** "7:45" → 7.75. Accepts h, h:mm or h:mm:ss; returns null when it can't parse. */
export function hoursFromHm(text: string): number | null {
  const m = /^\s*(-)?(\d+)(?::(\d{1,2}))?(?::(\d{1,2}))?\s*$/.exec(text);
  if (!m || Number(m[3] ?? 0) > 59 || Number(m[4] ?? 0) > 59) return null;
  const v = Number(m[2]) + Number(m[3] ?? 0) / 60 + Number(m[4] ?? 0) / 3600;
  return m[1] ? -v : v;
}

export interface Shift {
  line: string;
  start: number;
  end: number;
  breakMin: number;
  worked: number;
}

/** Timesheet lines: "09:00-17:30", optionally followed by break minutes, e.g. "9am - 6pm 45". */
export function parseShifts(text: string): { shifts: Shift[]; bad: string[] } {
  const shifts: Shift[] = [];
  const bad: string[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const m = /^(.+?)\s*(?:-|–|to)\s*(.+?)(?:\s+(\d+)\s*(?:m|min|mins)?)?$/i.exec(line);
    const start = m ? parseClock(m[1]) : null;
    const end = m ? parseClock(m[2]) : null;
    if (!m || start === null || end === null) {
      bad.push(line);
      continue;
    }
    const breakMin = Number(m[3] ?? 0);
    const worked = Math.max(0, clockSpan(start, end) - breakMin * 60);
    shifts.push({ line, start, end, breakMin, worked });
  }
  return { shifts, bad };
}
