import { type Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { APP_INITIALS, ROUTES } from "@/constants";
import { auth } from "@/server/auth";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new password for your account.",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const session = await auth();
  if (session?.user) redirect(ROUTES.home);

  const { token } = await searchParams;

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
          <h1 className="text-2xl font-semibold">Reset password</h1>
          <p className="text-muted-foreground text-sm">
            {token
              ? "Choose a new password for your account."
              : "This reset link is missing or invalid."}
          </p>
        </div>
        {token ? (
          <ResetPasswordForm token={token} />
        ) : (
          <div className="bg-card grid gap-4 rounded-xl border p-6 text-center">
            <p className="text-muted-foreground text-sm">
              Request a new reset link to continue.
            </p>
            <Button asChild size="lg" className="w-full">
              <Link href={ROUTES.forgotPassword}>Request new link</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
