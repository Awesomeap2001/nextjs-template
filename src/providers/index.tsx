import { type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryProvider } from "./query-provider";
import { ThemeProvider } from "./theme-provider";

/**
 * Single place to compose app-wide React context providers (theme, query
 * client, tooltips, etc.). Mounted once in the root layout. Add new providers
 * here instead of nesting them directly in `layout.tsx`.
 */
export function AppProviders({
  children,
  nonce,
}: {
  children: ReactNode;
  /** CSP nonce from proxy.ts — next-themes' inline anti-flash script needs it. */
  nonce?: string;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      nonce={nonce}
    >
      <QueryProvider>
        <TooltipProvider>
          {children}
          <Toaster />
        </TooltipProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
