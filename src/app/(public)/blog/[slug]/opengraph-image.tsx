import { notFound } from "next/navigation";

import { APP_NAME } from "@/constants";
import { formatDateTime } from "@/lib/date";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/server/og";
import { getPublishedPostCard } from "@/services/blog";

export const alt = `${APP_NAME} blog post`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPublishedPostCard(slug);
  if (!post) notFound();

  return renderOgCard({
    section: "Blog",
    title: post.title,
    tags: post.tags.map((tag) => tag.name),
    meta: `${formatDateTime(post.publishedAt, "dd MMM yyyy")} · ${post.readingMinutes} min read`,
    imageUrl: post.coverImage,
  });
}
