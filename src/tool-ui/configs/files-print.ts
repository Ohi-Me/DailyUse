/**
 * Printable and calendar-file generators on the shared file template (typed input only): printable calendars,
 * .ics events and ruled/graph/dot paper. Output is print HTML (Save as PDF) or a file, all made in the browser.
 */
import { ToolError } from "@/engines/types";
import { num, type FieldDef } from "../parts/fields";
import type { FileToolConfig } from "../templates/file-types";
import { fColor, fNum, fSelect, fSeg, fText, fToggle, showIf } from "./files-pdf";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const fArea = (id: string, label: string, def: string, placeholder: string, rows = 4): FieldDef => ({ id, label, kind: "textarea", default: def, placeholder, rows });
const PAGE = fSeg("page", "Paper", [["A4", "A4"], ["letter", "US Letter"], ["A5", "A5"], ["legal", "Legal"]]);
const ORIENT = fSeg("orient", "Orientation", [["portrait", "Portrait"], ["landscape", "Landscape"]]);
const PAGE_MM: Record<string, [number, number]> = { A4: [210, 297], letter: [215.9, 279.4], A5: [148, 210], legal: [215.9, 355.6] };

const shell = (title: string, page: string, orient: string, margin: number, css: string, body: string) =>
  `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page { size: ${page} ${orient}; margin: ${margin}mm; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #111; }
@media screen { body { padding: 16px; background: #f4f4f5; } .sheet { background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.15); margin: 0 auto 16px; } }
.sheet { break-after: page; box-sizing: border-box; }
.sheet:last-child { break-after: auto; }
${css}</style></head><body>${body}</body></html>`;

/** Weekday names in the user's locale, starting Monday (1) or Sunday (0). */
function weekdays(start: number, style: "short" | "narrow") {
  const f = new Intl.DateTimeFormat(undefined, { weekday: style, timeZone: "UTC" });
  // 2023-01-01 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => f.format(Date.UTC(2023, 0, 1 + ((start + i) % 7))));
}

/** Weeks of a month as rows of 7 day numbers (null = outside the month). */
export function monthGrid(year: number, month: number, weekStart: 0 | 1): (number | null)[][] {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = (first - weekStart + 7) % 7;
  const cells: (number | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, r) => cells.slice(r * 7, r * 7 + 7));
}

/** RFC 5545 text escaping and 75-octet line folding. */
export function icsEscape(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}
export function icsFold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "", len = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (len + n > (out.length ? 74 : 75)) { out.push(cur); cur = ""; len = 0; }
    cur += ch;
    len += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}
