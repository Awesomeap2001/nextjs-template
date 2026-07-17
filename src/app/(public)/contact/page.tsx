import { type Metadata } from "next";
import { ClockIcon, MailIcon, MessageCircleIcon } from "lucide-react";

import { APP_NAME, ROUTES, SUPPORT_EMAIL } from "@/constants";
import { auth } from "@/server/auth";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch with the ${APP_NAME} team — questions, feedback, or support.`,
  alternates: { canonical: ROUTES.contact },
};

const contactChannels = [
  {
    icon: MailIcon,
    label: "Email us",
    value: SUPPORT_EMAIL,
    href: `mailto:${SUPPORT_EMAIL}`,
  },
  {
    icon: ClockIcon,
    label: "Response time",
    value: "Within 1–2 business days",
  },
  {
    icon: MessageCircleIcon,
    label: "What to include",
    value: "Steps, screenshots, and your account email help us help you faster",
  },
] as const;

export default async function ContactPage() {
  // Autofill name/email for signed-in users; fields stay editable.
  const session = await auth();

  return (
    <div className="container mx-auto max-w-5xl px-4 py-12 lg:py-16">
      <header className="mb-10 max-w-2xl">
        <p className="text-primary text-sm font-medium tracking-wide uppercase">
          Contact
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight lg:text-4xl">
          We&apos;d love to hear from you
        </h1>
        <p className="text-muted-foreground mt-3 text-lg leading-7">
          Questions, feedback, or something broken? Send us a message and
          we&apos;ll get back to you.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <aside className="space-y-4">
          {contactChannels.map((channel) => (
            <div
              key={channel.label}
              className="bg-card flex items-start gap-4 rounded-xl border p-5"
            >
              <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-lg">
                <channel.icon className="size-5" />
              </span>
              <div className="grid gap-0.5">
                <span className="text-sm font-medium">{channel.label}</span>
                {"href" in channel ? (
                  <a
                    href={channel.href}
                    className="text-muted-foreground hover:text-foreground text-sm underline-offset-4 transition-colors hover:underline"
                  >
                    {channel.value}
                  </a>
                ) : (
                  <span className="text-muted-foreground text-sm leading-6">
                    {channel.value}
                  </span>
                )}
              </div>
            </div>
          ))}
        </aside>

        <ContactForm
          defaultName={session?.user?.name ?? ""}
          defaultEmail={session?.user?.email ?? ""}
        />
      </div>
    </div>
  );
}
