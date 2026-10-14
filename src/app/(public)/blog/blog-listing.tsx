import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon, ChevronRightIcon, NewspaperIcon } from "lucide-react";

import { BLOG_PAGE_SIZE, ROUTES } from "@/constants";
import { cn } from "@/lib/utils";
import { listPublishedPosts, listPublishedTags } from "@/services/blog";
import { Button } from "@/components/ui/button";

import { FeaturedPostCard, PostCard } from "./post-card";

/**
 * One listing page, or null when `page` is past the end. Cached per request so
 * generateMetadata can 404 out-of-range pages (keeping the streamed title right)
 * without a second query.
 */
export const loadBlogPage = cache(async (page: number, tagSlug?: string) => {
  // The main feed's first page leads with one featured post on top of a full grid page.
  const leading = tagSlug ? 0 : 1;
  const [{ rows, totalCount }, tags] = await Promise.all([
    listPublishedPosts({
      tagSlug,
      limit: page === 1 ? BLOG_PAGE_SIZE + leading : BLOG_PAGE_SIZE,
      offset: page === 1 ? 0 : leading + (page - 1) * BLOG_PAGE_SIZE,
    }),
    listPublishedTags(),
  ]);
  const totalPages = Math.max(
    1,
    Math.ceil((totalCount - leading) / BLOG_PAGE_SIZE),
  );
  if (page > totalPages) return null;

  const featured = page === 1 && leading ? rows[0] : undefined;
  return {
    rows,
    featured,
    grid: featured ? rows.slice(1) : rows,
    tags,
    totalPages,
  };
});

export async function BlogListing({
  title,
  description,
  page,
  tagSlug,
}: {
  title: string;
  description: string;
  page: number;
  tagSlug?: string;
}) {
  const data = await loadBlogPage(page, tagSlug);
  if (!data) notFound();
  const { rows, featured, grid, tags, totalPages } = data;
  const basePath = tagSlug ? `${ROUTES.blog}/tag/${tagSlug}` : ROUTES.blog;
  const pageHref = (p: number) => (p > 1 ? `${basePath}?page=${p}` : basePath);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-12 md:py-16">
      <header className="mb-8 max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight text-balance md:text-5xl">
          {title}
        </h1>
        <p className="text-muted-foreground mt-4 text-lg leading-8">
          {description}
        </p>
      </header>

      {tags.length > 0 && (
        <nav
          aria-label="Filter by tag"
          // Scrolls sideways on phones instead of stacking rows of pills.
          className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
        >
          <TagPill href={ROUTES.blog} active={!tagSlug}>
            All posts
          </TagPill>
          {tags.map((tag) => (
            <TagPill
              key={tag.slug}
              href={`${ROUTES.blog}/tag/${tag.slug}`}
              active={tag.slug === tagSlug}
            >
              {tag.name}
              <span className="opacity-60">{tag.count}</span>
            </TagPill>
          ))}
        </nav>
      )}

      {rows.length === 0 ? (
        <div className="text-muted-foreground flex flex-col items-center gap-3 rounded-xl border border-dashed py-24 text-center">
          <NewspaperIcon className="size-8" />
          <p className="text-foreground font-medium">No posts yet</p>
          <p className="text-sm">Check back soon.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {featured && <FeaturedPostCard post={featured} />}
          {grid.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {grid.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-14 flex items-center justify-between gap-4 border-t pt-6"
        >
          <PagerLink href={pageHref(page - 1)} disabled={page <= 1}>
            <ChevronLeftIcon />
            Newer
          </PagerLink>
          <span className="text-muted-foreground text-sm">
            Page {page} of {totalPages}
          </span>
          <PagerLink href={pageHref(page + 1)} disabled={page >= totalPages}>
            Older
            <ChevronRightIcon />
          </PagerLink>
        </nav>
      )}
    </div>
  );
}

function TagPill({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
        active
          ? "bg-foreground text-background border-foreground"
          : "text-muted-foreground hover:text-foreground hover:border-foreground/30",
      )}
    >
      {children}
    </Link>
  );
}

function PagerLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <Button variant="outline" disabled>
        {children}
      </Button>
    );
  }
  return (
    <Button variant="outline" asChild>
      <Link href={href}>{children}</Link>
    </Button>
  );
}
