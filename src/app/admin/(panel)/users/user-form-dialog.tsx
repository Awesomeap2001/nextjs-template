"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { DatePicker } from "@/components/date-picker";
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
  adminCreateUserSchema,
  adminEditUserFormSchema,
} from "@/validations/admin";

import { useCreateUser, useUpdateUser, type AdminUserRow } from "./use-users";

interface UserFormValues {
  name: string;
  email: string;
  dob?: string;
  password: string;
}

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AdminUserRow | null;
}

// One dialog for both modes: `user` null = add, set = edit.
export function UserFormDialog({
  open,
  onOpenChange,
  user,
}: UserFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{user ? "Edit user" : "Add user"}</DialogTitle>
          <DialogDescription>
            {user
              ? "Update the user's details. Leave the password blank to keep the current one."
              : "Create a user account. They can sign in with these credentials."}
          </DialogDescription>
        </DialogHeader>
        {/* Radix unmounts content on close, so the form mounts fresh per open. */}
        <UserForm user={user} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function UserForm({
  user,
  onClose,
}: {
  user: AdminUserRow | null;
  onClose: () => void;
}) {
  const isEdit = user !== null;
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const mutation = isEdit ? updateUser : createUser;

  const form = useForm<UserFormValues>({
    resolver: zodResolver(
      isEdit ? adminEditUserFormSchema : adminCreateUserSchema,
    ),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      dob: user?.dob ?? undefined,
      password: "",
    },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    const options = {
      onSuccess: (state: { success?: string }) => {
        toast.success(
          state.success ?? (isEdit ? "User updated" : "User created"),
        );
        onClose();
      },
      onError: (err: Error) => toast.error(err.message),
    };

    if (user) {
      updateUser.mutate({ ...values, id: user.id }, options);
    } else {
      createUser.mutate(values, options);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="user-name">Name</FieldLabel>
          <Input
            id="user-name"
            aria-invalid={!!errors.name}
            {...form.register("name")}
          />
          <FieldError errors={[errors.name]} />
        </Field>

        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="user-email">Email</FieldLabel>
          <Input
            id="user-email"
            type="email"
            aria-invalid={!!errors.email}
            {...form.register("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>

        <Field data-invalid={!!errors.dob}>
          <FieldLabel htmlFor="user-dob">Date of birth (optional)</FieldLabel>
          <Controller
            control={form.control}
            name="dob"
            render={({ field }) => (
              <DatePicker
                id="user-dob"
                value={field.value ? parseISO(field.value) : undefined}
                onChange={(date) =>
                  field.onChange(date ? format(date, "yyyy-MM-dd") : undefined)
                }
                disabledDates={{ after: new Date() }}
                endMonth={new Date()}
                aria-invalid={!!errors.dob}
              />
            )}
          />
          <FieldError errors={[errors.dob]} />
        </Field>

        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="user-password">
            {isEdit ? "New password (optional)" : "Password"}
          </FieldLabel>
          <PasswordInput
            id="user-password"
            aria-invalid={!!errors.password}
            placeholder={isEdit ? "Leave blank to keep current" : undefined}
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
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending
              ? "Saving…"
              : isEdit
                ? "Save changes"
                : "Create user"}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}
