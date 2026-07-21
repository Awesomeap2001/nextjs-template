import Link from "next/link";
import {
  ArrowRightIcon,
  BracesIcon,
  DatabaseIcon,
  FileCheck2Icon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  MailIcon,
  SearchCheckIcon,
  ShieldCheckIcon,
  VenetianMaskIcon,
} from "lucide-react";

import { APP_NAME, ROUTES } from "@/constants";
import { auth } from "@/server/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const STACK = [
  "Next.js 16",
  "TypeScript",
  "Drizzle",
  "NextAuth",
  "Postgres",
  "Tailwind v4",
  "shadcn/ui",
  "TanStack Query",
];

const LAYERS = [
  { name: "form", detail: "react-hook-form + zod" },
  { name: "actions/", detail: "re-validate, side effects" },
  { name: "services/", detail: "queries + business rules" },
  { name: "db", detail: "Drizzle · Postgres" },
];

const FEATURES = [
  {
    icon: KeyRoundIcon,
    title: "Two isolated auth systems",
    body: "Users on NextAuth JWT sessions; admins on their own table with server-side DB sessions. Separate cookies, separate logins — a leaked user session never touches the panel.",
    span: "md:col-span-3",
  },
  {
    icon: LayoutDashboardIcon,
    title: "Admin panel, batteries included",
    body: "Users, admins and a contact inbox on a reusable DataTable: URL-synced pagination, sorting, debounced search, filters, sticky actions, dialog CRUD.",
    span: "md:col-span-3",
  },
  {
    icon: ShieldCheckIcon,
    title: "Revocable sessions",
    body: "Admin sessions live in the database. Logout kills the row — a stolen token dies with it.",
    span: "md:col-span-2",
  },
  {
    icon: VenetianMaskIcon,
    title: "Impersonation",
    body: "Superadmins view the site as any user, inside an unmissable amber frame with a hard 30-minute expiry.",
    span: "md:col-span-2",
  },
  {
    icon: FileCheck2Icon,
    title: "One schema, both sides",
    body: "Every form validates with the same zod schema on the client and again in the server action.",
    span: "md:col-span-2",
  },
  {
    icon: BracesIcon,
    title: "Typed API envelope",
    body: "Every route returns { success, message, data } through an express-style error boundary. Internals never leak; Zod issues map to 400s automatically.",
    span: "md:col-span-3",
  },
  {
    icon: MailIcon,
    title: "Email that degrades gracefully",
    body: "Typed nodemailer senders with HTML templates. No SMTP configured? Flows keep working — sends just no-op.",
    span: "md:col-span-3",
  },
  {
    icon: SearchCheckIcon,
    title: "SEO wired in",
    body: "Title templates cascading from layouts, sitemap and robots routes, canonical URLs, Open Graph defaults, JSON-LD on the about page — and the whole admin area noindexed.",
    span: "md:col-span-4",
  },
  {
    icon: DatabaseIcon,
    title: "UUIDv7 keys",
    body: "Time-ordered primary keys that keep indexes happy; random tokens stay random.",
    span: "md:col-span-2",
  },
];

const TREE: Array<{
  text: string;
  note?: string;
  indent: number;
  dim?: boolean;
}> = [
  { text: "src/", indent: 0, dim: true },
  { text: "app/", note: "routes only", indent: 1 },
  { text: "(public) · admin/ · api/", indent: 2, dim: true },
  { text: "actions/", note: "server actions, thin", indent: 1 },
  { text: "services/", note: "queries + business logic", indent: 1 },
  { text: "validations/", note: "zod, shared both sides", indent: 1 },
  { text: "server/", note: "auth · db · api", indent: 1 },
  { text: "components/ui/", note: "shadcn primitives", indent: 1 },
  { text: "proxy.ts", note: "gates /admin, no DB", indent: 1 },
];

