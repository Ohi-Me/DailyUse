/**
 * Reads the transactions out of a bank or card statement, from the positioned text pdf.js finds on each page.
 * No bank is known by name: the reader looks for a table heading (date, details, money out, money in, balance), falls
 * back to the shape of the lines when there is none, and then uses the running balance to check every amount and its sign.
 */
import type { TextPiece } from "../pdf/text";

export interface StatementRow {
  /** YYYY-MM-DD. */
  date: string;
  description: string;
  reference: string;
  /** Money in is above zero, money out is below. */
  amount: number;
  balance?: number;
  /** ok: the running balance agrees. wrong: it doesn't. guess: nothing on the page says in or out. open: nothing to check against. */
  check: "ok" | "wrong" | "guess" | "open";
  page: number;
}

export type DateOrder = "dmy" | "mdy";
export type StatementKind = "bank" | "card";

export interface Statement {
  /** Oldest first. */
  rows: StatementRow[];
  opening?: number;
  closing?: number;
  dateOrder: DateOrder;
  /** True when no date on the statement shows which number is the day. */
  dateUnsure: boolean;
  kind: StatementKind;
  /** Dated lines that held no amount and were left out. */
  skipped: number;
  /** False for a scan: pages without any text. */
  hasText: boolean;
}

export interface StatementOptions {
  dateOrder?: DateOrder;
  kind?: StatementKind;
  /** YYYY-MM-DD, used for the year when the statement never prints one. */
  today: string;
}

