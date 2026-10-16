import { type Metadata } from "next";

import { NotificationsList } from "./notifications-list";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Account, security and announcement notifications.",
};

export default function NotificationsPage() {
  return (
    <div className="container mx-auto max-w-2xl space-y-6 px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold">Notifications</h1>
        <p className="text-muted-foreground">
          Security alerts, account updates and announcements.
        </p>
      </div>
      <NotificationsList />
    </div>
  );
}
