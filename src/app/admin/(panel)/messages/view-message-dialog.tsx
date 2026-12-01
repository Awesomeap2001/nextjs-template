"use client";

import * as React from "react";
import { ReplyIcon } from "lucide-react";
import { toast } from "sonner";

import { formatDateTime } from "@/lib/date";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type ContactStatus } from "@/validations/contact";

import { StatusBadge } from "./columns";
import { useSetMessageStatus, type ContactMessageRow } from "./use-messages";

export function ViewMessageDialog({
  open,
  onOpenChange,
  message,
  canManage,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message: ContactMessageRow | null;
  canManage: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        {/* Mounts fresh per open (Radix unmounts closed content). */}
        {message && <MessageView message={message} canManage={canManage} />}
      </DialogContent>
    </Dialog>
  );
}

function MessageView({
  message,
  canManage,
}: {
  message: ContactMessageRow;
  canManage: boolean;
}) {
  const setStatus = useSetMessageStatus();
  // Local copy so the select reflects the change immediately — the row prop
  // is a snapshot and won't update until the list refetches.
  const [status, setStatusLocal] = React.useState(String(message.status));

  return (
    <>
      <DialogHeader>
        <div className="flex items-start justify-between gap-3 pr-8">
          <DialogTitle className="text-lg leading-snug">
            {message.subject}
          </DialogTitle>
          <StatusBadge status={status} />
        </div>
        <DialogDescription className="sr-only">
          Contact message from {message.name}
        </DialogDescription>
      </DialogHeader>

      <div className="flex items-center gap-3">
        <Avatar>
          <AvatarFallback>
            {message.name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="grid gap-0.5 text-sm">
          <span className="leading-none font-medium">{message.name}</span>
          <a
            href={`mailto:${message.email}`}
            className="text-muted-foreground hover:text-foreground text-xs underline-offset-4 hover:underline"
          >
            {message.email}
          </a>
        </div>
        <span className="text-muted-foreground ml-auto text-xs whitespace-nowrap">
          {formatDateTime(message.createdAt)}
        </span>
      </div>

      <div className="bg-muted/50 max-h-80 overflow-y-auto rounded-lg border p-4 text-sm leading-7 whitespace-pre-wrap">
        {message.message}
      </div>

      <DialogFooter className="sm:items-center sm:justify-between">
        <Select
          value={status}
          onValueChange={(value) => {
            const previous = status;
            setStatusLocal(value);
            setStatus.mutate(
              { id: message.id, status: value as ContactStatus },
              {
                onSuccess: (state) => toast.success(state.success),
                onError: (err) => {
                  setStatusLocal(previous);
                  toast.error(err.message);
                },
              },
            );
          }}
          disabled={!canManage || setStatus.isPending}
        >
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="read">Read</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
          </SelectContent>
        </Select>
        <Button asChild variant="outline">
          <a
            href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
          >
            <ReplyIcon />
            Reply by email
          </a>
        </Button>
      </DialogFooter>
    </>
  );
}
