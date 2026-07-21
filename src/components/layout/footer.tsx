import { APP_INITIALS, APP_NAME, ROUTES } from "@/constants";
import Link from "next/link";

const footerLinks = [
  { href: ROUTES.home, label: "Home" },
  { href: ROUTES.about, label: "About" },
  { href: ROUTES.contact, label: "Contact" },
  { href: ROUTES.signIn, label: "Sign in" },
  { href: ROUTES.privacyPolicy, label: "Privacy" },
  { href: ROUTES.terms, label: "Terms" },
  { href: ROUTES.cookiePolicy, label: "Cookies" },
];

export function Footer() {
  return (
    <footer className="bg-background border-t">
      <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row">
        <div className="flex items-center gap-2 text-sm">
          <span className="bg-primary text-primary-foreground grid size-6 place-items-center rounded-md text-xs font-bold">
            {APP_INITIALS}
          </span>
          <span className="text-muted-foreground">
            © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </span>
        </div>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {footerLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