const icsUtc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export const FILE_CONFIGS_PRINT: Record<string, FileToolConfig> = {
  "date-time.printable-calendar": {
    accept: [], action: "Make calendar", inputLabel: "",
    fields: [
      fNum("year", "Year", "2026", { min: 1600, max: 3000, step: 1 }),
      fSelect("month", "Month", [["all", "Whole year (12 pages)"], ["year1", "Whole year on one page"], ...Array.from({ length: 12 }, (_, i) => [String(i), new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2023, i, 1))] as [string, string])]),
      fSeg("start", "Week starts on", [["1", "Monday"], ["0", "Sunday"]]),
      PAGE, ORIENT,
      fToggle("weekends", "Shade weekends", "true"),
      fToggle("weeknums", "Show ISO week numbers"),
      fColor("accent", "Accent colour", "#4f46e5"),
      fArea("events", "Dates to mark (optional)", "", "2026-01-26 Republic Day\n2026-03-04 Holi\n12-25 Christmas (every year)", 4),
    ],
    hint: "Opens a print preview: choose “Save as PDF” to keep a copy. Month and day names follow your browser language.",
    run: async (_f, v) => {
      const year = Math.round(num(v.year));
      if (!(year >= 1600 && year <= 3000)) throw new ToolError("Enter a year between 1600 and 3000");
      const ws = (v.start === "0" ? 0 : 1) as 0 | 1;
      const accent = /^#[0-9a-f]{6}$/i.test(v.accent) ? v.accent : "#4f46e5";
      const marks = new Map<string, string[]>();
      for (const line of (v.events ?? "").split(/\r?\n/)) {
        const m = line.trim().match(/^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})\s+(.+)$/);
        if (!m || (m[1] && Number(m[1]) !== year)) continue;
        const k = `${Number(m[2]) - 1}-${Number(m[3])}`;
        marks.set(k, [...(marks.get(k) ?? []), m[4].slice(0, 40)]);
      }
      const isoWeek = (y: number, mo: number, d: number) => {
        const t = new Date(Date.UTC(y, mo, d));
        const day = t.getUTCDay() || 7;
        t.setUTCDate(t.getUTCDate() + 4 - day);
        return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
      };
      const monthName = (mo: number) => new Intl.DateTimeFormat(undefined, { month: "long" }).format(new Date(year, mo, 1));
      const table = (mo: number, compact: boolean) => {
        const head = `${v.weeknums === "true" ? "<th class=wk>Wk</th>" : ""}${weekdays(ws, compact ? "narrow" : "short").map((n) => `<th>${esc(n)}</th>`).join("")}`;
        const rows = monthGrid(year, mo, ws).map((week) => {
          const firstDay = week.find((d) => d != null)!;
          const wk = v.weeknums === "true" ? `<td class=wk>${isoWeek(year, mo, firstDay)}</td>` : "";
          return `<tr>${wk}${week.map((d, i) => {
            if (d == null) return "<td class=out></td>";
            const dow = (ws + i) % 7;
            const ev = marks.get(`${mo}-${d}`);
            const cls = [v.weekends === "true" && (dow === 0 || dow === 6) ? "we" : "", ev ? "ev" : ""].join(" ").trim();
            return `<td${cls ? ` class="${cls}"` : ""}><span class=n>${d}</span>${!compact && ev ? ev.map((e) => `<span class=e>${esc(e)}</span>`).join("") : ""}</td>`;
          }).join("")}</tr>`;
        }).join("");
        return `<table class="${compact ? "mini" : "big"}"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
      };
      const css = `.sheet { padding: 0; } h1 { font-size: 28pt; margin: 0 0 6mm; color: ${accent}; font-weight: 700; } h1 small { color: #555; font-weight: 400; font-size: .6em; margin-left: .3em; }
@media screen { .sheet { padding: 12mm; max-width: 280mm; } }
table { border-collapse: collapse; width: 100%; table-layout: fixed; }
th { font-size: 10pt; text-transform: uppercase; letter-spacing: .05em; color: #555; padding: 2mm 0; }
.big td { border: 1px solid #ccc; vertical-align: top; height: 24mm; padding: 1.5mm; font-size: 9pt; }
.big .n { font-size: 13pt; font-weight: 600; display: block; }
.e { display: block; font-size: 7.5pt; color: ${accent}; line-height: 1.2; margin-top: 1mm; }
td.we { background: #f3f4f6; } td.out { background: #fafafa; } .ev .n { color: ${accent}; }
.wk { width: 8mm; font-size: 8pt; color: #888; text-align: center; border: none !important; }
.year { display: grid; grid-template-columns: repeat(${v.orient === "landscape" ? 4 : 3}, 1fr); gap: 6mm 8mm; }
.year h2 { font-size: 12pt; margin: 0 0 1mm; color: ${accent}; }
.mini td, .mini th { text-align: center; font-size: 8pt; padding: .6mm 0; } .mini th { font-size: 7pt; } .mini td.ev .n { font-weight: 700; text-decoration: underline; }`;
      const sheets = v.month === "year1"
        ? `<div class=sheet><h1>${year}</h1><div class=year>${Array.from({ length: 12 }, (_, mo) => `<section><h2>${esc(monthName(mo))}</h2>${table(mo, true)}</section>`).join("")}</div></div>`
        : (v.month === "all" ? Array.from({ length: 12 }, (_, i) => i) : [Number(v.month) || 0]).map((mo) => `<div class=sheet><h1>${esc(monthName(mo))} <small>${year}</small></h1>${table(mo, false)}</div>`).join("");
      return { printHtml: shell(`Calendar ${year}`, v.page || "A4", v.orient === "landscape" ? "landscape" : "portrait", 12, css, sheets), stats: [{ label: "Pages", value: v.month === "all" ? "12" : "1" }] };
    },
  },
  "date-time.ics-event-generator": {
    accept: [], action: "Create event file", inputLabel: "",
    fields: [
      fText("title", "Event title", "", "Team meeting"),
      fText("date", "Date", "", "2026-06-30", "YYYY-MM-DD"),
      fToggle("allDay", "All-day event"),
      showIf(fText("time", "Start time", "10:00", "14:30", "24-hour HH:MM, in your local time"), (v) => v.allDay !== "true"),
      showIf(fNum("dur", "Length", "60", { min: 5, max: 10080, step: 5, suffix: "min" }), (v) => v.allDay !== "true"),
      showIf(fNum("days", "Number of days", "1", { min: 1, max: 366, step: 1 }), (v) => v.allDay === "true"),
      fText("location", "Location (optional)", "", "Office, video link or address"),
      fArea("desc", "Description (optional)", "", "Agenda, notes or a link"),
      fSelect("alarm", "Reminder", [["10", "10 minutes before"], ["none", "No reminder"], ["30", "30 minutes before"], ["60", "1 hour before"], ["1440", "1 day before"]]),
      fSelect("repeat", "Repeat", [["none", "Does not repeat"], ["DAILY", "Daily"], ["WEEKLY", "Weekly"], ["MONTHLY", "Monthly"], ["YEARLY", "Yearly (birthdays, anniversaries)"]]),
      showIf(fNum("count", "Number of times", "10", { min: 2, max: 999, step: 1 }), (v) => v.repeat !== "none" && v.repeat !== "YEARLY"),
    ],
    hint: "Opens in Google Calendar, Outlook, Apple Calendar and others: open the .ics file or import it.",
    run: async (_f, v) => {
      const title = (v.title ?? "").trim();
      if (!title) throw new ToolError("Give the event a title");
      const dm = (v.date ?? "").trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (!dm) throw new ToolError("Enter the date as YYYY-MM-DD");
      const [y, mo, d] = [Number(dm[1]), Number(dm[2]), Number(dm[3])];
      const day = new Date(y, mo - 1, d);
      if (day.getMonth() !== mo - 1 || day.getDate() !== d) throw new ToolError("That date doesn't exist");
      const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DailyUse//ICS Event Generator//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT", `UID:${crypto.randomUUID()}@dailyuse`, `DTSTAMP:${icsUtc(new Date())}`];
      let when: string;
      if (v.allDay === "true") {
        const n = Math.min(366, Math.max(1, Math.round(num(v.days) || 1)));
        const ymd = (t: Date) => `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, "0")}${String(t.getDate()).padStart(2, "0")}`;
        lines.push(`DTSTART;VALUE=DATE:${ymd(day)}`, `DTEND;VALUE=DATE:${ymd(new Date(y, mo - 1, d + n))}`);
        when = `${day.toDateString()}${n > 1 ? ` for ${n} days` : ""} (all day)`;
      } else {
        const tm = (v.time ?? "").trim().match(/^(\d{1,2})[:.](\d{2})$/);
        if (!tm || Number(tm[1]) > 23 || Number(tm[2]) > 59) throw new ToolError("Enter the start time as HH:MM, e.g. 14:30");
        const start = new Date(y, mo - 1, d, Number(tm[1]), Number(tm[2]));
        const mins = Math.min(10080, Math.max(5, Math.round(num(v.dur) || 60)));
        // Stored in UTC so every calendar shows it at the right local time.
        lines.push(`DTSTART:${icsUtc(start)}`, `DTEND:${icsUtc(new Date(start.getTime() + mins * 60_000))}`);
        when = `${start.toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}, ${mins} min`;
      }
      lines.push(`SUMMARY:${icsEscape(title)}`);
      if (v.location?.trim()) lines.push(`LOCATION:${icsEscape(v.location.trim())}`);
      if (v.desc?.trim()) lines.push(`DESCRIPTION:${icsEscape(v.desc.trim())}`);
      if (v.repeat && v.repeat !== "none") lines.push(`RRULE:FREQ=${v.repeat}${v.repeat !== "YEARLY" ? `;COUNT=${Math.min(999, Math.max(2, Math.round(num(v.count) || 10)))}` : ""}`);
      if (v.alarm && v.alarm !== "none") lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEscape(title)}`, `TRIGGER:-PT${v.alarm}M`, "END:VALARM");
      lines.push("END:VEVENT", "END:VCALENDAR");
      const ics = lines.map(icsFold).join("\r\n") + "\r\n";
      const name = title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 50) || "event";
      return { files: [{ name: `${name}.ics`, blob: new Blob([ics], { type: "text/calendar;charset=utf-8" }) }], text: ics, textName: `${name}.ics`, stats: [{ label: "When", value: when }] };
    },
  },
  "productivity.printable-paper": {
    accept: [], action: "Make paper", inputLabel: "",
    fields: [
      fSelect("kind", "Paper type", [["lined", "Lined (ruled)"], ["graph", "Graph / squared"], ["dot", "Dot grid"], ["handwriting", "Handwriting practice (3-line)"], ["isometric", "Isometric dots"], ["music", "Music staff"], ["cornell", "Cornell notes"]]),
      showIf(fNum("gap", "Line spacing", "8", { min: 3, max: 20, step: 0.5, suffix: "mm" }), (v) => v.kind === "lined" || v.kind === "cornell" || v.kind === "handwriting"),
      showIf(fNum("cell", "Grid size", "5", { min: 2, max: 20, step: 0.5, suffix: "mm" }), (v) => v.kind === "graph" || v.kind === "dot" || v.kind === "isometric"),
      showIf(fToggle("major", "Bold line every 1 cm", "true"), (v) => v.kind === "graph"),
      showIf(fToggle("margin", "Red margin line", "true"), (v) => v.kind === "lined"),
      PAGE, ORIENT,
      fColor("color", "Line colour", "#9ca3af"),
      fNum("pages", "Pages", "1", { min: 1, max: 50, step: 1 }),
      fText("header", "Header text (optional)", "", "Name · Date"),
    ],
    hint: "Print at 100% scale (not “fit to page”) so the spacing is exact.",
    run: async (_f, v) => {
      const page = v.page || "A4";
      const [pw0, ph0] = PAGE_MM[page] ?? PAGE_MM.A4;
      const [pw, ph] = v.orient === "landscape" ? [ph0, pw0] : [pw0, ph0];
      const m = 10, W = pw - 2 * m, H = ph - 2 * m - (v.header?.trim() ? 8 : 0) - 1;
      const col = /^#[0-9a-f]{6}$/i.test(v.color) ? v.color : "#9ca3af";
      const parts: string[] = [];
      const line = (x1: number, y1: number, x2: number, y2: number, w = 0.2, c = col) => parts.push(`<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="${c}" stroke-width="${w}"/>`);
      const dot = (x: number, y: number, r = 0.35) => parts.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${col}"/>`);
      const gap = Math.min(20, Math.max(3, num(v.gap) || 8));
      const cell = Math.min(20, Math.max(2, num(v.cell) || 5));
      switch (v.kind) {
        case "graph": {
          const nx = Math.floor(W / cell), ny = Math.floor(H / cell);
          const per = Math.max(1, Math.round(10 / cell));
          for (let i = 0; i <= nx; i++) line(i * cell, 0, i * cell, ny * cell, v.major === "true" && i % per === 0 ? 0.35 : 0.12);
          for (let j = 0; j <= ny; j++) line(0, j * cell, nx * cell, j * cell, v.major === "true" && j % per === 0 ? 0.35 : 0.12);
          break;
        }
        case "dot":
          for (let x = 0; x <= W + 0.01; x += cell) for (let y = 0; y <= H + 0.01; y += cell) dot(x, y);
          break;
        case "isometric": {
          const dy = (cell * Math.sqrt(3)) / 2;
          for (let r = 0, y = 0; y <= H + 0.01; r++, y += dy) for (let x = r % 2 ? cell / 2 : 0; x <= W + 0.01; x += cell) dot(x, y);
          break;
        }
        case "handwriting":
          for (let y = gap; y + gap * 2 <= H; y += gap * 3.2) {
            line(0, y, W, y, 0.25);
            line(0, y + gap, W, y + gap, 0.15, "#cbd5e1");
            line(0, y + gap * 2, W, y + gap * 2, 0.35);
          }
          break;
        case "music":
          for (let y = 6; y + 8 <= H; y += 20) for (let k = 0; k < 5; k++) line(0, y + k * 2, W, y + k * 2, 0.2, "#444");
          break;
        case "cornell": {
          const cue = W * 0.3, sum = H * 0.2;
          line(cue, 0, cue, H - sum, 0.4);
          line(0, H - sum, W, H - sum, 0.4);
          for (let y = gap; y < H - sum; y += gap) line(cue + 2, y, W, y);
          break;
        }
        default:
          for (let y = gap * 2; y <= H; y += gap) line(0, y, W, y);
          if (v.margin === "true") line(20, 0, 20, H, 0.3, "#ef4444");
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">${parts.join("")}</svg>`;
      const pages = Math.min(50, Math.max(1, Math.round(num(v.pages) || 1)));
      const header = v.header?.trim() ? `<div class=hd>${esc(v.header.trim())}</div>` : "";
      const css = `.sheet { width: ${pw}mm; height: ${ph}mm; padding: ${m}mm; overflow: hidden; } .hd { height: 8mm; font-size: 10pt; color: #555; } svg { display: block; }`;
      return { printHtml: shell("Printable paper", page, v.orient === "landscape" ? "landscape" : "portrait", 0, css, Array.from({ length: pages }, () => `<div class=sheet>${header}${svg}</div>`).join("")), stats: [{ label: "Pages", value: String(pages) }, { label: "Paper", value: `${page} ${v.orient === "landscape" ? "landscape" : "portrait"}` }] };
    },
  },
};
