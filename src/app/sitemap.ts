import { type MetadataRoute } from "next";

import { APP_URL, ROUTES } from "@/constants";

/** Served at /sitemap.xml. List every public, indexable page here. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: Array<{
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  }> = [
    { path: ROUTES.home, priority: 1, changeFrequency: "weekly" },
    { path: ROUTES.about, priority: 0.8, changeFrequency: "monthly" },
    { path: ROUTES.contact, priority: 0.5, changeFrequency: "monthly" },
    { path: ROUTES.signIn, priority: 0.5, changeFrequency: "yearly" },
    { path: ROUTES.signUp, priority: 0.5, changeFrequency: "yearly" },
    { path: ROUTES.privacyPolicy, priority: 0.3, changeFrequency: "yearly" },
    { path: ROUTES.terms, priority: 0.3, changeFrequency: "yearly" },
    { path: ROUTES.cookiePolicy, priority: 0.3, changeFrequency: "yearly" },
  ];

  return pages.map(({ path, priority, changeFrequency }) => ({
    url: `${APP_URL}${path === "/" ? "" : path}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  }));
}
