import { env } from "@/lib/env";

/**
 * Content-Security-Policy for HTML responses, built per request around a
 * fresh nonce (set in `proxy.ts`). Next.js reads the nonce from the request's
 * CSP header and stamps it on its own scripts; anything else inline must pass
 * it explicitly (see the theme script in `AppProviders`).
 */

// OAuth sign-in posts a form to our server action, which 303s to the provider.
// Chrome applies `form-action` to that redirect, so the providers must be listed.
const OAUTH_ORIGINS = [
  "https://accounts.google.com",
  "https://github.com",
  "https://discord.com",
];

function originOf(url: string | undefined) {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

// Media may be served from an S3-compatible host that isn't https in dev (e.g. MinIO on http://localhost:9000).
const mediaOrigin = originOf(env.S3_PUBLIC_URL) ?? originOf(env.S3_ENDPOINT);

export function createNonce() {
  return Buffer.from(crypto.randomUUID()).toString("base64");
}

export function buildContentSecurityPolicy(nonce: string) {
  const isDev = env.NODE_ENV === "development";

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // 'strict-dynamic' lets nonce'd scripts load Next's chunks; React needs eval only in dev.
    "script-src": [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(isDev ? ["'unsafe-eval'"] : []),
    ],
    // Inline styles can't run code; sonner injects <style> tags and Radix/Tiptap set style attributes.
    "style-src": ["'self'", "'unsafe-inline'"],
    // Blog HTML may embed external https images; OAuth avatars live on provider CDNs.
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      "https:",
      ...(mediaOrigin ? [mediaOrigin] : []),
    ],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'", ...OAUTH_ORIGINS],
    "frame-ancestors": ["'none'"],
    ...(isDev ? {} : { "upgrade-insecure-requests": [] }),
  };

  return Object.entries(directives)
    .map(([name, values]) => [name, ...values].join(" "))
    .join("; ");
}