interface Word {
  text: string;
  x0: number;
  x1: number;
  /** Written in one go with the word before it, one space apart. */
  tied?: boolean;
}
interface Line { y: number; h: number; words: Word[] }
interface Money { value: number; sign: -1 | 0 | 1; exact: boolean; marked: boolean }
interface RawDate { a: number; b: number; y?: number; named: boolean; used: number }
type Role = "date" | "details" | "ref" | "debit" | "credit" | "amount" | "balance";
interface Column { role: Role; x0: number; x1: number }
interface Entry {
  page: number;
  date: RawDate;
  text: string[];
  ref: string[];
  money: { role?: Role; m: Money }[];
  /** Left edge of the details, to tell wrapped details from a wrapped date. */
  left?: number;
  /** Left edge of the first amount. */
  right?: number;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DAY_MONTH = new RegExp(`^(\\d{1,2})(?:st|nd|rd|th)?[ ./-]?${MONTH}(?:[ ./,'-]*(\\d{4}|\\d{2}))?[ ./,-]*$`, "i");
const MONTH_DAY = new RegExp(`^${MONTH}[ .-]*(\\d{1,2})(?:st|nd|rd|th)?(?:[, -]+(\\d{4}))?,?$`, "i");
const OPENING = /^(opening balance|balance (b\/?f\b|brought forward|forward)|brought forward|b\/f\b|previous balance|start(ing)? balance)/i;
const CLOSING = /^(closing balance|balance (c\/?f\b|carried forward)|carried forward|c\/f\b|end(ing)? balance)/i;
const STOP = /^((sub|grand)?\s*-?totals?\b|page\s*(no)?[\s.:]*\d|\d+\s*(of|\/)\s*\d+$|(statement|account) summary|summary\b|\*|-{3,}|end of statement|this is a (computer|system)|(continued|generated|printed) (on|by|over)|legends?\b|note\s*:|important\b|disclaimer|registered office)/i;
const DIRECTION = /^\(?(dr|cr|debit|credit)\)?\.?$/i;
const CURRENCY = /^(₹|rs\.?|inr|[$£€])$/i;

const least = (n: number[]) => n.reduce((a, b) => Math.min(a, b), Infinity);
const most = (n: number[]) => n.reduce((a, b) => Math.max(a, b), -Infinity);

/** Groups pieces into lines and splits them into words, each with its own left and right edge. */
export function wordLines(pieces: TextPiece[]): Line[] {
  const items = pieces
    .filter((p) => p.str.trim())
    .map((p) => ({ str: p.str, x: p.transform[4], y: p.transform[5], w: p.width, h: Math.abs(p.height) || Math.abs(p.transform[3]) || 10 }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const groups: (typeof items)[] = [];
  for (const it of items) {
    const g = groups[groups.length - 1];
    if (g && Math.abs(g[0].y - it.y) <= Math.max(g[0].h, it.h) * 0.4) g.push(it);
    else groups.push([it]);
  }
  return groups.map((g) => {
    g.sort((a, b) => a.x - b.x);
    const words: Word[] = [];
    let glue = false;
    for (const it of g) {
      const per = it.w / it.str.length;
      for (const m of it.str.matchAll(/\S+/g)) {
        const word = { text: m[0], x0: it.x + m.index * per, x1: it.x + (m.index + m[0].length) * per, tied: m.index > 1 && /\S/.test(it.str[m.index - 2]) };
        const last = words[words.length - 1];
        if (last && glue && m.index === 0 && word.x0 - last.x1 < it.h * 0.12) {
          last.text += word.text;
          last.x1 = word.x1;
        } else words.push(word);
      }
      glue = !/\s$/.test(it.str);
    }
    return { y: g[0].y, h: most(g.map((i) => i.h)), words };
  });
}

/** "1,23,456.50 Cr", "(45.00)", "₹500" or "1.234,56-" as a number with its sign; undefined for anything else. */
export function parseMoney(raw: string): Money | undefined {
  if (raw.length > 32) return undefined;
  const bare = raw.replace(/₹|rs\.?|inr|usd|eur|gbp|aed|[$£€¥]/gi, "");
  const m = bare.match(/^(\()?([-+−–])?(\d[\d.,]*)([-+−–])?(\))?\(?(cr|dr|c|d)?\)?\.?$/i);
  if (!m) return undefined;
  let digits = m[3].replace(/[.,]$/, "");
  let exact: boolean;
  if (/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d{1,2})?$|^\d+\.\d{2}$/.test(digits)) {
    exact = digits.includes(".");
    digits = digits.replace(/,/g, "");
  } else if (/^\d{1,3}(\.\d{3})*,\d{2}$|^\d+,\d{2}$/.test(digits)) {
    exact = true;
    digits = digits.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,10}$/.test(digits)) exact = false;
  else return undefined;
  const marks = (m[2] ?? "") + (m[4] ?? "");
  const minus = (!!m[1] && !!m[5] && !m[6]) || /[-−–]/.test(marks) || /^d/i.test(m[6] ?? "");
  const plus = /\+/.test(marks) || /^c/i.test(m[6] ?? "");
  return { value: Number(digits), sign: minus ? -1 : plus ? 1 : 0, exact, marked: bare !== raw };
}

const monthOf = (s: string) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1;
function valid(d: RawDate): RawDate | undefined {
  if (d.a < 1 || d.b < 1 || d.a > 31 || d.b > 31 || Math.min(d.a, d.b) > 12 || (d.named && d.b > 12)) return undefined;
  return d.y !== undefined && (d.y < 1970 || d.y > 2099) ? undefined : d;
}

/** A date starting at word i, over one to four words. The day and month of numeric dates are settled later. */
function parseDate(words: Word[], i: number): RawDate | undefined {
  const year = (s?: string) => (s === undefined ? undefined : s.length === 2 ? 2000 + Number(s) : Number(s));
  for (let n = Math.min(4, words.length - i); n > 0; n--) {
    const text = words.slice(i, i + n).map((w) => w.text).join(" ");
    if (text.length > 24) continue;
    let m = text.match(/^(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2}),?$/);
    if (m) return valid({ a: Number(m[1]), b: Number(m[3]), y: year(m[4]), named: false, used: n });
    m = text.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/);
    if (m) return valid({ a: Number(m[3]), b: Number(m[2]), y: Number(m[1]), named: true, used: n });
    m = text.match(/^(\d{1,2})[/-](\d{1,2})[/-]?$/);
    if (m) return valid({ a: Number(m[1]), b: Number(m[2]), named: false, used: n });
    m = text.match(DAY_MONTH);
    if (m) return valid({ a: Number(m[1]), b: monthOf(m[2]), y: year(m[3]), named: true, used: n });
    m = text.match(MONTH_DAY);
    if (m) return valid({ a: Number(m[2]), b: monthOf(m[1]), y: year(m[3]), named: true, used: n });
  }
  return undefined;
}

