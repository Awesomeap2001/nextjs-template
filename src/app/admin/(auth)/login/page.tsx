import { type Metadata } from "next";
import { redirect } from "next/navigation";

import { getAdminSession } from "@/server/auth/admin";
import { db } from "@/server/db";
import { admins } from "@/server/db/schema";
import { AdminLoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Admin login",
  description: "Sign in to the admin panel.",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  if (await getAdminSession()) redirect("/admin");

  const rows = await db.select({ id: admins.id }).from(admins).limit(1);
  const needsBootstrap = rows.length === 0;

  return (
    <div className="bg-muted/30 flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="bg-foreground text-background grid size-10 place-items-center rounded-xl font-bold">
            A
          </div>
          <h1 className="text-2xl font-semibold">
            {needsBootstrap ? "Create first admin" : "Admin sign in"}
          </h1>
          <p className="text-muted-foreground text-sm">
            {needsBootstrap
              ? "No admins exist yet. Create the first one to get started."
              : "Restricted area — administrators only"}
          </p>
        </div>
        <AdminLoginForm bootstrap={needsBootstrap} />
      </div>
    </div>
  );
}
