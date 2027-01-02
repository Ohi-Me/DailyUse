"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * The theme script must run from the server HTML (before first paint, no flash). When React renders the
 * root on the client (for example the 404 page), React 19 warns about an inline script, so on the client it is
 * marked as inert data. It has already run by then.
 */
const scriptProps = typeof window === "undefined" ? undefined : ({ type: "application/json" } as const);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      scriptProps={scriptProps}
    >
      {children}
    </NextThemesProvider>
  );
}
