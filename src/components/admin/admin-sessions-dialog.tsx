"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";

import {
  revokeAdminSession,
  revokeOtherAdminSessions,
  type AdminActionState,
} from "@/actions/admin";
import { api } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { type ApiResponse } from "@/server/api/response";

interface SessionRow {
  id: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

const sessionsKeys = {
  all: ["admin", "sessions"] as const,
  list: (adminId?: string) => [...sessionsKeys.all, adminId ?? "self"] as const,
};

async function fetchSessions(adminId?: string): Promise<SessionRow[]> {
  const { data } = await api.get<ApiResponse<{ rows: SessionRow[] }>>(
    "/admin/sessions",
    { params: { adminId } },
  );
  return data.data?.rows ?? [];
}

async function unwrap(state: AdminActionState) {
  if (state.error) throw new Error(state.error);
  return state;
}

function formatDateTime(value: string) {
  return format(new Date(value), "dd MMM yyyy, hh:mm a");
}

/**
 * Active-sessions list with remote revoke, opened from the admins-table row
 * menu (superadmin, any admin) or the topbar user menu (own sessions —
 * `adminId` omitted). Revoking a session signs that device out instantly.
 */
export function AdminSessionsDialog({
  open,
  onOpenChange,
  adminId,
  adminLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Whose sessions — omit for the signed-in admin's own. */
  adminId?: string;
  /** Name/email shown in the description when viewing another admin. */
  adminLabel?: string;
}) {
  const queryClient = useQueryClient();
  const { data: sessions, isLoading } = useQuery({
    queryKey: sessionsKeys.list(adminId),
    queryFn: () => fetchSessions(adminId),
    enabled: open,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: sessionsKeys.all });

  const revokeOne = useMutation({
    mutationFn: (id: string) => revokeAdminSession(id).then(unwrap),
    onSuccess: (state) => {
      toast.success(state.success ?? "Session revoked");
      void invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const revokeOthers = useMutation({
    mutationFn: () => revokeOtherAdminSessions().then(unwrap),
    onSuccess: (state) => {
      toast.success(state.success ?? "Signed out everywhere else");
      void invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const pending = revokeOne.isPending || revokeOthers.isPending;
  const hasOtherSessions = (sessions ?? []).some((s) => !s.isCurrent);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Active sessions</DialogTitle>
          <DialogDescription>
            {adminLabel
              ? `Signed-in devices for ${adminLabel}.`
              : "Your signed-in devices."}{" "}
            Revoking one signs it out instantly.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : (sessions ?? []).length === 0 ? (
          <p className="text-muted-foreground py-6 text-center text-sm">
            No active sessions.
          </p>
        ) : (
          <ul className="grid max-h-96 gap-2 overflow-y-auto">
            {(sessions ?? []).map((session) => (
              <li
                key={session.id}
                className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2"
              >
                <div className="grid gap-0.5 text-sm">
                  <span className="flex items-center gap-2">
                    Signed in {formatDateTime(session.createdAt)}
                    {session.isCurrent && (
                      <Badge variant="outline">This device</Badge>
                    )}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    Expires {formatDateTime(session.expiresAt)}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  disabled={session.isCurrent || pending}
                  onClick={() => revokeOne.mutate(session.id)}
                >
                  Revoke
                </Button>
              </li>
            ))}
          </ul>
        )}

        {/* Bulk sign-out only applies to the caller's own sessions. */}
        {!adminId && hasOtherSessions && (
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => revokeOthers.mutate()}
          >
            Sign out my other sessions
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
