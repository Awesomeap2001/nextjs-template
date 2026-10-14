import { type Metadata } from "next";

import { NotFoundContent } from "@/components/not-found-content";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you’re looking for doesn’t exist.",
};

// notFound() inside (public) renders within its layout, which already has the shell.
export default function PublicNotFound() {
  return <NotFoundContent />;
}
