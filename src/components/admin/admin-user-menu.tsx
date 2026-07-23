"use client";

import {
  ChevronsUpDownIcon,
  KeyRoundIcon,
  LogOutIcon,
  MonitorSmartphoneIcon,
  ShieldCheckIcon,
  UserPenIcon,
} from "lucide-react";
import { useState } from "react";

import { adminLogout } from "@/actions/admin";
import { AdminChangePasswordDialog } from "@/components/admin/admin-change-password-dialog";
import { AdminProfileDialog } from "@/components/admin/admin-profile-dialog";
import { AdminSessionsDialog } from "@/components/admin/admin-sessions-dialog";
import { AdminTotpDialog } from "@/components/admin/admin-totp-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Top-right user dropdown for the admin topbar. Mirrors the sidebar `NavUser`
 * look (avatar + name/email + chevron) but renders as a standalone button so it
 * can live in the header instead of the sidebar footer.
 */
export function AdminUserMenu({
  name,
  email,
  role,
  totpEnabled,
  imageUrl,
  maxImageSizeMb,
}: {
  name: string | null | undefined;
  email: string;
  role: string;
  totpEnabled: boolean;
  imageUrl: string | null;
  maxImageSizeMb: number;
}) {
  const display = name ?? "Admin";
  const initials = (name ?? email).slice(0, 2).toUpperCase();
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [totpOpen, setTotpOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-auto gap-2 px-2 py-1.5">
            <Avatar className="size-8">
              {imageUrl && <AvatarImage src={imageUrl} alt={display} />}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="hidden text-left text-sm leading-tight sm:grid">
              <span className="truncate font-medium">{display}</span>
              <span className="text-muted-foreground truncate text-xs capitalize">
                {role}
              </span>
            </div>
            <ChevronsUpDownIcon className="text-muted-foreground size-4" />
          </Button>
        </DropdownMenuTrigger>
        {/* The menu closes on select and Radix hands focus back to the trigger —
          which would steal it from the dialog we just opened. */}
        <DropdownMenuContent
          align="end"
          sideOffset={4}
          className="w-56"
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <DropdownMenuLabel className="font-normal">
            <div className="grid gap-0.5">
              <span className="truncate text-sm font-medium">{display}</span>
              <span className="text-muted-foreground truncate text-xs">
                {email}
              </span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setProfileOpen(true)}>
            <UserPenIcon />
            Edit profile
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setPasswordOpen(true)}>
            <KeyRoundIcon />
            Change password
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setTotpOpen(true)}>
            <ShieldCheckIcon />
            Two-factor auth
            {totpEnabled && (
              <span className="text-muted-foreground ml-auto text-xs">On</span>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setSessionsOpen(true)}>
            <MonitorSmartphoneIcon />
            My sessions
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild variant="destructive">
            <form action={adminLogout}>
              <button type="submit" className="flex w-full items-center gap-2">
                <LogOutIcon />
                Log out
              </button>
            </form>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AdminProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        name={display}
        email={email}
        imageUrl={imageUrl}
        maxImageSizeMb={maxImageSizeMb}
      />
      <AdminChangePasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
      />
      <AdminTotpDialog
        open={totpOpen}
        onOpenChange={setTotpOpen}
        enabled={totpEnabled}
      />
      <AdminSessionsDialog open={sessionsOpen} onOpenChange={setSessionsOpen} />
    </>
  );
}
