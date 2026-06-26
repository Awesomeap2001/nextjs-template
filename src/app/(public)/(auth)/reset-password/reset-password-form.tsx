"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import {
  resetPassword,
  type PasswordResetActionState,
} from "@/actions/password-reset";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROUTES } from "@/constants";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? "Resetting…" : "Reset password"}
    </Button>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useActionState<PasswordResetActionState, FormData>(
    resetPassword,
    {},
  );

  if (state.success) {
    return (
      <div className="grid gap-4 rounded-xl border bg-card p-6 text-center">
        <p className="text-sm text-emerald-600">{state.success}</p>
        <Button asChild size="lg" className="w-full">
          <Link href={ROUTES.signIn}>Go to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="grid gap-4 rounded-xl border bg-card p-6"
    >
      <input type="hidden" name="token" value={token} />
      <div className="grid gap-2">
        <Label htmlFor="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />
      </div>
      {state.error ? (
        <p className="text-destructive text-sm">{state.error}</p>
      ) : null}
      <SubmitButton />
    </form>
  );
}
