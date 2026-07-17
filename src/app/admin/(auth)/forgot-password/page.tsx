import { type Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ROUTES } from "@/constants";
import { getAdminSession } from "@/server/auth/admin";
import { AdminForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Admin forgot password",
  description: "Request a password-reset link for your admin account.",
  robots: { index: false, follow: false },
};

export default async function AdminForgotPasswordPage() {
  if (await getAdminSession()) redirect(ROUTES.admin);

  return (
    <div className="bg-muted/30 flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="bg-foreground text-background grid size-10 place-items-center rounded-xl font-bold">
            A
          </div>
          <h1 className="text-2xl font-semibold">Forgot password</h1>
          <p className="text-muted-foreground text-sm">
            Enter your admin email and we&apos;ll send you a reset link.
          </p>
        </div>
        <AdminForgotPasswordForm />
        <p className="text-muted-foreground mt-4 text-center text-sm">
          <Link
            href={ROUTES.adminLogin}
            className="hover:text-foreground underline underline-offset-4"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
