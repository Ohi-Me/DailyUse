import {
  AudioLines, Binary, Braces, Briefcase, Calculator, CalendarClock, CaseSensitive, Code, Combine, Dices,
  FileText, FileType, FolderArchive, Globe, GraduationCap, HeartPulse, Image, KeyRound, Landmark, Languages,
  ListChecks, Minimize2, Palette, Percent, QrCode, Ruler, Scaling, ShieldCheck, Table2, TextCursorInput, Type,
  Video, Wallet, type LucideIcon, type LucideProps,
} from "lucide-react";
import { cn } from "cn";
import { isIconName, type IconName } from "@/registry/icons";

/** Typed against ICON_NAMES: a registry icon without an entry here is a type error. */
const ICONS: Record<IconName, LucideIcon> = {
  AudioLines, Binary, Braces, Briefcase, Calculator, CalendarClock, CaseSensitive, Code, Combine, Dices,
  FileText, FileType, FolderArchive, Globe, GraduationCap, HeartPulse, Image, KeyRound, Landmark, Languages,
  ListChecks, Minimize2, Palette, Percent, QrCode, Ruler, Scaling, ShieldCheck, Table2, TextCursorInput, Type,
  Video, Wallet,
};

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const Component = isIconName(name) ? ICONS[name] : FileText;
  return <Component aria-hidden="true" {...props} />;
}

/** Icon on its low-chroma category tile. */
export function IconTile({ name, hue, className }: { name: string; hue: number; className?: string }) {
  return (
    <span
      className={cn("tile inline-flex size-9 shrink-0 items-center justify-center rounded-lg", className)}
      style={{ "--tile-h": hue } as React.CSSProperties}
    >
      <Icon name={name} className="size-[1.125rem]" />
    </span>
  );
}
