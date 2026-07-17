import { type Metadata } from "next";

import { MessagesTable } from "./messages-table";

export const metadata: Metadata = {
  title: "Messages",
  description: "Contact-form messages from visitors and users.",
};

export default function AdminMessagesPage() {
  // Auth is gated by `proxy.ts` + the `(panel)` layout's `requireAdmin()`.
  return <MessagesTable />;
}
