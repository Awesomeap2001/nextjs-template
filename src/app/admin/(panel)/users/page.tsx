import { type Metadata } from "next";

import { UsersTable } from "./users-table";

export const metadata: Metadata = {
  title: "Users",
  description: "Browse and manage registered users.",
};

export default function AdminUsersPage() {
  return <UsersTable />;
}
