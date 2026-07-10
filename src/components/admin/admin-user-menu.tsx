"use client";

import { ChevronsUpDownIcon, KeyRoundIcon, LogOutIcon } from "lucide-react";
import { useState } from "react";

import { adminLogout } from "@/actions/admin";
import { AdminChangePasswordDialog } from "@/components/admin/admin-change-password-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
}: {
  name: string | null | undefined;
  email: string;
  role: string;
}) {
  const display = name ?? "Admin";
  const initials = (name ?? email).slice(0, 2).toUpperCase();
  const [passwordOpen, setPasswordOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-auto gap-2 px-2 py-1.5">
            <Avatar className="size-8 rounded-lg">
              <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
            </Avatar>
            <div className="hidden text-left text-sm leading-tight sm:grid">
              <span className="truncate font-medium">{display}</span>
              <span className="text-muted-foreground truncate text-xs">
                {email}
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
              {/* <span className="text-muted-foreground truncate text-xs capitalize">
              {role}
            </span> */}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setPasswordOpen(true)}>
            <KeyRoundIcon />
            Change password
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

      <AdminChangePasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
      />
    </>
  );
}
