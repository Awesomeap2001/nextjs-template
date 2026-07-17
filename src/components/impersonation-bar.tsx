"use client";

import * as React from "react";
import {
  Loader2Icon,
  LogOutIcon,
  TimerIcon,
  VenetianMaskIcon,
} from "lucide-react";

import { stopImpersonation } from "@/actions/impersonation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface ImpersonationBarProps {
  name: string | null;
  email: string | null;
  image: string | null;
  /** ISO expiry of the impersonated session (the JWT's real `exp`). */
  expires: string;
}

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function ImpersonationBar({
  name,
  email,
  image,
  expires,
}: ImpersonationBarProps) {
  const expiresAt = React.useMemo(() => new Date(expires).getTime(), [expires]);
  const [remaining, setRemaining] = React.useState(
    () => expiresAt - Date.now(),
  );
  const [isExiting, startExit] = React.useTransition();

  React.useEffect(() => {
    const tick = setInterval(() => setRemaining(expiresAt - Date.now()), 1000);
    return () => clearInterval(tick);
  }, [expiresAt]);

  const expired = remaining <= 0;
  const label = name ?? email ?? "user";

  return (
    <div className="flex items-center justify-between gap-3 px-1 pt-1.5 text-amber-950 sm:px-2">
      <div className="flex min-w-0 items-center gap-2">
        <VenetianMaskIcon className="size-4 shrink-0" />
        <span className="hidden text-xs font-bold tracking-wider uppercase sm:inline">
          Impersonation mode
        </span>
        <span className="hidden text-amber-900/50 sm:inline">·</span>
        <Avatar className="size-6 shrink-0 ring-2 ring-amber-900/30">
          {image && <AvatarImage src={image} alt={label} />}
          <AvatarFallback className="bg-amber-950 text-[10px] text-amber-300">
            {label.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <span className="truncate text-sm font-semibold">{label}</span>
        {email && name && (
          <span className="hidden truncate text-xs text-amber-900/70 md:inline">
            {email}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div
          className="flex items-center gap-1 rounded-md bg-amber-950/10 px-2 py-1 font-mono text-xs font-medium tabular-nums"
          title="This session expires automatically"
        >
          <TimerIcon className="size-3" />
          {/* Server/client clocks differ by ms — self-corrects on the next tick. */}
          <span suppressHydrationWarning>
            {expired ? "Expired" : formatRemaining(remaining)}
          </span>
        </div>
        <Button
          size="sm"
          disabled={isExiting}
          onClick={() => startExit(() => stopImpersonation())}
          className="h-7 rounded-md bg-amber-950 px-3 text-xs font-semibold text-amber-50 hover:bg-amber-900"
        >
          {isExiting ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            <LogOutIcon />
          )}
          Exit
        </Button>
      </div>
    </div>
  );
}
