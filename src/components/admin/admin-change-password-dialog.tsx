"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";

import { changeAdminPassword, type AdminActionState } from "@/actions/admin";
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
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : "Change password"}
    </Button>
  );
}

/**
 * The form itself. Lives in its own component so it mounts/unmounts with
 * `DialogContent` — that resets `useActionState` (and any stale error) every
 * time the dialog is reopened.
 */
function ChangePasswordFields({ onDone }: { onDone: () => void }) {
  const [state, formAction] = useActionState<AdminActionState, FormData>(
    changeAdminPassword,
    {},
  );

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      onDone();
    }
  }, [state.success, onDone]);

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="currentPassword">Current password</Label>
        <PasswordInput
          id="currentPassword"
          name="currentPassword"
          autoComplete="current-password"
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="newPassword">New password</Label>
        <PasswordInput
          id="newPassword"
          name="newPassword"
          autoComplete="new-password"
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          required
        />
      </div>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </DialogClose>
        <SubmitButton />
      </DialogFooter>
    </form>
  );
}

/**
 * Change-password modal for the signed-in admin. Controlled by the caller
 * (`AdminUserMenu`) so a dropdown item can open it — the dropdown closes on
 * select, which would unmount an internal `DialogTrigger`.
 */
export function AdminChangePasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change password</DialogTitle>
          <DialogDescription>
            Enter your current password, then choose a new one (min 8
            characters).
          </DialogDescription>
        </DialogHeader>
        <ChangePasswordFields onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
