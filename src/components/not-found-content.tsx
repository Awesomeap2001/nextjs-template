import Link from "next/link";

import { ROUTES } from "@/constants";
import { Button } from "@/components/ui/button";

/** 404 body only — the caller decides whether site chrome is already around it. */
export function NotFoundContent() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-24">
      <div className="flex max-w-md flex-col items-center gap-6 text-center">
        <p className="text-primary text-7xl font-extrabold tracking-tight sm:text-8xl">
          404
        </p>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">Page not found</h1>
          <p className="text-muted-foreground">
            The page you&apos;re looking for doesn&apos;t exist or may have been
            moved.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild>
            <Link href={ROUTES.home}>Back to home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={ROUTES.blog}>Browse the blog</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
