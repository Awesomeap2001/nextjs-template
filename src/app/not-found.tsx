import Link from "next/link";

import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants";

export const metadata = {
  title: "Page not found",
  description: "The page you’re looking for doesn’t exist.",
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 items-center justify-center px-4 py-24">
        <div className="flex max-w-md flex-col items-center gap-6 text-center">
          <p className="text-primary text-7xl font-extrabold tracking-tight sm:text-8xl">
            404
          </p>
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold">Page not found</h1>
            <p className="text-muted-foreground">
              The page you&apos;re looking for doesn&apos;t exist or may have
              been moved.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button asChild>
              <Link href={ROUTES.home}>Back to home</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={ROUTES.signIn}>Sign in</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
