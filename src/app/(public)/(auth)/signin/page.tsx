import { type Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleAlertIcon } from "lucide-react";

import { APP_INITIALS } from "@/constants";
import { authErrorMessage } from "@/lib/auth-errors";
import { OAuthButtons } from "@/components/oauth-buttons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { auth } from "@/server/auth";
import { getEnabledOAuthProviders } from "@/server/auth/oauth";
import { SignInForm } from "./signin-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your account to continue.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/");
  const errorMessage = authErrorMessage((await searchParams).error);

  return (
    <div className="bg-muted/30 flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Link
            href="/"
            className="bg-primary text-primary-foreground grid size-10 place-items-center rounded-xl font-bold"
          >
            {APP_INITIALS}
          </Link>
          <h1 className="text-2xl font-semibold">Welcome back</h1>
          <p className="text-muted-foreground text-sm">
            Sign in to your account to continue
          </p>
        </div>
        {errorMessage && (
          <Alert variant="destructive" className="mb-4">
            <CircleAlertIcon />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}
        <SignInForm />
        <OAuthButtons providers={getEnabledOAuthProviders()} />
        <p className="text-muted-foreground mt-4 text-center text-sm">
          <Link
            href="/forgot-password"
            className="font-medium underline-offset-4 hover:underline"
          >
            Forgot your password?
          </Link>
        </p>
        <p className="text-muted-foreground mt-2 text-center text-sm">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="text-foreground font-medium underline-offset-4 hover:underline"
          >
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
