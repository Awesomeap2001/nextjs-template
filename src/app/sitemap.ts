import { type MetadataRoute } from "next";

import { APP_URL, ROUTES } from "@/constants";
import { listPublishedSlugs } from "@/services/blog";

// Lists live posts — render per request instead of freezing the post list at build time.
export const dynamic = "force-dynamic";

/** Served at /sitemap.xml. List every public, indexable page here. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: Array<{
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  }> = [
    { path: ROUTES.home, priority: 1, changeFrequency: "weekly" },
    { path: ROUTES.blog, priority: 0.9, changeFrequency: "daily" },
    { path: ROUTES.about, priority: 0.8, changeFrequency: "monthly" },
    { path: ROUTES.contact, priority: 0.5, changeFrequency: "monthly" },
    { path: ROUTES.signIn, priority: 0.5, changeFrequency: "yearly" },
    { path: ROUTES.signUp, priority: 0.5, changeFrequency: "yearly" },
    { path: ROUTES.privacyPolicy, priority: 0.3, changeFrequency: "yearly" },
    { path: ROUTES.terms, priority: 0.3, changeFrequency: "yearly" },
    { path: ROUTES.cookiePolicy, priority: 0.3, changeFrequency: "yearly" },
  ];

  const posts = await listPublishedSlugs();

  return [
    ...pages.map(({ path, priority, changeFrequency }) => ({
      url: `${APP_URL}${path === "/" ? "" : path}`,
      lastModified: new Date(),
      changeFrequency,
      priority,
    })),
    ...posts.map((post) => ({
      url: `${APP_URL}${ROUTES.blog}/${post.slug}`,
      lastModified: post.updatedAt ?? undefined,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
