import { type Metadata } from "next";
import { redirect } from "next/navigation";

import { ROUTES } from "@/constants";
import { env } from "@/lib/env";
import { auth } from "@/server/auth";
import { getMediaUrl } from "@/server/storage";
import { getUserById } from "@/services/user";
import {
  AvatarCard,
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

  return (
    <div className="container mx-auto max-w-2xl space-y-8 px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="text-muted-foreground">
          Manage your account details and security.
        </p>
      </div>

      {!user.emailVerified && <VerifyEmailCard />}

      <AvatarCard
        name={user.name}
        email={user.email}
        imageUrl={getMediaUrl(user.image)}
        maxImageSizeMb={env.STORAGE_MAX_FILE_SIZE_MB}
      />

      <EditProfileForm name={user.name ?? ""} dob={user.dob} />

      {/* Password card only applies to credential (email/password) accounts. */}
      {user.passwordHash ? <ChangePasswordForm /> : null}

      <SessionsCard />

      <DeleteAccountCard />
    </div>
  );
}
