import { RICH_TEXT_COLORS } from "@/lib/rich-text-colors";
import { cn } from "@/lib/utils";

// Stable per post: the same slug always gets the same tint.
function tintFor(slug: string) {
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return RICH_TEXT_COLORS[Math.abs(hash) % RICH_TEXT_COLORS.length]!.name;
}

/** Cover image, or a generated placeholder of the same box so cards line up either way. */
export function PostCover({
  src,
  title,
  slug,
  priority,
  className,
}: {
  src: string | null;
  title: string;
  slug: string;
  priority?: boolean;
  className?: string;
}) {
  if (src) {
    return (
      <div className={cn("bg-muted overflow-hidden", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- runtime storage URLs; next/image needs remotePatterns */}
        <img
          src={src}
          alt=""
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const tint = tintFor(slug);
  return (
    <div
      aria-hidden
      className={cn(
        "relative grid place-items-center overflow-hidden",
        className,
      )}
      style={{
        color: `var(--rich-text-${tint})`,
        background: `linear-gradient(135deg, var(--rich-text-bg-${tint}), transparent 140%), var(--muted)`,
      }}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />
      <span className="relative text-4xl font-bold tracking-tight opacity-70 transition-transform duration-500 group-hover:scale-110">
        {title.trim().charAt(0).toUpperCase()}
      </span>
    </div>
  );
}
