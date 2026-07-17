import { type ReactNode } from "react";

import { LEGAL_LAST_UPDATED } from "@/constants";

export interface LegalSection {
  heading: string;
  body: ReactNode;
}

/** Shared shell for legal pages: title, last-updated line, prose sections. */
export function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro?: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <article className="container mx-auto max-w-3xl px-4 py-12">
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Last updated: {LEGAL_LAST_UPDATED}
        </p>
      </header>

      {intro && (
        <p className="text-muted-foreground mb-10 leading-7">{intro}</p>
      )}

      <div className="space-y-10">
        {sections.map((section, index) => (
          <section key={section.heading}>
            <h2 className="mb-3 text-xl font-semibold tracking-tight">
              {index + 1}. {section.heading}
            </h2>
            <div className="text-muted-foreground space-y-3 leading-7">
              {section.body}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
