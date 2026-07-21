"use client";

import * as React from "react";

import { signInWithProvider } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import type { OAuthProviderId, OAuthProviderInfo } from "@/server/auth/oauth";

/** Brand marks — lucide has no brand icons, so small inline SVGs. */
const PROVIDER_ICONS: Record<OAuthProviderId, React.ReactNode> = {
  google: (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4.5">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.86 11.86 0 0 0 0 12c0 1.94.47 3.76 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  ),
  github: (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4.5 fill-current">
      <path d="M12 .3a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.04c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.61-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.21.7.82.58A12 12 0 0 0 12 .3Z" />
    </svg>
  ),
  discord: (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4.5 fill-[#5865F2]">
      <path d="M20.32 4.37a19.8 19.8 0 0 0-4.93-1.51 13.8 13.8 0 0 0-.64 1.28 18.3 18.3 0 0 0-5.5 0 12.6 12.6 0 0 0-.64-1.28c-1.71.29-3.37.8-4.93 1.51A20.3 20.3 0 0 0 .1 18.06a19.9 19.9 0 0 0 6.07 3.03c.49-.66.93-1.37 1.3-2.1a12.9 12.9 0 0 1-2.06-.98c.17-.12.34-.25.5-.38a14.2 14.2 0 0 0 12.18 0c.17.13.33.26.5.38-.65.39-1.35.72-2.06.98.38.74.81 1.44 1.3 2.1a19.8 19.8 0 0 0 6.07-3.03 20.2 20.2 0 0 0-3.58-13.69ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.09 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Zm7.96 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.09 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z" />
    </svg>
  ),
};

/**
 * "Continue with …" buttons for the sign-in/up pages. The server page passes
 * only env-enabled providers (`getEnabledOAuthProviders()`); renders nothing
 * when the list is empty, so credential-only deployments show no trace.
 */
export function OAuthButtons({
  providers,
}: {
  providers: OAuthProviderInfo[];
}) {
  // One shared pending flag: an OAuth kick-off navigates away, so lock all.
  const [pendingId, setPendingId] = React.useState<string | null>(null);

  if (providers.length === 0) return null;

  return (
    <div className="mt-4 grid gap-2">
      <div className="flex items-center gap-3">
        <span className="bg-border h-px flex-1" />
        <span className="text-muted-foreground text-xs uppercase">
          or continue with
        </span>
        <span className="bg-border h-px flex-1" />
      </div>
      {providers.map((provider) => (
        <form
          key={provider.id}
          action={signInWithProvider.bind(null, provider.id)}
          onSubmit={() => setPendingId(provider.id)}
        >
          <Button
            type="submit"
            variant="outline"
            size="lg"
            className="w-full gap-2.5"
            disabled={pendingId !== null}
          >
            {PROVIDER_ICONS[provider.id]}
            {pendingId === provider.id
              ? "Redirecting…"
              : `Continue with ${provider.name}`}
          </Button>
        </form>
      ))}
    </div>
  );
}
