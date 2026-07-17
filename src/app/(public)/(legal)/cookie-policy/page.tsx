import { type Metadata } from "next";

import { APP_NAME, ROUTES, SUPPORT_EMAIL } from "@/constants";
import { LegalPage } from "../legal-page";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: `Which cookies ${APP_NAME} sets and what they're used for.`,
  alternates: { canonical: ROUTES.cookiePolicy },
};

export default function CookiePolicyPage() {
  return (
    <LegalPage
      title="Cookie Policy"
      intro={`This policy explains which cookies ${APP_NAME} uses and why. We use only essential, first-party cookies — no advertising or cross-site tracking cookies.`}
      sections={[
        {
          heading: "What are cookies",
          body: (
            <p>
              Cookies are small text files stored by your browser when you visit
              a website. They let the site remember things about your visit —
              most importantly here, that you are signed in.
            </p>
          ),
        },
        {
          heading: "Cookies we set",
          body: (
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Session cookie</strong> — keeps you signed in to your
                account. Essential; the service cannot work without it. Expires
                or is removed when you sign out.
              </li>
              <li>
                <strong>Security tokens</strong> — short-lived cookies used to
                protect forms against cross-site request forgery.
              </li>
            </ul>
          ),
        },
        {
          heading: "What we don't use",
          body: (
            <ul className="list-disc space-y-1 pl-5">
              <li>No advertising or targeting cookies.</li>
              <li>No third-party analytics cookies.</li>
              <li>No cross-site tracking of any kind.</li>
            </ul>
          ),
        },
        {
          heading: "Managing cookies",
          body: (
            <p>
              You can block or delete cookies in your browser settings. Because
              our cookies are strictly necessary for signing in, blocking them
              means you won&apos;t be able to use your account.
            </p>
          ),
        },
        {
          heading: "Contact",
          body: (
            <p>
              Questions about this policy? Email us at{" "}
              <a
                className="underline underline-offset-4"
                href={`mailto:${SUPPORT_EMAIL}`}
              >
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          ),
        },
      ]}
    />
  );
}
