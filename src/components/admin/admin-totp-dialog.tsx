"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CopyIcon } from "lucide-react";
import { useForm } from "react-hook-form";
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
import { Input } from "@/components/ui/input";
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
  const [setup, setSetup] = React.useState<{ secret: string; uri: string }>();

  const form = useForm<AdminTotpCodeInput>({
    resolver: zodResolver(adminTotpCodeSchema),
    defaultValues: { code: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onBegin = async () => {
    setPending(true);
    const result = await beginAdminTotpSetup();
    setPending(false);
    if (result.error || !result.secret || !result.uri) {
      toast.error(result.error ?? "Could not start setup");
      return;
    }
    setSetup({ secret: result.secret, uri: result.uri });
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
          1Password, Authy…). The next step shows a secret to add to it.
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
        <div className="grid gap-2">
          <span className="text-sm font-medium">Secret key</span>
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
          <p className="text-muted-foreground text-sm">
            Add this key to your authenticator app (choose
            &quot;time-based&quot; if asked), or{" "}
            <button
              type="button"
              className="underline underline-offset-4"
              onClick={() => copy(setup.uri)}
            >
              copy the otpauth link
            </button>
            .
          </p>
        </div>

        <Field data-invalid={!!errors.code}>
          <FieldLabel htmlFor="totp-code">Confirmation code</FieldLabel>
          <Input
            id="totp-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            aria-invalid={!!errors.code}
            {...form.register("code")}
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
