import { type ColumnDef } from "@/components/ui/data-table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

import { type AdminUserRow } from "./use-users";

/** Column definitions for the admin users `DataTable`. */
export const columns: ColumnDef<AdminUserRow>[] = [
  {
    id: "name",
    header: "Name",
    accessorKey: "name",
    enableSorting: true,
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <Avatar size="sm">
          {row.image && <AvatarImage src={row.image} alt={row.name ?? ""} />}
          <AvatarFallback>
            {(row.name ?? row.email).charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <span className="font-medium">{row.name ?? "—"}</span>
      </div>
    ),
  },
  {
    id: "email",
    header: "Email",
    accessorKey: "email",
    enableSorting: true,
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.email}</span>
    ),
  },
  {
    id: "emailVerified",
    header: "Status",
    accessorKey: "emailVerified",
    enableSorting: true,
    cell: ({ row }) =>
      row.emailVerified ? (
        <Badge variant="secondary">Verified</Badge>
      ) : (
        <Badge variant="outline">Unverified</Badge>
      ),
  },
];
