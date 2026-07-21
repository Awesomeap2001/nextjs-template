"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { CopyIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import {
  beginAdminTotpSetup,
  confirmAdminTotpSetup,
  disableAdminTotp,
} from "@/actions/admin";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { PasswordInput } from "@/components/ui/password-input";
import {
  adminTotpCodeSchema,
  disableAdminTotpSchema,
  type AdminTotpCodeInput,
  type DisableAdminTotpInput,
} from "@/validations/admin";

function SetupForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);
  const [setup, setSetup] = React.useState<{
    secret: string;
    uri: string;
    qr: string;
  }>();

  const form = useForm<AdminTotpCodeInput>({
    resolver: zodResolver(adminTotpCodeSchema),
    defaultValues: { code: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onBegin = async () => {
    setPending(true);
    const result = await beginAdminTotpSetup();
    setPending(false);
    if (result.error || !result.secret || !result.uri || !result.qr) {
      toast.error(result.error ?? "Could not start setup");
      return;
    }
    setSetup({ secret: result.secret, uri: result.uri, qr: result.qr });
  };

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    toast.success("Copied");
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await confirmAdminTotpSetup(values);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success(result.success ?? "Two-factor authentication enabled");
      router.refresh();
      onDone();
    }
  });

  if (!setup) {
    return (
      <div className="grid gap-4">
        <p className="text-muted-foreground text-sm">
          You&apos;ll need an authenticator app (Google Authenticator,
          1Password, Authy…). The next step shows a QR code to scan with it.
        </p>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button onClick={onBegin} disabled={pending}>
            {pending ? "Please wait…" : "Start setup"}
          </Button>
        </DialogFooter>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <div className="grid justify-items-center gap-2">
          {/* Plain <img>: the QR is a data URL, next/image adds nothing. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={setup.qr}
            alt="Scan this QR code with your authenticator app"
            className="size-40 rounded-lg border bg-white p-2"
          />
          <p className="text-muted-foreground text-center text-sm">
            Scan with your authenticator app (Google Authenticator, 1Password,
            Authy…).
          </p>
        </div>

        <div className="grid gap-2">
          <span className="text-sm font-medium">
            Can&apos;t scan? Enter the key manually
          </span>
          <div className="flex items-center gap-2">
            <code className="bg-muted min-w-0 flex-1 truncate rounded-md px-3 py-2 font-mono text-sm">
              {setup.secret}
            </code>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => copy(setup.secret)}
            >
              <CopyIcon />
              <span className="sr-only">Copy secret</span>
            </Button>
          </div>
        </div>

        <Field data-invalid={!!errors.code}>
          <FieldLabel htmlFor="totp-code">Confirmation code</FieldLabel>
          <Controller
            control={form.control}
            name="code"
            render={({ field }) => (
              <InputOTP
                id="totp-code"
                maxLength={6}
                pattern={REGEXP_ONLY_DIGITS}
                autoComplete="one-time-code"
                aria-invalid={!!errors.code}
                value={field.value}
                onChange={field.onChange}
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
        </Field>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Verifying…" : "Enable 2FA"}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}

function DisableForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const form = useForm<DisableAdminTotpInput>({
    resolver: zodResolver(disableAdminTotpSchema),
    defaultValues: { password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await disableAdminTotp(values);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success(result.success ?? "Two-factor authentication disabled");
      router.refresh();
      onDone();
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="totp-password">Password</FieldLabel>
          <PasswordInput
            id="totp-password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" variant="destructive" disabled={isSubmitting}>
            {isSubmitting ? "Please wait…" : "Disable 2FA"}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}

/**
 * Manage TOTP 2FA for the signed-in admin. Controlled by the caller
 * (`AdminUserMenu`) for the same dropdown-focus reason as the password dialog.
 */
export function AdminTotpDialog({
  open,
  onOpenChange,
  enabled,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  enabled: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Two-factor authentication</DialogTitle>
          <DialogDescription>
            {enabled
              ? "2FA is enabled. Enter your password to turn it off."
              : "Protect your admin account with a code from an authenticator app."}
          </DialogDescription>
        </DialogHeader>
        {enabled ? (
          <DisableForm onDone={() => onOpenChange(false)} />
        ) : (
          <SetupForm onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}
