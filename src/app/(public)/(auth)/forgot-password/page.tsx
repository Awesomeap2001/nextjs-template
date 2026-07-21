import { type Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { APP_INITIALS, ROUTES } from "@/constants";
import { auth } from "@/server/auth";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a link to reset your account password.",
};

export default async function ForgotPasswordPage() {
  const session = await auth();
  if (session?.user) redirect(ROUTES.home);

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
          <h1 className="text-2xl font-semibold">Forgot password?</h1>
          <p className="text-muted-foreground text-sm">
            Enter your email and we&apos;ll send a reset link.
          </p>
        </div>
        <ForgotPasswordForm />
        <p className="text-muted-foreground mt-6 text-center text-sm">
          Remember your password?{" "}
          <Link
            href={ROUTES.signIn}
            className="text-foreground font-medium underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
