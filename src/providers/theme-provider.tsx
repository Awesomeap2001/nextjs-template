"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { type ComponentProps } from "react";

/**
 * Wraps `next-themes` so theme (light/dark/system) is available app-wide.
 * Drives the `class` strategy — Tailwind's `dark:` variants and the Sonner
 * `Toaster` (which reads `useTheme`) both rely on this. Composed in
 * `AppProviders`; the `<html>` tag needs `suppressHydrationWarning` because the
 * theme class is set on the client before React hydrates.
 */
// React 19.2+ logs an error for any <script> rendered on the client. next-themes'
// anti-flash script only needs to run from the server HTML, so on the client it
// becomes inert JSON (the attribute mismatch is covered by its suppressHydrationWarning).
const scriptProps =
  typeof window === "undefined"
    ? undefined
    : ({ type: "application/json" } as const);

export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider scriptProps={scriptProps} {...props}>
      {children}
    </NextThemesProvider>
  );
}