/** The date a line starts with, after a serial number if there is one. */
function leadingDate(words: Word[]): { date: RawDate; at: number; next: number } | undefined {
  for (let i = 0; i < Math.min(2, words.length); i++) {
    const date = parseDate(words, i);
    if (date) return { date, at: i, next: i + date.used };
    if (!/^\d{1,5}[.)]?$/.test(words[i].text)) return undefined;
  }
  return undefined;
}

function roleOf(phrase: string): Role | undefined {
  const p = phrase.toLowerCase();
  if (/\bdate\b|\bdt\b/.test(p)) return "date";
  if (/\bref\b|reference|\bchq\b|cheque|\butr\b|transaction id|instrument/.test(p)) return "ref";
  if (/\bbalance\b/.test(p)) return "balance";
  const out = /debit|withdraw|(paid|money) out|\bdr\b|\bspent\b/.test(p);
  const into = /credit|deposit|(paid|money) in\b|\bcr\b/.test(p);
  if (out && into) return "amount";
  if (out) return "debit";
  if (into) return "credit";
  if (/\bamount\b|\bamt\b/.test(p)) return "amount";
  if (/description|narration|particulars|details|remarks|transactions?\b|merchant|payee/.test(p)) return "details";
  return undefined;
}

const HEADING_WORD = /^\W*(amt|amount|no|nos|number|date|dt|balance|debits?|credits?|dr|cr|withdrawals?|deposits?|paid|money|in|out|inr|rs|usd|gbp|eur|value|txn|tran|transaction|post|posting|posted|ref|reference|chq|cheque|details|description|particulars|narration|remarks|type|id|utr|s|sr|sl|closing|running|available|and|of|the)?\W*$/i;

/** The columns a heading line names. */
function columnsOf(line: Line): Column[] {
  const phrases: Word[] = [];
  for (const w of line.words) {
    const last = phrases[phrases.length - 1];
    if (last && (w.tied || w.x0 - last.x1 < line.h * 0.4)) {
      last.text += ` ${w.text}`;
      last.x1 = w.x1;
    } else phrases.push({ ...w });
  }
  // A tightly set heading reads as one long phrase: then every word stands for itself.
  const parts = phrases.length < 3 && line.words.length > 3 ? line.words : phrases;
  return parts.flatMap(({ text, x0, x1 }) => {
    const role = roleOf(text);
    return role ? [{ role, x0, x1 }] : [];
  });
}

const isMoneyRole = (r: Role) => r === "debit" || r === "credit" || r === "amount" || r === "balance";
const isTable = (c: Column[]) => ["date", "details"].every((r) => c.some((k) => k.role === r)) && c.some((k) => isMoneyRole(k.role));

