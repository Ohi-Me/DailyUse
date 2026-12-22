/** Rounded tile with a sunrise quarter-circle (plan §8.1). */
export function Logo() {
  return (
    <span className="logo inline-flex items-center gap-2 font-heading text-lg font-semibold">
      <svg viewBox="0 0 24 24" className="size-6 overflow-hidden rounded-md" aria-hidden="true">
        <rect width="24" height="24" rx="6" className="fill-foreground" />
        <path d="M5 19a11 11 0 0 1 11-11v11Z" className="logo-sun fill-brand" />
      </svg>
      DailyUse
    </span>
  );
}
