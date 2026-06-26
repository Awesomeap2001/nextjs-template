import { type Metadata } from "next";

import { requireAdmin } from "@/server/auth/admin";
import { UsersTable } from "./users-table";

export const metadata: Metadata = {
  title: "Users",
  description: "Browse and manage registered users.",
};

export default async function AdminUsersPage() {
  // Server gate (defense in depth alongside `proxy.ts`). The table itself
  // fetches client-side via TanStack Query against `/api/admin/users`.
  await requireAdmin();

  return (
    <div className="mx-auto max-w-5xl">
      <UsersTable />
    </div>
  );
}
