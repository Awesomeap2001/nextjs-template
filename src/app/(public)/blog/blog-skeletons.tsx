import { BLOG_PAGE_SIZE } from "@/constants";
import { Skeleton } from "@/components/ui/skeleton";

// Mirror the real layouts' boxes (blog-listing.tsx, post-card.tsx, [slug]/page.tsx)
// so content swaps in with minimal shift — keep them in sync when those change.

function CardSkeleton() {
  return (
    <div className="bg-card overflow-hidden rounded-xl border">
      <Skeleton className="aspect-video rounded-none border-b" />
      <div className="flex flex-col gap-2 p-4">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-11/12" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-1 h-3 w-28" />
      </div>
    </div>
  );
}

function FeaturedCardSkeleton() {
  return (
    <div className="bg-card grid overflow-hidden rounded-xl border md:grid-cols-[18rem_minmax(0,1fr)] md:items-center">
      <Skeleton className="aspect-video rounded-none border-b md:border-r md:border-b-0" />
      <div className="flex flex-col gap-2 p-4 md:px-6">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-28" />
      </div>
    </div>
  );
}

export function BlogListingSkeleton({ featured }: { featured: boolean }) {
  return (
    <div
      className="container mx-auto max-w-6xl px-4 py-12 md:py-16"
      aria-busy
      aria-label="Loading posts"
    >
      <div className="mb-8 max-w-2xl">
        <Skeleton className="h-10 w-48 md:h-12" />
        <Skeleton className="mt-4 h-6 w-full max-w-md" />
      </div>
      <div className="mb-8 flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-20 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="space-y-6">
        {featured && <FeaturedCardSkeleton />}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: BLOG_PAGE_SIZE }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function BlogPostSkeleton() {
  return (
    <div
      className="container mx-auto max-w-3xl px-4 py-12"
      aria-busy
      aria-label="Loading post"
    >
      <Skeleton className="mb-6 h-8 w-24" />
      <div className="mb-8">
        <div className="mb-4 flex gap-1.5">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-9 w-full sm:h-10" />
        <Skeleton className="mt-2 h-9 w-2/3 sm:h-10" />
        <Skeleton className="mt-4 h-4 w-40" />
      </div>
      <Skeleton className="mb-10 aspect-video w-full rounded-xl" />
      <div className="space-y-3">
        {[
          "w-full",
          "w-full",
          "w-11/12",
          "w-full",
          "w-4/5",
          "w-full",
          "w-2/3",
        ].map((width, i) => (
          <Skeleton key={i} className={`h-4 ${width}`} />
        ))}
      </div>
    </div>
  );
}