/** Finds the table heading, which may be set over two or three lines, and returns its columns and last line. */
function findHeading(lines: Line[]): { columns: Column[]; first: number; last: number } | undefined {
  const plain = (l?: Line) => !!l && l.words.length <= 18 && !leadingDate(l.words) && !l.words.some((w) => parseMoney(w.text)?.exact);
  const near = (a: Line, b: Line) => Math.abs(a.y - b.y) < Math.max(a.h, b.h) * 2.2;
  const joins = (l: Line | undefined, to: Line) => plain(l) && near(l!, to) && l!.words.every((w) => HEADING_WORD.test(w.text));
  for (const size of [1, 2, 3]) {
    for (let i = 0; i + size <= lines.length; i++) {
      const block = lines.slice(i, i + size);
      if (!block.every(plain) || block.some((l, k) => k > 0 && !near(block[k - 1], l))) continue;
      if (!isTable(block.flatMap(columnsOf))) continue;
      let first = i;
      let last = i + size - 1;
      if (joins(lines[first - 1], lines[first])) first--;
      while (joins(lines[last + 1], lines[last])) last++;
      const all = lines.slice(first, last + 1).flatMap(columnsOf);
      // "Withdrawal" above "Amt." is one column, not two.
      const columns = all.filter((c) => c.role !== "amount" || !all.some((o) => o.role !== "amount" && isMoneyRole(o.role) && o.x0 < c.x1 && c.x0 < o.x1));
      return { columns, first, last };
    }
  }
  return undefined;
}

type Item = { kind: "entry"; line: Line; entry: Entry } | { kind: "text" | "stop"; line: Line };

const signed = (m: Money) => (m.sign < 0 ? -m.value : m.value);

class Reader {
  entries: Entry[] = [];
  opening?: number;
  closing?: number;
  private columns: Column[] = [];
  private moneyColumns: Column[] = [];
  /** After a total or summary, only a line with its own date is a payment again. */
  private ended = false;

  page(lines: Line[], page: number) {
    // Without a heading of its own, a page goes on with the columns of the page before.
    const heading = findHeading(lines);
    if (heading) this.useColumns(heading.columns);
    let before = heading ? this.entries[this.entries.length - 1] : undefined;
    let items: Item[] = [];
    for (let i = heading ? heading.last + 1 : 0; i < lines.length; i++) {
      const again = findHeading(lines.slice(i, i + 3));
      if (again?.first === 0) {
        this.wrap(items, before);
        items = [];
        before = undefined;
        this.useColumns(again.columns);
        i += again.last;
      } else items.push(this.item(lines[i], page));
    }
    this.wrap(items, before);
  }

  private useColumns(columns: Column[]) {
    this.ended = false;
    this.columns = columns;
    this.moneyColumns = columns.filter((c) => isMoneyRole(c.role));
  }

  /** Splits a line into its amounts and the words left over. */
  private amounts(line: Line, words: Word[]): { money: Entry["money"]; rest: Word[]; right?: number } {
    const columns = this.moneyColumns;
    const found = new Map<number, { role?: Role; m: Money }>();
    if (columns.length) {
      const edge = least(columns.map((c) => c.x0)) - line.h * 1.5;
      words.forEach((w, i) => {
        const m = w.x1 > edge ? parseMoney(w.text) : undefined;
        if (!m) return;
        const off = (c: Column) => Math.min(Math.abs(w.x0 - c.x0), Math.abs(w.x1 - c.x1), Math.abs(w.x0 + w.x1 - c.x0 - c.x1) / 2);
        const c = columns.reduce((best, k) => (off(k) < off(best) ? k : best));
        const under = w.x0 > edge && w.x0 < c.x1 + line.h && w.x1 > c.x0 - line.h;
        if (m.exact || m.marked || under) found.set(i, { role: c.role, m });
      });
    } else {
      for (let i = words.length - 1; i >= 0 && found.size < 3; i--) {
        const m = parseMoney(words[i].text);
        if (m && (m.exact || m.marked)) found.set(i, { m });
        else if (!DIRECTION.test(words[i].text) && !CURRENCY.test(words[i].text) && !/^[-+−–]$/.test(words[i].text)) break;
      }
    }
    if (!found.size) return { money: [], rest: words };
    // "Dr", "Cr", "-" and the currency may stand apart from the amount.
    const used = new Set(found.keys());
    const first = least([...found.keys()]);
    words.forEach((w, i) => {
      if (used.has(i)) return;
      const way = DIRECTION.test(w.text) ? (/^\(?d/i.test(w.text) ? -1 : 1) : undefined;
      const [previous, next] = [found.get(i - 1), found.get(i + 1)];
      if (way && previous && w.x0 - words[i - 1].x1 < line.h * 5) previous.m.sign = way;
      else if (way && next && i + 1 === first) next.m.sign ||= way;
      else if (next && /^[-+−–]$/.test(w.text)) next.m.sign = w.text === "+" ? 1 : -1;
      else if (!(next && CURRENCY.test(w.text)) && !(i > first && /^[-−–]$/.test(w.text))) return;
      used.add(i);
    });
    return {
      money: [...found.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]),
      rest: words.filter((_, i) => !used.has(i)),
      right: words[first].x0,
    };
  }

