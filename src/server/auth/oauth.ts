import { env } from "@/lib/env";

/**
 * OAuth provider registry. A provider is live only when BOTH its env vars are
 * set — the NextAuth config and the sign-in buttons both read this list, so
 * template users enable a provider by adding env vars, no code changes, and
 * unset providers leave zero UI behind.
 */

export type OAuthProviderId = "google" | "github" | "discord";

export interface OAuthProviderInfo {
  id: OAuthProviderId;
  name: string;
}

const PROVIDERS: Array<OAuthProviderInfo & { enabled: () => boolean }> = [
  {
    id: "google",
    name: "Google",
    enabled: () => !!(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET),
  },
  {
    id: "github",
    name: "GitHub",
    enabled: () => !!(env.AUTH_GITHUB_ID && env.AUTH_GITHUB_SECRET),
  },
  {
    id: "discord",
    name: "Discord",
    enabled: () => !!(env.AUTH_DISCORD_ID && env.AUTH_DISCORD_SECRET),
  },
];

/** Providers with credentials configured — safe to expose to pages. */
export function getEnabledOAuthProviders(): OAuthProviderInfo[] {
  return PROVIDERS.filter((p) => p.enabled()).map(({ id, name }) => ({
    id,
    name,
  }));
}

export function isOAuthProviderEnabled(id: string): id is OAuthProviderId {
  return PROVIDERS.some((p) => p.id === id && p.enabled());
}
