import Link from "next/link";

import { ROUTES } from "@/constants";
import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { type PublishedPostCard } from "@/services/blog";
import { Badge } from "@/components/ui/badge";

import { PostCover } from "./post-cover";

const MAX_CARD_TAGS = 2;

function PostMeta({ post }: { post: PublishedPostCard }) {
  return (
    <p className="text-muted-foreground text-xs">
      <time dateTime={post.publishedAt?.toISOString()}>
        {formatDateTime(post.publishedAt, "dd MMM yyyy")}
      </time>
      <span aria-hidden> · </span>
      {post.readingMinutes} min read
    </p>
  );
}

// `relative z-10` lifts tag links above the card's stretched title link.
function PostTags({ post }: { post: PublishedPostCard }) {
  if (!post.tags.length) return null;
  return (
    <div className="relative z-10 flex flex-wrap gap-1.5">
      {post.tags.slice(0, MAX_CARD_TAGS).map((tag) => (
        <Badge key={tag.slug} variant="secondary" asChild>
          <Link href={`${ROUTES.blog}/tag/${tag.slug}`}>{tag.name}</Link>
        </Badge>
      ))}
      {post.tags.length > MAX_CARD_TAGS && (
        <Badge variant="outline">+{post.tags.length - MAX_CARD_TAGS}</Badge>
      )}
    </div>
  );
}

function TitleLink({
  post,
  className,
}: {
  post: PublishedPostCard;
  className?: string;
}) {
  return (
    <Link
      href={`${ROUTES.blog}/${post.slug}`}
      // Stretched link: the whole card is clickable while tag links stay separate.
      className={cn(
        "decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0",
        className,
      )}
    >
      {post.title}
    </Link>
  );
}

const cardClass =
  "group bg-card relative overflow-hidden rounded-xl border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg";

export function PostCard({ post }: { post: PublishedPostCard }) {
  return (
    <article className={cn(cardClass, "flex h-full flex-col")}>
      <PostCover
        src={post.coverImage}
        title={post.title}
        slug={post.slug}
        className="aspect-video border-b"
      />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <PostTags post={post} />
        <h2 className="line-clamp-2 text-base leading-snug font-semibold tracking-tight">
          <TitleLink post={post} />
        </h2>
        <p className="text-muted-foreground line-clamp-2 text-sm leading-6">
          {post.excerpt}
        </p>
        <div className="mt-auto pt-1">
          <PostMeta post={post} />
        </div>
      </div>
    </article>
  );
}

export function FeaturedPostCard({ post }: { post: PublishedPostCard }) {
  return (
    <article
      className={cn(
        cardClass,
        "grid md:grid-cols-[18rem_minmax(0,1fr)] md:items-center",
      )}
    >
      <PostCover
        src={post.coverImage}
        title={post.title}
        slug={post.slug}
        priority
        className="aspect-video border-b md:border-r md:border-b-0"
      />
      <div className="flex flex-col justify-center gap-2 p-4 md:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Latest</Badge>
          <PostTags post={post} />
        </div>
        <h2 className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight md:text-xl">
          <TitleLink post={post} />
        </h2>
        <p className="text-muted-foreground line-clamp-2 text-sm leading-6">
          {post.excerpt}
        </p>
        <PostMeta post={post} />
      </div>
    </article>
  );
}
