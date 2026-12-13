/**
 * Icon names the registry may use. The React map in `src/components/site/icon.tsx` is typed
 * against this list, so a missing icon is a type error and an unknown name fails validation.
 */
export const ICON_NAMES = [
  // categories
  "FileText",
  "Image",
  "FileType",
  "Table2",
  "Type",
  "Code",
  "ShieldCheck",
  "Calculator",
  "Wallet",
  "HeartPulse",
  "CalendarClock",
  "Ruler",
  "QrCode",
  "Palette",
  "AudioLines",
  "Video",
  "ListChecks",
  "GraduationCap",
  "Briefcase",
  "Globe",
  "Languages",
  "Dices",
  "FolderArchive",
  // tools
  "Combine",
  "Minimize2",
  "Scaling",
  "Braces",
  "Binary",
  "TextCursorInput",
  "CaseSensitive",
  "Percent",
  "Landmark",
  "KeyRound",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

export function isIconName(name: string): name is IconName {
  return (ICON_NAMES as readonly string[]).includes(name);
}
