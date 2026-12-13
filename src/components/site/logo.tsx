/** Rounded tile with a sunrise quarter-circle (plan §8.1). */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <rect width="24" height="24" rx="6" className="fill-foreground" />
        <path d="M5 19a11 11 0 0 1 11-11v11Z" className="fill-brand" />
      </svg>
      DailyUse
    </span>
  );
}
