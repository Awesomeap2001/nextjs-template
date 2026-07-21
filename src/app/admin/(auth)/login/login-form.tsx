"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { adminLogin, adminVerifyTotp, bootstrapAdmin } from "@/actions/admin";
import { ROUTES } from "@/constants";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { PasswordInput } from "@/components/ui/password-input";
import {
  adminLoginSchema,
  adminTotpCodeSchema,
  newAdminSchema,
  type AdminLoginInput,
  type AdminTotpCodeInput,
  type NewAdminInput,
} from "@/validations/admin";

export function AdminLoginForm({ bootstrap }: { bootstrap: boolean }) {
  return bootstrap ? <BootstrapForm /> : <LoginForm />;
}

function LoginForm() {
  const [totpStep, setTotpStep] = useState(false);
  const form = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await adminLogin(values);
    if (result?.error) toast.error(result.error);
    else if (result?.requiresTotp) setTotpStep(true);
  });

  if (totpStep) return <TotpForm onExpired={() => setTotpStep(false)} />;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="bg-card rounded-xl border p-6"
    >
      <FieldGroup>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            {...form.register("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>

        <Field data-invalid={!!errors.password}>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Link
              href={ROUTES.adminForgotPassword}
              className="text-muted-foreground hover:text-foreground text-sm underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Please wait…" : "Sign in"}
        </Button>
      </FieldGroup>
    </form>
  );
}

function TotpForm({ onExpired }: { onExpired: () => void }) {
  const form = useForm<AdminTotpCodeInput>({
    resolver: zodResolver(adminTotpCodeSchema),
    defaultValues: { code: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await adminVerifyTotp(values);
    if (result?.error) {
      toast.error(result.error);
      // Pending token gone (expired/cleared) → back to the password step.
      if (result.error.includes("expired")) onExpired();
      else form.reset();
    }
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="bg-card rounded-xl border p-6"
    >
      <FieldGroup>
        <Field data-invalid={!!errors.code}>
          <FieldLabel htmlFor="code">Authentication code</FieldLabel>
          <Controller
            control={form.control}
            name="code"
            render={({ field }) => (
              <InputOTP
                id="code"
                maxLength={6}
                pattern={REGEXP_ONLY_DIGITS}
                autoComplete="one-time-code"
                autoFocus
                aria-invalid={!!errors.code}
                value={field.value}
                onChange={field.onChange}
                // Last digit typed = submit — no extra click.
                onComplete={() => void onSubmit()}
                containerClassName="justify-center"
              >
                <InputOTPGroup>
                  {Array.from({ length: 6 }, (_, index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      className="size-10 text-base"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            )}
          />
          <FieldError errors={[errors.code]} />
          <p className="text-muted-foreground text-center text-sm">
            Enter the 6-digit code from your authenticator app.
          </p>
        </Field>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Please wait…" : "Verify"}
        </Button>
      </FieldGroup>
    </form>
  );
}

function BootstrapForm() {
  const form = useForm<NewAdminInput>({
    resolver: zodResolver(newAdminSchema),
    defaultValues: { name: "", email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await bootstrapAdmin(values);
    if (result?.error) toast.error(result.error);
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="bg-card rounded-xl border p-6"
    >
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input
            id="name"
            autoComplete="name"
            aria-invalid={!!errors.name}
            {...form.register("name")}
          />
          <FieldError errors={[errors.name]} />
        </Field>

        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            {...form.register("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>

        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Please wait…" : "Create admin & continue"}
        </Button>
      </FieldGroup>
    </form>
  );
}
