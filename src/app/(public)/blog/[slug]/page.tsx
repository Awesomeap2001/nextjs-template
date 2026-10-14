import { cache } from "react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { APP_NAME, APP_URL, ROUTES } from "@/constants";
import { formatDateTime } from "@/lib/date";
import { getPublishedPostBySlug } from "@/services/blog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Dedupes the query between generateMetadata and the page render.
const getPost = cache(getPublishedPostBySlug);

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  // Not {}: browsers get streamed metadata, and an empty object would replace the 404 title with the site default.
  if (!post) notFound();

  const url = `${ROUTES.blog}/${post.slug}`;
  const images = post.coverImage ? [post.coverImage] : undefined;
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      siteName: APP_NAME,
      title: post.title,
      description: post.excerpt,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt?.toISOString(),
      tags: post.tags.map((t) => t.name),
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: post.title,
      description: post.excerpt,
      images,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: post.coverImage ?? undefined,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: (post.updatedAt ?? post.publishedAt)?.toISOString(),
    // Credited to the organization — admin identities stay private.
    author: { "@type": "Organization", name: APP_NAME, url: APP_URL },
    publisher: { "@type": "Organization", name: APP_NAME, url: APP_URL },
    mainEntityOfPage: `${APP_URL}${ROUTES.blog}/${post.slug}`,
  };

  return (
    <article className="container mx-auto max-w-3xl px-4 py-12">
      <script
        type="application/ld+json"
        // `<` escaped so a title containing "</script>" can't break out of the tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <Button variant="ghost" size="sm" className="mb-6 -ml-2" asChild>
        <Link href={ROUTES.blog}>
          <ArrowLeftIcon />
          All posts
        </Link>
      </Button>

      <header className="mb-8">
        {post.tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <Badge key={tag.slug} variant="secondary" asChild>
                <Link href={`${ROUTES.blog}/tag/${tag.slug}`}>{tag.name}</Link>
              </Badge>
            ))}
          </div>
        )}
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">
          {post.title}
        </h1>
        <p className="text-muted-foreground mt-4 text-sm">
          <time dateTime={post.publishedAt?.toISOString()}>
            {formatDateTime(post.publishedAt, "dd MMMM yyyy")}
          </time>{" "}
          · {post.readingMinutes} min read
        </p>
      </header>

      {post.coverImage && (
        // eslint-disable-next-line @next/next/no-img-element -- runtime storage URLs; next/image needs remotePatterns
        <img
          src={post.coverImage}
          alt=""
          fetchPriority="high"
          className="mb-10 aspect-video w-full rounded-xl border object-cover"
        />
      )}

      {/* Sanitized server-side at write time (server/blog-html.ts) — safe to inject. */}
      <div
        className="rich-text"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />
    </article>
  );
}
