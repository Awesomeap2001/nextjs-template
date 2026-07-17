"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  adminCreateAdminSchema,
  adminEditAdminFormSchema,
  type AdminRole,
} from "@/validations/admin";

import { useCreateAdmin, useUpdateAdmin, type AdminRow } from "./use-admins";

interface AdminFormValues {
  name: string;
  email: string;
  role: AdminRole;
  password: string;
}

interface AdminFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  admin: AdminRow | null;
  currentAdminId: string;
}

// One dialog for both modes: `admin` null = add, set = edit.
export function AdminFormDialog({
  open,
  onOpenChange,
  admin,
  currentAdminId,
}: AdminFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{admin ? "Edit admin" : "Add admin"}</DialogTitle>
          <DialogDescription>
            {admin
              ? "Update the admin's details. Leave the password blank to keep the current one."
              : "New admins can sign in at /admin/login with these credentials."}
          </DialogDescription>
        </DialogHeader>
        {/* Radix unmounts content on close, so the form mounts fresh per open. */}
        <AdminForm
          admin={admin}
          currentAdminId={currentAdminId}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function AdminForm({
  admin,
  currentAdminId,
  onClose,
}: {
  admin: AdminRow | null;
  currentAdminId: string;
  onClose: () => void;
}) {
  const isEdit = admin !== null;
  const isSelf = isEdit && admin.id === currentAdminId;
  const createAdmin = useCreateAdmin();
  const updateAdmin = useUpdateAdmin();
  const mutation = isEdit ? updateAdmin : createAdmin;
  const [serverError, setServerError] = React.useState<string | null>(null);

  const form = useForm<AdminFormValues>({
    resolver: zodResolver(
      isEdit ? adminEditAdminFormSchema : adminCreateAdminSchema,
    ),
    defaultValues: {
      name: admin?.name ?? "",
      email: admin?.email ?? "",
      role: admin?.role === "superadmin" ? "superadmin" : "admin",
      password: "",
    },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setServerError(null);
    const options = {
      onSuccess: (state: { success?: string }) => {
        toast.success(
          state.success ?? (isEdit ? "Admin updated" : "Admin created"),
        );
        onClose();
      },
      onError: (err: Error) => setServerError(err.message),
    };

    if (admin) {
      updateAdmin.mutate({ ...values, id: admin.id }, options);
    } else {
      createAdmin.mutate(values, options);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="admin-name">Name</FieldLabel>
          <Input
            id="admin-name"
            aria-invalid={!!errors.name}
            {...form.register("name")}
          />
          <FieldError errors={[errors.name]} />
        </Field>

        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="admin-email">Email</FieldLabel>
          <Input
            id="admin-email"
            type="email"
            aria-invalid={!!errors.email}
            {...form.register("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>

        <Field data-invalid={!!errors.role}>
          <FieldLabel htmlFor="admin-role">Role</FieldLabel>
          <Controller
            control={form.control}
            name="role"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSelf}
              >
                <SelectTrigger
                  id="admin-role"
                  className="w-full"
                  aria-invalid={!!errors.role}
                >
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="superadmin">Superadmin</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
          {isSelf && (
            <FieldDescription>
              You cannot change your own role.
            </FieldDescription>
          )}
          <FieldError errors={[errors.role]} />
        </Field>

        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="admin-password">
            {isEdit ? "New password (optional)" : "Password"}
          </FieldLabel>
          <PasswordInput
            id="admin-password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            placeholder={isEdit ? "Leave blank to keep current" : undefined}
            {...form.register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        {serverError && <FieldError>{serverError}</FieldError>}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending
              ? "Saving…"
              : isEdit
                ? "Save changes"
                : "Create admin"}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}
