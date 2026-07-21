import { type Metadata } from "next";
import { redirect } from "next/navigation";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROUTES } from "@/constants";
import { auth } from "@/server/auth";
import { getUserById } from "@/services/user";
import {
  ChangePasswordForm,
  DeleteAccountCard,
  EditProfileForm,
  SessionsCard,
  VerifyEmailCard,
} from "./profile-form";

export const metadata: Metadata = {
  title: "Profile",
  description: "Manage your account details and security.",
};

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect(ROUTES.signIn);

  const user = await getUserById(session.user.id);
  if (!user) redirect(ROUTES.signIn);

  const initials = (user.name ?? user.email ?? "U").slice(0, 2).toUpperCase();

  return (
    <div className="container mx-auto max-w-2xl space-y-8 px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="text-muted-foreground">
          Manage your account details and security.
        </p>
      </div>

      {!user.emailVerified && <VerifyEmailCard />}

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Your account information.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <Avatar className="size-14">
            <AvatarFallback className="text-lg">{initials}</AvatarFallback>
          </Avatar>
          <div className="grid gap-0.5">
            <span className="font-medium">{user.name ?? "—"}</span>
            <span className="text-muted-foreground text-sm">{user.email}</span>
          </div>
        </CardContent>
      </Card>

      <EditProfileForm name={user.name ?? ""} />

      {/* Password card only applies to credential (email/password) accounts. */}
      {user.passwordHash ? <ChangePasswordForm /> : null}

      <SessionsCard />

      <DeleteAccountCard />
    </div>
  );
}