  /** Puts words into the details or the reference column of an entry. */
  private describe(to: Pick<Entry, "text" | "ref">, words: Word[], h: number) {
    const ref = this.columns.find((c) => c.role === "ref");
    const after = ref ? least(this.columns.filter((c) => c.x0 > ref.x1).map((c) => c.x0)) : 0;
    let wasRef = false;
    words.forEach((w, i) => {
      const apart = i === 0 || w.x0 - words[i - 1].x1 > h * 0.8;
      wasRef = !!ref && /\d/.test(w.text) && w.x0 >= ref.x0 - h * 3 && w.x0 < after && (apart || wasRef);
      (wasRef ? to.ref : to.text).push(w.text);
    });
  }

  private item(line: Line, page: number): Item {
    const dates = this.columns.filter((c) => c.role === "date");
    const details = this.columns.find((c) => c.role === "details");
    let lead = leadingDate(line.words);
    // Wrapped details may start with something like a date; a real one stands left of the details.
    if (lead && details && dates.length && dates[0].x0 < details.x0 && line.words[lead.at].x0 >= details.x0) lead = undefined;
    const words = line.words.slice(lead?.next ?? 0).filter((w, i) => i > 2 || !lead || !/^(\d{1,2}:\d{2}(:\d{2})?|[ap]m)$/i.test(w.text));
    const { money, rest, right } = this.amounts(line, words);
    // A second date is the value date.
    const second = lead && parseDate(rest, 0);
    const left = second && (second.y !== undefined || lead?.date.y === undefined) ? rest.slice(second.used) : rest;
    const text = left.filter((w, i) => !(dates.slice(1).some((c) => w.x0 < c.x1 + line.h && w.x1 > c.x0 - line.h) && parseDate(left, i)?.used === 1));
    const said = text.slice(0, 12).map((w) => w.text).join(" ");

    if (OPENING.test(said)) {
      if (money.length && !this.entries.length) this.opening ??= signed(money[0].m);
      // A summary box names the opening balance too; only one carried over from the page before starts more payments.
      if (/forward|b\/?f/i.test(said)) this.ended = false;
      return { kind: "stop", line };
    }
    if (CLOSING.test(said)) {
      if (money.length) this.closing = signed(money[money.length - 1].m);
      this.ended = true;
      return { kind: "stop", line };
    }
    const make = (date: RawDate): Item => {
      const entry: Entry = { page, date: { ...date }, text: [], ref: [], money, left: text[0]?.x0, right };
      this.describe(entry, text, line.h);
      this.entries.push(entry);
      return { kind: "entry", line, entry };
    };
    if (lead) {
      this.ended = false;
      return make(lead.date);
    }
    if (STOP.test(said)) {
      this.ended = true;
      return { kind: "stop", line };
    }
    if (this.ended) return { kind: "stop", line };
    if (!money.length) return { kind: "text", line };

    const last = this.entries[this.entries.length - 1];
    if (last && !last.money.length) {
      // The amount of a payment described over several lines may stand on its last line.
      this.describe(last, text, line.h);
      last.money = money;
      last.right = right;
      return { kind: "entry", line, entry: last };
    }
    if (last && this.moneyColumns.length) {
      // One date can stand for several payments.
      if (text.length && money.some((x) => x.role !== "balance")) return make(last.date);
      if (!text.length && money.every((x) => x.role === "balance") && !last.money.some((x) => x.role === "balance")) {
        last.money.push(...money);
        return { kind: "entry", line, entry: last };
      }
    }
    return { kind: "stop", line };
  }

