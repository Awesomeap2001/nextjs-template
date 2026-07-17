import { type Metadata } from "next";

import { APP_NAME, ROUTES, SUPPORT_EMAIL } from "@/constants";
import { LegalPage } from "../legal-page";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `The terms and conditions that govern your use of ${APP_NAME}.`,
  alternates: { canonical: ROUTES.terms },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      intro={`These terms govern your access to and use of ${APP_NAME}. By creating an account or using the service, you agree to be bound by them. If you do not agree, do not use the service.`}
      sections={[
        {
          heading: "Accounts",
          body: (
            <ul className="list-disc space-y-1 pl-5">
              <li>
                You must provide accurate information when creating an account
                and keep it up to date.
              </li>
              <li>
                You are responsible for safeguarding your password and for all
                activity that happens under your account.
              </li>
              <li>
                Notify us immediately if you suspect unauthorized use of your
                account.
              </li>
            </ul>
          ),
        },
        {
          heading: "Acceptable use",
          body: (
            <>
              <p>You agree not to:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Break the law or infringe the rights of others.</li>
                <li>
                  Probe, scan, or test the vulnerability of the service, or
                  bypass its security or rate-limiting measures.
                </li>
                <li>
                  Send spam, distribute malware, or misrepresent your identity.
                </li>
                <li>
                  Resell or sublicense the service without our written
                  permission.
                </li>
              </ul>
            </>
          ),
        },
        {
          heading: "Intellectual property",
          body: (
            <p>
              The service, including its design, code, and branding, is owned by
              us or our licensors. You retain ownership of the content you
              submit, and grant us the limited license needed to operate the
              service (e.g. storing and displaying it to you).
            </p>
          ),
        },
        {
          heading: "Termination",
          body: (
            <p>
              You may stop using the service and delete your account at any
              time. We may suspend or terminate your access if you violate these
              terms, if required by law, or if we discontinue the service.
              Clauses that by their nature should survive termination (e.g.
              limitations of liability) survive it.
            </p>
          ),
        },
        {
          heading: "Disclaimer",
          body: (
            <p>
              The service is provided &quot;as is&quot; and &quot;as
              available&quot;, without warranties of any kind, express or
              implied, including fitness for a particular purpose and
              non-infringement. We do not guarantee the service will be
              uninterrupted, secure, or error-free.
            </p>
          ),
        },
        {
          heading: "Limitation of liability",
          body: (
            <p>
              To the maximum extent permitted by law, we are not liable for any
              indirect, incidental, special, consequential, or punitive damages,
              or any loss of profits, data, or goodwill, arising from your use
              of the service.
            </p>
          ),
        },
        {
          heading: "Changes to these terms",
          body: (
            <p>
              We may revise these terms from time to time. Material changes will
              be announced on this page with a new &quot;last updated&quot;
              date. Continued use after changes take effect constitutes
              acceptance.
            </p>
          ),
        },
        {
          heading: "Contact",
          body: (
            <p>
              Questions about these terms? Email us at{" "}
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
