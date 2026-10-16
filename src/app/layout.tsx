import "@/styles/globals.css";

import { type Metadata } from "next";
import { headers } from "next/headers";
import { Geist, Inter } from "next/font/google";
import { APP_DESCRIPTION, APP_NAME, APP_URL } from "@/constants";
import { cn } from "@/lib/utils";
import { AppProviders } from "@/providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: APP_NAME,
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  openGraph: {
    type: "website",
    url: APP_URL,
    siteName: APP_NAME,
    title: APP_NAME,
    description: APP_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: APP_NAME,
    description: APP_DESCRIPTION,
  },
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Set per request by proxy.ts. Reading headers also keeps every route dynamic,
  // which the nonce requires — a prerendered page would ship without it.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      className={cn(geist.variable, "font-sans", inter.variable)}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <AppProviders nonce={nonce}>{children}</AppProviders>
      </body>
    </html>
  );
}
