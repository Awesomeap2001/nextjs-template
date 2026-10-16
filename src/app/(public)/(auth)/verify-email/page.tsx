import { type Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { APP_INITIALS, ROUTES } from "@/constants";
import { audit, userActor } from "@/server/audit";
import { auth } from "@/server/auth";
import { notify } from "@/server/notifications";
import { verifyEmailWithToken } from "@/services/email-verification";
import { getUserById } from "@/services/user";
import { allowAuthAttempt } from "@/server/rate-limit";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Confirm the email address for your account.",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  // Keyed by token, not email: slows down brute-forcing token values.
  let verified = false;
  if (token && (await allowAuthAttempt("verify-email", token.slice(0, 16)))) {
    const userId = await verifyEmailWithToken(token);
    verified = !!userId;
    if (userId) {
      const user = await getUserById(userId);
      await audit({
        action: "user.email_verified",
        actor: userActor({ id: userId, email: user?.email }),
        target: { type: "user", id: userId, label: user?.email },
      });
      await notify(userId, "account.email_verified");
    }
  }

  const session = await auth();

  return (
    <div className="bg-muted/30 flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Link
            href={ROUTES.home}
            className="bg-primary text-primary-foreground grid size-10 place-items-center rounded-xl font-bold"
          >
            {APP_INITIALS}
          </Link>
          <h1 className="text-2xl font-semibold">
            {verified ? "Email verified" : "Verification failed"}
          </h1>
          <p className="text-muted-foreground text-sm">
            {verified
              ? "Your email address has been confirmed."
              : "This verification link is invalid or has expired."}
          </p>
        </div>
        <div className="bg-card grid gap-4 rounded-xl border p-6 text-center">
          {verified ? (
            <Button asChild size="lg" className="w-full">
              <Link href={session?.user ? ROUTES.home : ROUTES.signIn}>
                {session?.user ? "Continue" : "Sign in"}
              </Link>
            </Button>
          ) : (
            <>
              <p className="text-muted-foreground text-sm">
                Request a fresh link from your profile page.
              </p>
              <Button asChild size="lg" className="w-full">
                <Link href={session?.user ? ROUTES.profile : ROUTES.signIn}>
                  {session?.user ? "Go to profile" : "Sign in"}
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