  /** Gives every line of plain text to the payment above or below it, whichever it stands closer to. */
  private wrap(items: Item[], before?: Entry) {
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind !== "text") continue;
      let end = i;
      while (items[end + 1]?.kind === "text") end++;
      const above = items[i - 1];
      const below = items[end + 1];
      const run = items.slice(i, end + 1).map((t) => t.line);
      i = end;
      const owner = above ? (above.kind === "entry" ? above.entry : undefined) : before;
      let split = run.length;
      if (above?.kind === "entry" && below?.kind === "entry" && above.entry !== below.entry) {
        const ys = [above.line.y, ...run.map((l) => l.y), below.line.y];
        const gaps = ys.slice(1).map((y, k) => ys[k] - y);
        const widest = most(gaps);
        if (widest > least(gaps) * 1.25) split = gaps.lastIndexOf(widest);
      } else if (!above && !before && this.columns.length && below?.kind === "entry" && run[0].y - below.line.y < below.line.h * 3) split = 0;
      if (owner) {
        // Text far below the last payment is a footer.
        const near = run.slice(0, split).findIndex((l, k) => (k ? run[k - 1] : (above?.line ?? l)).y - l.y > l.h * 3);
        this.append(owner, run.slice(0, near < 0 ? split : near));
      }
      if (split < run.length && below?.kind === "entry") this.append(below.entry, run.slice(split), true);
    }
  }

  private append(entry: Entry, lines: Line[], front = false) {
    const left = entry.left ?? this.columns.find((c) => c.role === "details")?.x0 ?? 0;
    const right = this.moneyColumns.length ? least(this.moneyColumns.map((c) => c.x0)) : (entry.right ?? Infinity);
    const more: Pick<Entry, "text" | "ref"> = { text: [], ref: [] };
    for (const line of lines) {
      const words = line.words.filter((w) => {
        if (w.x1 >= left - line.h * 0.5) return w.x0 < right;
        if (entry.date.y === undefined && /^(19|20)\d{2}$/.test(w.text)) entry.date.y = Number(w.text);
        return false;
      });
      this.describe(more, words, line.h);
    }
    entry.text = front ? [...more.text, ...entry.text] : [...entry.text, ...more.text];
    entry.ref = front ? [...more.ref, ...entry.ref] : [...entry.ref, ...more.ref];
  }
}

const cents = (n: number) => Math.round(n * 100) / 100;
const same = (a: number, b: number) => Math.abs(a - b) < 0.006;
const pad = (n: number) => String(n).padStart(2, "0");

/** Turns day-and-month pairs into real dates, working out the order and any missing year. */
function settleDates(entries: Entry[], every: RawDate[], o: StatementOptions) {
  const own = entries.map((e) => e.date).filter((d) => !d.named);
  const make = (d: RawDate, order: DateOrder, y: number) => {
    let [day, month] = d.named || order === "dmy" ? [d.a, d.b] : [d.b, d.a];
    if (month > 12) [day, month] = [month, day];
    return `${y}-${pad(month)}-${pad(Math.min(day, new Date(Date.UTC(y, month, 0)).getUTCDate()))}`;
  };
  let order: DateOrder | undefined = o.dateOrder;
  for (const list of [own, every.filter((d) => !d.named)]) {
    const day = list.some((d) => d.a > 12);
    const month = list.some((d) => d.b > 12);
    if (day !== month) order ??= day ? "dmy" : "mdy";
  }
  const dateUnsure = !order && own.some((d) => d.a !== d.b);
  if (!order) {
    // Both ways are possible: a statement covers a short time, so take the order that spans fewer days.
    const span = (way: DateOrder) => {
      const t = own.map((d) => Date.parse(make(d, way, d.y ?? 2024)));
      return most(t) - least(t);
    };
    order = span("mdy") < span("dmy") ? "mdy" : "dmy";
  }
  const way = order;
  const limit = `${Number(o.today.slice(0, 4)) + 1}${o.today.slice(4)}`;
  const full = every.filter((d) => d.y !== undefined).map((d) => make(d, way, d.y!)).filter((d) => d <= limit).sort();
  const latest = Date.parse(full[full.length - 1] ?? o.today) + (full.length ? 31 * 86_400_000 : 0);
  const dates = entries.map(({ date }) => {
    if (date.y !== undefined) return make(date, way, date.y);
    const y = new Date(latest).getUTCFullYear();
    const guess = make(date, way, y);
    return Date.parse(guess) <= latest ? guess : make(date, way, y - 1);
  });
  return { dates, order: way, dateUnsure };
}

