export function Avatar({ name, hue, big }: { name: string; hue: number; big?: boolean }) {
  return (
    <span className={big ? "space-avatar size-14 text-2xl" : "space-avatar size-7 text-sm"} style={{ "--tile-h": hue } as React.CSSProperties} aria-hidden="true">
      {[...name.trim()][0]?.toUpperCase() ?? "?"}
    </span>
  );
}
