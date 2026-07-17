import { type Metadata } from "next";

import { APP_NAME, ROUTES, SUPPORT_EMAIL } from "@/constants";
import { LegalPage } from "../legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${APP_NAME} collects, uses, and protects your personal information.`,
  alternates: { canonical: ROUTES.privacyPolicy },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={`This policy explains what personal information ${APP_NAME} collects, why we collect it, and how we handle it. By using the service you agree to the practices described here.`}
      sections={[
        {
          heading: "Information we collect",
          body: (
            <>
              <p>We collect only what the service needs to function:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  <strong>Account information</strong> — your name, email
                  address, and a securely hashed password when you create an
                  account. We never store passwords in plain text.
                </li>
                <li>
                  <strong>Profile information</strong> — details you choose to
                  add, such as a display name or avatar.
                </li>
                <li>
                  <strong>Technical data</strong> — IP address and basic request
                  logs, used for security (e.g. rate limiting) and
                  troubleshooting.
                </li>
              </ul>
            </>
          ),
        },
        {
          heading: "How we use your information",
          body: (
            <ul className="list-disc space-y-1 pl-5">
              <li>To create and manage your account and sign you in.</li>
              <li>
                To send transactional email such as welcome messages and
                password-reset links. We do not send marketing email without
                your consent.
              </li>
              <li>To secure the service against abuse and fraud.</li>
              <li>To comply with legal obligations.</li>
            </ul>
          ),
        },
        {
          heading: "What we don't do",
          body: (
            <ul className="list-disc space-y-1 pl-5">
              <li>We do not sell your personal information.</li>
              <li>We do not share your data with advertisers.</li>
              <li>
                We do not use third-party analytics that track you across sites.
              </li>
            </ul>
          ),
        },
        {
          heading: "Data retention",
          body: (
            <p>
              We keep your information for as long as your account exists. If
              you delete your account, your personal data is removed from our
              active systems. Residual copies may persist in encrypted backups
              for a limited period before being purged.
            </p>
          ),
        },
        {
          heading: "Your rights",
          body: (
            <p>
              Depending on where you live, you may have the right to access,
              correct, export, or delete the personal information we hold about
              you. You can exercise most of these directly from your profile
              settings, or by contacting us at{" "}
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
        {
          heading: "Security",
          body: (
            <p>
              Passwords are hashed with a modern key-derivation function,
              sessions use signed tokens, and access to production data is
              restricted. No method of transmission or storage is 100% secure,
              but we follow industry best practices to protect your data.
            </p>
          ),
        },
        {
          heading: "Changes to this policy",
          body: (
            <p>
              We may update this policy from time to time. Material changes will
              be announced on this page with a new &quot;last updated&quot;
              date. Continued use of the service after changes take effect
              constitutes acceptance of the revised policy.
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
