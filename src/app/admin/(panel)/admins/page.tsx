import { type Metadata } from "next";

import { requireAdmin } from "@/server/auth/admin";
import { listAdmins } from "@/services/admin";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateAdminForm, DeleteAdminButton } from "./admin-forms";

export const metadata: Metadata = {
  title: "Admins",
  description: "Create and manage admin accounts.",
};

export default async function AdminsPage() {
  const current = await requireAdmin();
  // Creating/deleting admins is superadmin-only; the actions enforce this
  // server-side too — hiding the controls is just honest UI.
  const isSuperAdmin = current.role === "superadmin";

  const rows = await listAdmins();

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Admins</h1>
        <p className="text-muted-foreground">
          Manage who can access the admin panel.
        </p>
      </div>

      {isSuperAdmin && <CreateAdminForm />}

      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="w-0 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {row.email}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="capitalize">
                    {row.role}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {row.id === current.id ? (
                    <span className="text-muted-foreground text-xs">You</span>
                  ) : isSuperAdmin ? (
                    <DeleteAdminButton id={row.id} email={row.email} />
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
