/** Days, weeks and times of the daily puzzles. Kept apart from the puzzles, so that a page can count down without loading them. */
export const PER_DAY = 10;
/** Each wrong answer costs this much, so that guessing doesn’t pay. */
export const WRONG_MS = 10_000;

/** The puzzle day is the same moment for the whole world: it turns at midnight UTC, which is 5:30 in the morning in India. */
export const puzzleDay = (now: number) => new Date(now).toISOString().slice(0, 10);
export const nextDayAt = (now: number) => (Math.floor(now / 86_400_000) + 1) * 86_400_000;
/** Monday of the week a day is in. */
export function weekStart(day: string): string {
  const n = Date.parse(`${day}T00:00:00Z`) / 86_400_000;
  return new Date((n - ((n + 3) % 7)) * 86_400_000).toISOString().slice(0, 10);
}

export function clock(ms: number): string {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), two = (x: number) => String(x).padStart(2, "0");
  return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
