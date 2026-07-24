"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { DatePicker } from "@/components/date-picker";
import { ImageCropDialog } from "@/components/image-crop-dialog";
import { ImageDropzone } from "@/components/image-dropzone";
import { ImagePreviewDialog } from "@/components/image-preview";

import { resendVerificationEmail } from "@/actions/email-verification";
import {
  changePassword,
  deleteAccount,
  signOutOtherDevices,
  updateProfile,
} from "@/actions/profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type UpdateProfileInput,
} from "@/validations/profile";

export function AvatarCard({
  name,
  email,
  imageUrl,
  maxImageSizeMb,
}: {
  name: string | null;
  email: string | null;
  imageUrl: string | null;
  maxImageSizeMb: number;
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [pickedFile, setPickedFile] = React.useState<File | null>(null);
  const initials = (name ?? email ?? "U").slice(0, 2).toUpperCase();

  const upload = async (file: File) => {
    setPending(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      await api.post("/me/avatar", formData);
      setPickedFile(null);
      toast.success("Avatar updated");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setPending(false);
    }
  };

  const onRemove = async () => {
    setPending(true);
    try {
      await api.delete("/me/avatar");
      setPickerOpen(false);
      toast.success("Avatar removed");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Remove failed");
    } finally {
      setPending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
        <CardDescription>Your account information.</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center gap-4">
        <div className="relative">
          <button
            type="button"
            aria-label="View avatar"
            disabled={!imageUrl}
            onClick={() => setPreviewOpen(true)}
            className={cn("block rounded-full", imageUrl && "cursor-zoom-in")}
          >
            <Avatar className="size-20">
              {imageUrl && <AvatarImage src={imageUrl} alt={name ?? ""} />}
              <AvatarFallback className="text-xl">{initials}</AvatarFallback>
            </Avatar>
          </button>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Edit avatar"
            className="border-background absolute -right-1 -bottom-1 size-7 rounded-full border-2 shadow-sm"
            onClick={() => setPickerOpen(true)}
          >
            <PencilIcon className="size-3.5" />
          </Button>
        </div>
        <div className="grid gap-0.5">
          <span className="font-medium">{name ?? "—"}</span>
          <span className="text-muted-foreground text-sm">{email}</span>
        </div>

        <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Change avatar</DialogTitle>
              <DialogDescription>
                Pick a new profile photo — you can crop it before saving.
              </DialogDescription>
            </DialogHeader>
            <ImageDropzone
              onFileSelected={(file) => {
                setPickerOpen(false);
                setPickedFile(file);
              }}
              maxSizeMb={maxImageSizeMb}
              disabled={pending}
            />
            {imageUrl && (
              <Button
                variant="ghost"
                className="text-destructive hover:text-destructive"
                disabled={pending}
                onClick={onRemove}
              >
                <Trash2Icon />
                {pending ? "Removing…" : "Remove current photo"}
              </Button>
            )}
          </DialogContent>
        </Dialog>

        <ImageCropDialog
          file={pickedFile}
          circular
          title="Crop avatar"
          onCropped={upload}
          onClose={() => setPickedFile(null)}
        />

        {imageUrl && (
          <ImagePreviewDialog
            images={[{ src: imageUrl, alt: name ?? "Avatar" }]}
            open={previewOpen}
            onOpenChange={setPreviewOpen}
          />
        )}
      </CardContent>
    </Card>
  );
}

export function VerifyEmailCard() {
  const [sending, setSending] = React.useState(false);

  const onResend = async () => {
    setSending(true);
    const result = await resendVerificationEmail();
    setSending(false);
    if (result.error) toast.error(result.error);
    else toast.success(result.success ?? "Verification link sent");
  };

  return (
    <Card className="border-amber-500/40">
      <CardHeader>
        <CardTitle>Verify your email</CardTitle>
        <CardDescription>
          Your email address hasn&apos;t been verified yet. Check your inbox for
          the link, or request a new one.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" disabled={sending} onClick={onResend}>
          {sending ? "Sending…" : "Resend verification email"}
        </Button>
      </CardContent>
    </Card>
  );
}

export function SessionsCard() {
  const [pending, setPending] = React.useState(false);

  const onSignOutOthers = async () => {
    setPending(true);
    const result = await signOutOtherDevices();
    setPending(false);
    if (result.error) toast.error(result.error);
    else toast.success(result.success ?? "Other devices signed out");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sessions</CardTitle>
        <CardDescription>
          Signed in somewhere you don&apos;t recognize? Sign out everywhere
          else. This device stays signed in.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" disabled={pending} onClick={onSignOutOthers}>
          {pending ? "Signing out…" : "Sign out other devices"}
        </Button>
      </CardContent>
    </Card>
  );
}

export function EditProfileForm({
  name,
  dob,
}: {
  name: string;
  dob: string | null;
}) {
  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name, dob: dob ?? undefined },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await updateProfile(values);
    if (result.error) toast.error(result.error);
    else toast.success(result.success ?? "Profile updated");
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit profile</CardTitle>
        <CardDescription>
          Update your display name and date of birth.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                aria-invalid={!!errors.name}
                {...form.register("name")}
              />
              <FieldError errors={[errors.name]} />
            </Field>

            <Field data-invalid={!!errors.dob}>
              <FieldLabel htmlFor="dob">Date of birth</FieldLabel>
              <Controller
                control={form.control}
                name="dob"
                render={({ field }) => (
                  <DatePicker
                    id="dob"
                    value={field.value ? parseISO(field.value) : undefined}
                    onChange={(date) =>
                      field.onChange(
                        date ? format(date, "yyyy-MM-dd") : undefined,
                      )
                    }
                    disabledDates={{ after: new Date() }}
                    endMonth={new Date()}
                    aria-invalid={!!errors.dob}
                  />
                )}
              />
              <FieldError errors={[errors.dob]} />
            </Field>

            <div>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

export function ChangePasswordForm() {
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await changePassword(values);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success(result.success ?? "Password changed");
      form.reset();
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>Change the password you sign in with.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.currentPassword}>
              <FieldLabel htmlFor="currentPassword">
                Current password
              </FieldLabel>
              <PasswordInput
                id="currentPassword"
                autoComplete="current-password"
                aria-invalid={!!errors.currentPassword}
                {...form.register("currentPassword")}
              />
              <FieldError errors={[errors.currentPassword]} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.newPassword}>
                <FieldLabel htmlFor="newPassword">New password</FieldLabel>
                <PasswordInput
                  id="newPassword"
                  autoComplete="new-password"
                  aria-invalid={!!errors.newPassword}
                  {...form.register("newPassword")}
                />
                <FieldError errors={[errors.newPassword]} />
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
            </div>

            <div>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : "Change password"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

export function DeleteAccountCard() {
  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="text-destructive">Delete account</CardTitle>
        <CardDescription>
          Permanently delete your account and sign out. This cannot be undone.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">
              <Trash2Icon />
              Delete my account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently deletes your account and signs you out. This
                action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <form action={deleteAccount}>
                <AlertDialogAction type="submit">
                  Delete account
                </AlertDialogAction>
              </form>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
