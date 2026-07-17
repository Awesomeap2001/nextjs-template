import { type Metadata } from "next";

import { UsersTable } from "./users-table";

export const metadata: Metadata = {
  title: "Users",
  description: "Browse and manage registered users.",
};

export default function AdminUsersPage() {
  // Auth is gated by `proxy.ts` + the `(panel)` layout's `requireAdmin()`.
  // The table itself fetches client-side via TanStack Query against
  // `/api/admin/users`, which does its own session check.
  return <UsersTable />;
}
