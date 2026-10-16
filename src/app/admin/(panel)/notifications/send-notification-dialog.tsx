"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { SendIcon } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { NotificationItem } from "@/components/notifications/notification-item";
import {
  MAX_NOTIFICATION_RECIPIENTS,
  sendNotificationSchema,
  type SendNotificationFormValues,
  type SendNotificationInput,
} from "@/validations/notifications";

import { useSendNotification } from "./use-sent-notifications";
import { UserMultiSelect, type PickedUser } from "./user-multi-select";

export function SendNotificationDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New notification</DialogTitle>
          <DialogDescription>
            Appears in the bell for the chosen users. Plain text only.
          </DialogDescription>
        </DialogHeader>
        {/* Mounts fresh per open (Radix unmounts closed content). */}
        <SendNotificationForm onSent={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SendNotificationForm({ onSent }: { onSent: () => void }) {
  const send = useSendNotification();
  // Chips need names/emails; the form itself only carries ids.
  const [picked, setPicked] = React.useState<PickedUser[]>([]);
  const [previewTime] = React.useState(() => new Date().toISOString());
  const form = useForm<
    SendNotificationFormValues,
    unknown,
    SendNotificationInput
  >({
    resolver: zodResolver(sendNotificationSchema),
    defaultValues: {
      title: "",
      body: "",
      link: "",
      audience: "all",
      userIds: [],
    },
  });
  const { errors, isSubmitting } = form.formState;
  const [audience, title, body] = useWatch({
    control: form.control,
    name: ["audience", "title", "body"],
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const state = await send.mutateAsync({
        ...values,
        // "all" ignores any users picked before switching the audience.
        userIds: values.audience === "selected" ? values.userIds : [],
      });
      toast.success(state.success);
      onSent();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FieldGroup>
        <Field data-invalid={!!errors.audience}>
          <FieldLabel htmlFor="notification-audience">Send to</FieldLabel>
          <Controller
            control={form.control}
            name="audience"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="notification-audience" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All users</SelectItem>
                  <SelectItem value="selected">Selected users</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
          {audience === "all" && (
            <FieldDescription>
              Existing users only — people who sign up later won&apos;t see it.
            </FieldDescription>
          )}
        </Field>

        {audience === "selected" && (
          <Field data-invalid={!!errors.userIds}>
            <FieldLabel>Recipients</FieldLabel>
            <Controller
              control={form.control}
              name="userIds"
              render={({ field }) => (
                <UserMultiSelect
                  value={picked}
                  max={MAX_NOTIFICATION_RECIPIENTS}
                  invalid={!!errors.userIds}
                  onChange={(users) => {
                    setPicked(users);
                    field.onChange(users.map((user) => user.id));
                  }}
                />
              )}
            />
            <FieldError errors={[errors.userIds]} />
          </Field>
        )}

        <Field data-invalid={!!errors.title}>
          <FieldLabel htmlFor="notification-title">Title</FieldLabel>
          <Input
            id="notification-title"
            maxLength={120}
            aria-invalid={!!errors.title}
            {...form.register("title")}
          />
          <FieldError errors={[errors.title]} />
        </Field>

        <Field data-invalid={!!errors.body}>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="notification-body">Message</FieldLabel>
            <span className="text-muted-foreground text-xs tabular-nums">
              {body.length}/1000
            </span>
          </div>
          <Textarea
            id="notification-body"
            rows={4}
            maxLength={1000}
            aria-invalid={!!errors.body}
            {...form.register("body")}
          />
          <FieldError errors={[errors.body]} />
        </Field>

        <Field data-invalid={!!errors.link}>
          <FieldLabel htmlFor="notification-link">Link (optional)</FieldLabel>
          <Input
            id="notification-link"
            placeholder="/blog"
            spellCheck={false}
            aria-invalid={!!errors.link}
            {...form.register("link")}
          />
          <FieldDescription>
            Internal path users go to when they click it.
          </FieldDescription>
          <FieldError errors={[errors.link]} />
        </Field>
      </FieldGroup>

      <div className="space-y-2">
        <p className="text-muted-foreground text-xs font-medium">Preview</p>
        <div className="pointer-events-none overflow-hidden rounded-lg border">
          <NotificationItem
            notification={{
              id: "preview",
              kind: "broadcast",
              type: "announcement",
              title: title.trim() || "Notification title",
              body: body.trim() || "Your message appears here.",
              link: null,
              readAt: null,
              createdAt: previewTime,
            }}
            onOpen={() => undefined}
          />
        </div>
      </div>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Spinner className="size-4" /> : <SendIcon />}
          {isSubmitting ? "Sending…" : "Send"}
        </Button>
      </DialogFooter>
    </form>
  );
}
