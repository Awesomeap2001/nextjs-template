import { redirect } from "next/navigation";

import { SiteShell } from "@/components/layout/site-shell";
import { ROUTES } from "@/constants";
import { auth } from "@/server/auth";

/**
 * Gate for all authenticated **user** pages. Any route placed under
 * `(protected)/` inherits this check — no per-page guard needed.
 *
 * Gating happens here (a server component) rather than in `middleware.ts`
 * because the user `auth` instance imports the Drizzle adapter + DB and is not
 * edge-safe. The admin area can use middleware because its token is edge-safe.
 */
export default async function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  if (!session?.user) redirect(ROUTES.signIn);

  return <SiteShell>{children}</SiteShell>;
}
