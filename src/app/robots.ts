import { type MetadataRoute } from "next";

import { APP_URL } from "@/constants";

/**
 * Served at /robots.txt. Deliberately does NOT list /admin — robots.txt is
 * public, so disallowing it would advertise the panel's existence. The admin
 * area stays out of search via noindex metadata on its layouts instead.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api", "/profile", "/reset-password"],
      },
    ],
    sitemap: `${APP_URL}/sitemap.xml`,
  };
}
