/** Rounded tile with a sun that rises over the horizon when touched. */
export function Logo() {
  return (
    <span className="logo inline-flex items-center gap-2 font-heading text-lg font-semibold">
      <svg viewBox="0 0 24 24" className="size-7 overflow-hidden rounded-[0.55rem]" aria-hidden="true">
        <rect width="24" height="24" className="fill-foreground" />
        <g className="logo-sun">
          <circle cx="12" cy="17" r="6" className="fill-brand" />
          <path d="M12 6.5V8.5M4.9 9.9l1.4 1.4M19.1 9.9l-1.4 1.4" className="logo-rays" />
        </g>
        <path d="M0 17.5h24V24H0Z" className="fill-foreground" />
        <path d="M4 18.5h16" className="logo-line" />
      </svg>
      DailyUse
    </span>
  );
}
