/** Weekly class / study timetable: slot building, colours, printable HTML and CSV. */
export interface Period {
  /** "09:00–09:45" or any label. */
  time: string;
  /** Set for a break row that spans every day. */
  breakLabel?: string;
}
export interface Timetable {
  title: string;
  days: string[];
  periods: Period[];
  /** cells[period][day] */
  cells: string[][];
}

export const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PALETTE = ["#dbeafe", "#dcfce7", "#fef3c7", "#fce7f3", "#ede9fe", "#cffafe", "#ffedd5", "#e2e8f0", "#fee2e2", "#ecfccb"];

const toMin = (s: string) => { const m = s.match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : NaN; };
const hm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Period rows from a start time; a break follows period `breakAfter` when breakMinutes > 0. */
export function buildPeriods(o: { start: string; count: number; minutes: number; breakAfter: number; breakMinutes: number }): Period[] {
  let t = toMin(o.start);
  if (Number.isNaN(t)) t = 540;
  const count = Math.min(14, Math.max(1, Math.round(o.count) || 1)), len = Math.min(240, Math.max(5, Math.round(o.minutes) || 45));
  const out: Period[] = [];
  for (let i = 1; i <= count; i++) {
    out.push({ time: `${hm(t)}–${hm(t + len)}` });
    t += len;
    if (o.breakMinutes > 0 && i === o.breakAfter && i < count) { out.push({ time: `${hm(t)}–${hm(t + o.breakMinutes)}`, breakLabel: "Break" }); t += o.breakMinutes; }
  }
  return out;
}

/** Keeps typed subjects when the days or periods change: lessons are matched by their order, breaks stay empty. */
export function resizeCells(old: Timetable, days: string[], periods: Period[]): string[][] {
  const lessons = old.periods.flatMap((p, i) => (p.breakLabel ? [] : [old.cells[i] ?? []]));
  let n = 0;
  return periods.map((p) => {
    if (p.breakLabel) return days.map(() => "");
    const row = lessons[n++] ?? [];
    return days.map((d) => row[old.days.indexOf(d)] ?? "");
  });
}

const subjectKey = (cell: string) => cell.split("\n")[0].trim().toLowerCase();

/** A steady colour per subject (first line of the cell), in order of appearance. */
export function subjectColours(cells: string[][]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of cells.flat()) { const k = subjectKey(c); if (k && !Object.hasOwn(out, k)) out[k] = PALETTE[Object.keys(out).length % PALETTE.length]; }
  return out;
}
export const cellColour = (colours: Record<string, string>, cell: string): string | undefined => colours[subjectKey(cell)];

/** Lessons per week for each subject, most frequent first. */
export function subjectCounts(cells: string[][]): [string, number][] {
  const m = new Map<string, [string, number]>();
  for (const c of cells.flat()) { const k = subjectKey(c); if (!k) continue; const e = m.get(k) ?? [c.split("\n")[0].trim(), 0]; e[1]++; m.set(k, e); }
  return [...m.values()].sort((a, b) => b[1] - a[1]);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function timetableHtml(t: Timetable): string {
  const colours = subjectColours(t.cells);
  const rows = t.periods.map((p, i) => p.breakLabel
    ? `<tr class="b"><th>${esc(p.time)}</th><td colspan="${t.days.length}">${esc(p.breakLabel)}</td></tr>`
    : `<tr><th>${esc(p.time)}</th>${t.days.map((_, d) => { const c = t.cells[i]?.[d] ?? "", bg = cellColour(colours, c); return `<td${bg ? ` style="background:${bg}"` : ""}>${esc(c).replace(/\n/g, "<br>")}</td>`; }).join("")}</tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(t.title || "Timetable")}</title><style>@page{size:A4 landscape;margin:12mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:11pt/1.35 system-ui,sans-serif;color:#111}h1{font-size:17pt;margin:0 0 8mm;text-align:center}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #888;padding:2.5mm 1.5mm;text-align:center;overflow-wrap:anywhere}thead th{background:#eee}tbody th{font-size:9pt;font-weight:600}.b td{background:#f4f4f4;color:#555;letter-spacing:.2em;padding:1mm}tr{break-inside:avoid}</style></head><body><h1>${esc(t.title || "Timetable")}</h1><table><thead><tr><th>Time</th>${t.days.map((d) => `<th>${esc(d)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></body></html>`;
}

export function timetableCsv(t: Timetable): string {
  // A leading = + - @ would run as a formula in a spreadsheet.
  const q = (s: string) => { const v = /^[=+\-@]/.test(s) ? `'${s}` : s; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  return [["Time", ...t.days], ...t.periods.map((p, i) => [p.time, ...t.days.map((_, d) => p.breakLabel ?? t.cells[i]?.[d] ?? "")])].map((r) => r.map(q).join(",")).join("\r\n");
}
