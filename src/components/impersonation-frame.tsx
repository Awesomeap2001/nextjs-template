import { type ReactNode } from "react";

import { auth } from "@/server/auth";
import { ImpersonationBar } from "./impersonation-bar";

/**
 * While impersonating, the whole site renders inside an inset "viewport" box
 * with an amber frame around it and the impersonation bar below — screen-share
 * style, impossible to mistake for the real session. Normal sessions pass
 * through untouched.
 */
export async function ImpersonationFrame({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth();
  if (!session?.user.impersonatedBy) return <>{children}</>;

  return (
    <div className="flex h-dvh flex-col bg-amber-500 p-1.5 [--shell-min-h:100%] sm:p-2">
      <div className="bg-background min-h-0 flex-1 overflow-y-auto rounded-xl shadow-2xl">
        {children}
      </div>
      <ImpersonationBar
        name={session.user.name ?? null}
        email={session.user.email ?? null}
        image={session.user.image ?? null}
        expires={session.expires}
      />
    </div>
  );
}
