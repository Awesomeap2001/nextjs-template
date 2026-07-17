import { type Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants";
import { getAdminSession } from "@/server/auth/admin";
import { AdminResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Admin reset password",
  description: "Choose a new password for your admin account.",
  robots: { index: false, follow: false },
};

export default async function AdminResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  if (await getAdminSession()) redirect(ROUTES.admin);

  const { token } = await searchParams;

  return (
    <div className="bg-muted/30 flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="bg-foreground text-background grid size-10 place-items-center rounded-xl font-bold">
            A
          </div>
          <h1 className="text-2xl font-semibold">Reset password</h1>
          <p className="text-muted-foreground text-sm">
            {token
              ? "Choose a new password for your admin account."
              : "This reset link is missing or invalid."}
          </p>
        </div>
        {token ? (
          <AdminResetPasswordForm token={token} />
        ) : (
          <div className="bg-card grid gap-4 rounded-xl border p-6 text-center">
            <p className="text-muted-foreground text-sm">
              Request a new reset link to continue.
            </p>
            <Button asChild size="lg" className="w-full">
              <Link href={ROUTES.adminForgotPassword}>Request new link</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