/** Amount and balance of an entry, before the balance has been used to check them. */
function values(e: Entry, kind: StatementKind): { amount: number; sure: boolean; balance?: number } | undefined {
  const by = (r: Role) => e.money.find((x) => x.role === r)?.m;
  let [debit, credit, amount, balance] = [by("debit"), by("credit"), by("amount"), by("balance")];
  if (e.money.every((x) => !x.role)) {
    const m = e.money.map((x) => x.m);
    if (m.length > 1) balance = m.pop();
    if (m.length === 1) amount = m[0];
    else [debit, credit] = m;
  }
  const total = balance && signed(balance);
  if (debit?.value || credit?.value) return { amount: cents((credit?.value ?? 0) - (debit?.value ?? 0)), sure: true, balance: total };
  if (!amount?.value) return undefined;
  // On a card statement a plain amount is a purchase and a minus or "Cr" is money back.
  if (kind === "card") return { amount: amount.sign === 0 ? -amount.value : amount.value, sure: true };
  return { amount: amount.sign > 0 ? amount.value : -amount.value, sure: amount.sign !== 0, balance: total };
}

type Draft = StatementRow & { sure: boolean };

/** Uses the running balance to put the rows in order, correct the signs and mark what doesn't add up. */
function settleBalances(rows: Draft[], opening?: number) {
  let up = 0;
  let down = 0;
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = [rows[i - 1], rows[i]];
    if (a.balance === undefined || b.balance === undefined) continue;
    const step = Math.abs(b.balance - a.balance);
    if (same(step, Math.abs(b.amount))) up++;
    if (same(step, Math.abs(a.amount))) down++;
  }
  if (down > up || (down === up && rows.length > 1 && rows[0].date > rows[rows.length - 1].date)) rows.reverse();

  // An overdraft or loan may print what is owed as a plain number: then money out makes it grow.
  let owed = 0;
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = [rows[i - 1], rows[i]];
    if (a.balance === undefined || b.balance === undefined || !b.sure) continue;
    if (same(b.balance - a.balance, -b.amount)) owed++;
    else if (same(b.balance - a.balance, b.amount)) owed--;
  }
  if (owed > 1) for (const r of rows) if (r.balance !== undefined) r.balance = -r.balance;
  if (owed > 1 && opening !== undefined) opening = -opening;

  let first = opening;
  let previous = opening;
  let closing: number | undefined;
  let group: Draft[] = [];
  for (const row of rows) {
    group.push(row);
    if (row.balance === undefined) continue;
    const sum = group.reduce((t, r) => t + r.amount, 0);
    if (previous !== undefined) {
      const change = cents(row.balance - previous);
      const flips = same(change, sum) ? [] : findFlips(group.map((r) => r.amount), change);
      group.forEach((r, i) => {
        if (flips?.includes(i)) r.amount = -r.amount;
        r.check = flips ? "ok" : "wrong";
      });
    } else if (group.every((r) => r.sure)) first = cents(row.balance - sum);
    closing = previous = row.balance;
    group = [];
  }
  for (const r of rows) if (r.check === "open" && !r.sure) r.check = "guess";
  return { opening: first, closing };
}

