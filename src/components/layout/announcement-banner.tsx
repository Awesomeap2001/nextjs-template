import { MegaphoneIcon } from "lucide-react";

/** Slim site-wide banner driven by the `siteAnnouncement` app setting. */
export function AnnouncementBanner({ text }: { text: string }) {
  return (
    <div className="bg-primary text-primary-foreground">
      <p
        className="mx-auto flex max-w-5xl items-center justify-center gap-2 px-4 py-2 text-sm font-medium"
        title={text}
      >
        <MegaphoneIcon className="size-4 shrink-0" aria-hidden />
        <span className="min-w-0 truncate">{text}</span>
      </p>
    </div>
  );
}
