"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateAdminProfile } from "@/actions/admin";
import { api } from "@/lib/api-client";
import { ImageCropDialog } from "@/components/image-crop-dialog";
import { ImageDropzone } from "@/components/image-dropzone";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import {
  adminProfileSchema,
  type AdminProfileInput,
} from "@/validations/admin";

// Lives in its own component so it mounts fresh with `DialogContent` per open.
function ProfileForm({
  name,
  email,
  imageUrl,
  maxImageSizeMb,
  onDone,
}: {
  name: string;
  email: string;
  imageUrl: string | null;
  maxImageSizeMb: number;
  onDone: () => void;
}) {
  const router = useRouter();
  const [showDropzone, setShowDropzone] = React.useState(false);
  const [pickedFile, setPickedFile] = React.useState<File | null>(null);
  const [avatarPending, setAvatarPending] = React.useState(false);
  const initials = (name || email).slice(0, 2).toUpperCase();

  const form = useForm<AdminProfileInput>({
    resolver: zodResolver(adminProfileSchema),
    defaultValues: { name },
  });
  const { errors, isSubmitting } = form.formState;

  const uploadAvatar = async (file: File) => {
    setAvatarPending(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      await api.post("/admin/me/avatar", formData);
      setPickedFile(null);
      setShowDropzone(false);
      toast.success("Avatar updated");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setAvatarPending(false);
    }
  };

  const removeAvatar = async () => {
    setAvatarPending(true);
    try {
      await api.delete("/admin/me/avatar");
      toast.success("Avatar removed");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Remove failed");
    } finally {
      setAvatarPending(false);
    }
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await updateAdminProfile(values);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success(result.success ?? "Profile updated");
      router.refresh();
      onDone();
    }
  });

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-4">
        <div className="relative">
          <Avatar className="size-16">
            {imageUrl && <AvatarImage src={imageUrl} alt={name} />}
            <AvatarFallback className="text-lg">{initials}</AvatarFallback>
          </Avatar>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label="Change avatar"
            className="border-background absolute -right-1 -bottom-1 size-6 rounded-full border-2 shadow-sm"
            disabled={avatarPending}
            onClick={() => setShowDropzone((v) => !v)}
          >
            <PencilIcon className="size-3" />
          </Button>
        </div>
        <div className="grid gap-0.5">
          <span className="font-medium">{name}</span>
          <span className="text-muted-foreground text-sm">{email}</span>
        </div>
        {imageUrl && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive ml-auto"
            disabled={avatarPending}
            onClick={removeAvatar}
          >
            <Trash2Icon />
            {avatarPending ? "Working…" : "Remove"}
          </Button>
        )}
      </div>

      {showDropzone && (
        <ImageDropzone
          onFileSelected={setPickedFile}
          maxSizeMb={maxImageSizeMb}
          disabled={avatarPending}
          className="py-5"
        />
      )}

      <ImageCropDialog
        file={pickedFile}
        circular
        title="Crop avatar"
        onCropped={uploadAvatar}
        onClose={() => setPickedFile(null)}
      />

      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="admin-profile-name">Name</FieldLabel>
            <Input
              id="admin-profile-name"
              aria-invalid={!!errors.name}
              {...form.register("name")}
            />
            <FieldError errors={[errors.name]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="admin-profile-email">Email</FieldLabel>
            <Input id="admin-profile-email" value={email} disabled readOnly />
            <FieldDescription>
              Your email is your login identity and can&apos;t be changed.
            </FieldDescription>
          </Field>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </div>
  );
}

/**
 * Edit-profile modal for the signed-in admin (avatar + name; email locked).
 * Controlled by the caller (`AdminUserMenu`) so a dropdown item can open it —
 * the dropdown closes on select, which would unmount an internal trigger.
 */
export function AdminProfileDialog({
  open,
  onOpenChange,
  name,
  email,
  imageUrl,
  maxImageSizeMb,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  email: string;
  imageUrl: string | null;
  maxImageSizeMb: number;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Update your display name and avatar.
          </DialogDescription>
        </DialogHeader>
        <ProfileForm
          name={name}
          email={email}
          imageUrl={imageUrl}
          maxImageSizeMb={maxImageSizeMb}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