/** The fewest amounts whose sign must change for the group to add up. */
function findFlips(amounts: number[], change: number): number[] | undefined {
  if (amounts.length > 10) return undefined;
  let best: number[] | undefined;
  for (let mask = 1; mask < 1 << amounts.length; mask++) {
    const picked = amounts.flatMap((_, i) => (mask & (1 << i) ? [i] : []));
    if (best && picked.length >= best.length) continue;
    if (same(amounts.reduce((t, a, i) => t + (mask & (1 << i) ? -a : a), 0), change)) best = picked;
  }
  return best;
}

/** Reads the transactions of one statement. Each page is the list of its text pieces, with y growing upwards. */
export function readStatement(pages: TextPiece[][], o: StatementOptions): Statement {
  const lines = pages.map(wordLines);
  const reader = new Reader();
  lines.forEach((l, i) => reader.page(l, i + 1));
  const found = reader.entries.filter((e) => e.money.length);

  const every: RawDate[] = [];
  for (const l of lines.flat()) {
    for (let i = 0; i < l.words.length; i++) {
      const d = parseDate(l.words, i);
      if (!d || (d.y === undefined && i > 1)) continue;
      every.push(d);
      i += d.used - 1;
    }
  }
  const { dates, order, dateUnsure } = settleDates(found, every, o);

  const withBalance = found.filter((e) => e.money.some((x) => x.role === "balance") || (e.money.length > 1 && !e.money[0].role)).length;
  const words = lines.slice(0, 2).flat().map((l) => l.words.map((w) => w.text).join(" ")).join("\n");
  const isCard = withBalance * 2 < found.length && /credit card|minimum (amount|payment)|credit limit|(total|payment) (amount )?due/i.test(words);
  const kind = o.kind ?? (isCard ? "card" : "bank");

  const tidy = (s: string[]) => s.join(" ").trim();
  const drafts = found.flatMap((e, i): Draft[] => {
    const v = values(e, kind);
    return v ? [{ date: dates[i], description: tidy(e.text), reference: tidy(e.ref), ...v, check: "open", page: e.page }] : [];
  });
  const ends = settleBalances(drafts, kind === "card" ? undefined : reader.opening);
  return {
    rows: drafts.map(({ date, description, reference, amount, balance, check, page }) => ({ date, description, reference, amount, balance, check, page })),
    opening: ends.opening, closing: ends.closing ?? reader.closing, dateOrder: order, dateUnsure, kind,
    skipped: reader.entries.length - drafts.length, hasText: lines.some((l) => l.length > 0),
  };
}

/** Spreadsheets run a cell that starts with =, +, - or @ as a formula. Text from a stranger's PDF must stay text. */
const asText = (s: string) => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);

export interface SheetRow extends StatementRow {
  /** Name of the statement the row came from, when several were read. */
  source?: string;
}

/** The table that is saved: a heading and one line per transaction, without columns that would be empty. */
export function statementTable(rows: SheetRow[], style: "two" | "one"): string[][] {
  const money = (n?: number) => (n === undefined ? "" : n.toFixed(2));
  const columns: [string, (r: SheetRow) => string][] = [["Date", (r) => r.date], ["Description", (r) => asText(r.description)]];
  if (rows.some((r) => r.reference)) columns.push(["Reference", (r) => asText(r.reference)]);
  if (style === "two") columns.push(["Money out", (r) => (r.amount < 0 ? money(-r.amount) : "")], ["Money in", (r) => (r.amount < 0 ? "" : money(r.amount))]);
  else columns.push(["Amount", (r) => money(r.amount)]);
  if (rows.some((r) => r.balance !== undefined)) columns.push(["Balance", (r) => money(r.balance)]);
  if (rows.some((r) => r.source)) columns.push(["Statement", (r) => asText(r.source ?? "")]);
  return [columns.map((c) => c[0]), ...rows.map((r) => columns.map((c) => c[1](r)))];
}
