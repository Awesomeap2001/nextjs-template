import { type Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { APP_INITIALS } from "@/constants";
import { OAuthButtons } from "@/components/oauth-buttons";
import { auth } from "@/server/auth";
import { getEnabledOAuthProviders } from "@/server/auth/oauth";
import { SignUpForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a free account to get started.",
};

export default async function SignUpPage() {
  const session = await auth();
  if (session?.user) redirect("/");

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
          <h1 className="text-2xl font-semibold">Create your account</h1>
          <p className="text-muted-foreground text-sm">
            Get started with a free account
          </p>
        </div>
        <SignUpForm />
        <OAuthButtons providers={getEnabledOAuthProviders()} />
        <p className="text-muted-foreground mt-6 text-center text-sm">
          Already have an account?{" "}
          <Link
            href="/signin"
            className="text-foreground font-medium underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
