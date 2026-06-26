import { redirect } from "next/navigation";

import { SiteShell } from "@/components/layout/site-shell";
import { ROUTES } from "@/constants";
import { auth } from "@/server/auth";

/**
 * Gate for all authenticated **user** pages. Any route placed under
 * `(protected)/` inherits this check — no per-page guard needed.
 *
 * Gating happens here (a server component) rather than in `proxy.ts` to keep
 * the proxy bundle light — the user `auth` instance pulls in the Drizzle
 * adapter + DB. The admin area gates in `proxy.ts` because its token check is a
 * light `jose` verify with no DB.
 */
export default async function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  if (!session?.user) redirect(ROUTES.signIn);

  return <SiteShell>{children}</SiteShell>;
}
