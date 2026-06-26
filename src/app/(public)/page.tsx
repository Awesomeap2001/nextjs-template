import Link from "next/link";

import { auth } from "@/server/auth";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const session = await auth();

  return (
    <div className="container mx-auto flex flex-col items-center gap-10 px-4 py-24 text-center">
      <div className="flex flex-col items-center gap-4">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">
          Create <span className="text-primary">T3</span> Template
        </h1>
        <p className="text-muted-foreground max-w-xl text-lg">
          Next.js + NextAuth + Drizzle, with shadcn/ui. Email/password auth for
          users and a fully separate admin panel.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {session?.user ? (
          <p className="text-muted-foreground text-sm">
            You&apos;re signed in as {session.user.email}.
          </p>
        ) : (
          <>
            <Button asChild size="lg">
              <Link href="/signup">Get started</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/signin">Sign in</Link>
            </Button>
          </>
        )}
      </div>

      <div className="grid w-full max-w-2xl grid-cols-1 gap-4 pt-8 sm:grid-cols-2">
        <Link
          className="bg-muted/40 hover:bg-muted flex flex-col gap-2 rounded-xl border p-5 text-left transition-colors"
          href="https://create.t3.gg/en/usage/first-steps"
          target="_blank"
        >
          <h3 className="text-lg font-semibold">First Steps →</h3>
          <p className="text-muted-foreground text-sm">
            Everything you need to set up your database and authentication.
          </p>
        </Link>
        <Link
          className="bg-muted/40 hover:bg-muted flex flex-col gap-2 rounded-xl border p-5 text-left transition-colors"
          href="https://create.t3.gg/en/introduction"
          target="_blank"
        >
          <h3 className="text-lg font-semibold">Documentation →</h3>
          <p className="text-muted-foreground text-sm">
            Learn more about Create T3 App and the libraries it uses.
          </p>
        </Link>
      </div>
    </div>
  );
}
