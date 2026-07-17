"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { resetAdminPassword } from "@/actions/admin";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { ROUTES } from "@/constants";
import {
  resetPasswordFormSchema,
  type ResetPasswordFormInput,
} from "@/validations/auth";

export function AdminResetPasswordForm({ token }: { token: string }) {
  // Success swaps the form for a persistent panel — not a transient toast.
  const [success, setSuccess] = React.useState<string | null>(null);
  const form = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await resetAdminPassword({ ...values, token });
    if (result.error) {
      toast.error(result.error);
    } else {
      setSuccess(result.success ?? null);
    }
  });

  if (success) {
    return (
      <div className="bg-card grid gap-4 rounded-xl border p-6">
        <Alert className="border-emerald-600/30 bg-emerald-500/5">
          <CircleCheckIcon className="text-emerald-600 dark:text-emerald-400" />
          <AlertTitle className="text-emerald-700 dark:text-emerald-400">
            Password reset
          </AlertTitle>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
        <Button asChild size="lg" className="w-full">
          <Link href={ROUTES.adminLogin}>Go to admin sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="bg-card rounded-xl border p-6"
    >
      <FieldGroup>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">New password</FieldLabel>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        <Field data-invalid={!!errors.confirmPassword}>
          <FieldLabel htmlFor="confirmPassword">
            Confirm new password
          </FieldLabel>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            {...form.register("confirmPassword")}
          />
          <FieldError errors={[errors.confirmPassword]} />
        </Field>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Resetting…" : "Reset password"}
        </Button>
      </FieldGroup>
    </form>
  );
}
