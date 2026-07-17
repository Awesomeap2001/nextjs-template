import { type Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { APP_DESCRIPTION, APP_NAME, APP_URL, ROUTES } from "@/constants";

export const metadata: Metadata = {
  title: "About",
  description: `What ${APP_NAME} is, what it stands for, and the team behind it.`,
  alternates: { canonical: ROUTES.about },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: APP_NAME,
  url: APP_URL,
  description: APP_DESCRIPTION,
};

export default function AboutPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />

      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">About {APP_NAME}</h1>
        <p className="text-muted-foreground mt-3 leading-7">
          {APP_DESCRIPTION}
        </p>
      </header>

      <div className="space-y-10">
        <section>
          <h2 className="mb-3 text-xl font-semibold tracking-tight">
            What we do
          </h2>
          <p className="text-muted-foreground leading-7">
            {APP_NAME} helps you get from idea to working product without
            rebuilding the same foundations every time — authentication, an
            admin panel, email, and a clean data layer are ready on day one, so
            you can spend your time on the parts that make your product yours.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold tracking-tight">
            What we value
          </h2>
          <ul className="text-muted-foreground list-disc space-y-2 pl-5 leading-7">
            <li>
              <strong>Privacy first</strong> — we collect only what the service
              needs, and we never sell your data.
            </li>
            <li>
              <strong>Security by default</strong> — hashed passwords, signed
              sessions, and rate-limited endpoints out of the box.
            </li>
            <li>
              <strong>Simplicity</strong> — fewer moving parts, fewer surprises.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold tracking-tight">
            Get started
          </h2>
          <p className="text-muted-foreground mb-4 leading-7">
            Create a free account and see it for yourself.
          </p>
          <Button asChild>
            <Link href={ROUTES.signUp}>Create account</Link>
          </Button>
        </section>
      </div>
    </div>
  );
}
