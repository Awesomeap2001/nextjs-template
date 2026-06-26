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
export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