export default async function HomePage() {
  const session = await auth();

  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_70%_65%_at_50%_0%,#000_55%,transparent_100%)] bg-[size:22px_22px]"
        />

        <div className="container mx-auto grid items-center gap-12 px-4 pt-20 pb-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:pt-28 lg:pb-24">
          <div className="animate-in fade-in slide-in-from-bottom-4 flex flex-col items-start gap-6 duration-700">
            <Badge variant="outline" className="gap-2 rounded-full px-3 py-1">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Production-ready starter
            </Badge>

            <h1 className="text-5xl font-extrabold tracking-tighter text-balance sm:text-6xl lg:text-7xl">
              The boring parts,
              <br />
              <span className="text-muted-foreground">already built.</span>
            </h1>

            <p className="text-muted-foreground max-w-lg text-lg text-pretty">
              {APP_NAME} is a Next.js starter template that ships the
              unglamorous 80% — auth, admin, forms, emails, SEO — layered so
              every feature you add has an obvious home.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              {session?.user ? (
                <>
                  <Button asChild size="lg">
                    <Link href={ROUTES.profile}>
                      Your profile
                      <ArrowRightIcon />
                    </Link>
                  </Button>
                  <p className="text-muted-foreground text-sm">
                    Signed in as {session.user.email}
                  </p>
                </>
              ) : (
                <>
                  <Button asChild size="lg">
                    <Link href={ROUTES.signUp}>
                      Get started
                      <ArrowRightIcon />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href={ROUTES.signIn}>Sign in</Link>
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 [animation-delay:150ms] [animation-fill-mode:both]">
            <div className="bg-card relative rounded-xl border shadow-2xl">
              <div className="flex items-center gap-1.5 border-b px-4 py-3">
                <span className="bg-muted-foreground/30 size-2.5 rounded-full" />
                <span className="bg-muted-foreground/30 size-2.5 rounded-full" />
                <span className="bg-muted-foreground/30 size-2.5 rounded-full" />
                <span className="text-muted-foreground ml-2 font-mono text-xs">
                  src — layered by responsibility
                </span>
              </div>
              <div className="flex flex-col gap-1 p-4 font-mono text-sm sm:p-5">
                {TREE.map((line) => (
                  <div
                    key={line.text}
                    className="flex items-baseline justify-between gap-4"
                    style={{ paddingLeft: `${line.indent * 1.25}rem` }}
                  >
                    <span
                      className={
                        line.dim ? "text-muted-foreground" : "font-medium"
                      }
                    >
                      {line.text}
                    </span>
                    {line.note && (
                      <span className="text-muted-foreground hidden shrink-0 text-xs sm:inline">
                        {line.note}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="border-y">
          <div className="text-muted-foreground container mx-auto flex flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 py-4 font-mono text-xs tracking-wider uppercase">
            {STACK.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-20 lg:py-28">
        <div className="mb-12 flex flex-col gap-3">
          <span className="text-muted-foreground font-mono text-xs tracking-widest uppercase">
            01 — Data flow
          </span>
          <h2 className="max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">
            One path through the stack. Every feature takes it.
          </h2>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
          {LAYERS.map((layer, i) => (
            <div key={layer.name} className="flex flex-1 items-center gap-2">
              {i > 0 && (
                <ArrowRightIcon className="text-muted-foreground hidden size-4 shrink-0 sm:block" />
              )}
              <div className="bg-card hover:border-foreground/25 w-full rounded-lg border p-4 transition-colors">
                <p className="font-mono text-sm font-semibold">{layer.name}</p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {layer.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-muted-foreground mt-4 font-mono text-xs">
          validations/ feeds both ends — the form and the action share one zod
          schema.
        </p>
      </section>

      <section className="border-t">
        <div className="container mx-auto px-4 py-20 lg:py-28">
          <div className="mb-12 flex flex-col gap-3">
            <span className="text-muted-foreground font-mono text-xs tracking-widest uppercase">
              02 — What&apos;s inside
            </span>
            <h2 className="max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">
              Everything a real app needs before the first feature.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
            {FEATURES.map((feature, i) => (
              <div
                key={feature.title}
                className={`group bg-card hover:border-foreground/25 relative flex flex-col gap-3 rounded-xl border p-6 transition-colors ${feature.span}`}
              >
                <div className="flex items-center justify-between">
                  <div className="bg-secondary flex size-9 items-center justify-center rounded-lg border">
                    <feature.icon className="size-4" />
                  </div>
                  <span className="text-muted-foreground/50 font-mono text-xs">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="font-semibold tracking-tight">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground text-sm text-pretty">
                  {feature.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t">
        <div className="container mx-auto flex flex-col items-center gap-6 px-4 py-24 text-center lg:py-32">
          <span className="text-muted-foreground font-mono text-xs tracking-widest uppercase">
            03 — Start
          </span>
          <h2 className="max-w-2xl text-4xl font-extrabold tracking-tighter text-balance sm:text-5xl">
            Clone it once. Skip the setup forever.
          </h2>
          <p className="text-muted-foreground max-w-md text-pretty">
            Swap the name, point it at a database, and start on the code that
            makes your product yours.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href={session?.user ? ROUTES.profile : ROUTES.signUp}>
                {session?.user ? "Your profile" : "Create an account"}
                <ArrowRightIcon />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={ROUTES.contact}>Talk to us</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
