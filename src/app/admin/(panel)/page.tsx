import { type Metadata } from "next";
import { UsersIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";

import { requireAdmin } from "@/server/auth/admin";
import { db } from "@/server/db";
import { admins, users } from "@/server/db/schema";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Overview of users and admins.",
};

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();

  const userRows = await db.select({ id: users.id }).from(users);
  const adminRows = await db.select({ id: admins.id }).from(admins);

  const stats = [
    {
      label: "Total users",
      value: userRows.length,
      href: undefined,
      icon: UsersIcon,
    },
    {
      label: "Total admins",
      value: adminRows.length,
      href: "/admin/admins",
      icon: ShieldCheckIcon,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {admin.email}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {stats.map((stat) => {
          const card = (
            <Card className="transition-colors hover:border-foreground/20">
              <CardHeader>
                <CardDescription className="flex items-center gap-2">
                  <stat.icon className="size-4" />
                  {stat.label}
                </CardDescription>
                <CardTitle className="text-3xl">{stat.value}</CardTitle>
              </CardHeader>
            </Card>
          );
          return stat.href ? (
            <Link key={stat.label} href={stat.href}>
              {card}
            </Link>
          ) : (
            <div key={stat.label}>{card}</div>
          );
        })}
      </div>
    </div>
  );
}
