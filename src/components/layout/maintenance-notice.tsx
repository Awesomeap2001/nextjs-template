import { MailIcon, RotateCwIcon, SettingsIcon, WrenchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { APP_NAME, SUPPORT_EMAIL } from "@/constants";

/** Full-page notice shown on the public site while `maintenanceMode` is on. */
export function MaintenanceNotice() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden px-4 py-24 text-center sm:py-32">
      {/* Blueprint grid fading out radially, with a soft glow behind the centerpiece. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_38%,black_30%,transparent_75%)] bg-[size:48px_48px]"
      />
      <div
        aria-hidden
        className="absolute top-1/3 left-1/2 -z-10 size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--primary)_8%,transparent),transparent_70%)]"
      />

      <div className="animate-in fade-in zoom-in-95 fill-mode-backwards relative mb-8 duration-700">
        <span
          aria-hidden
          className="border-border/60 absolute -inset-4 animate-[ping_3s_ease-out_infinite] rounded-3xl border opacity-40"
        />
        <span
          aria-hidden
          className="border-border/40 absolute -inset-8 animate-[ping_3s_ease-out_1s_infinite] rounded-[2rem] border opacity-30"
        />
        <span className="bg-card ring-foreground/10 relative flex size-20 items-center justify-center rounded-2xl shadow-sm ring-1">
          <SettingsIcon
            className="text-muted-foreground size-9 animate-spin [animation-duration:9s]"
            aria-hidden
          />
          <span className="bg-foreground text-background absolute -right-2.5 -bottom-2.5 flex size-8 items-center justify-center rounded-xl shadow-md">
            <WrenchIcon className="size-4" aria-hidden />
          </span>
        </span>
      </div>

      <div className="animate-in fade-in slide-in-from-bottom-4 fill-mode-backwards mb-4 delay-150 duration-700">
        <span className="border-border bg-card text-muted-foreground inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium">
          <span className="relative flex size-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
          </span>
          Scheduled maintenance in progress
        </span>
      </div>

      <h1 className="animate-in fade-in slide-in-from-bottom-4 fill-mode-backwards from-foreground to-foreground/60 bg-gradient-to-b bg-clip-text text-4xl font-semibold tracking-tight text-balance text-transparent delay-300 duration-700 sm:text-5xl">
        We&apos;ll be back soon.
      </h1>

      <p className="animate-in fade-in slide-in-from-bottom-4 fill-mode-backwards text-muted-foreground mx-auto mt-4 max-w-md text-sm leading-relaxed delay-500 duration-700 sm:text-base">
        {APP_NAME} is getting a quick tune-up. Everything will be back online
        shortly — thanks for your patience.
      </p>

      <div className="animate-in fade-in slide-in-from-bottom-4 fill-mode-backwards mt-8 flex flex-wrap items-center justify-center gap-3 delay-700 duration-700">
        <Button asChild>
          <a href="">
            <RotateCwIcon className="size-4" aria-hidden />
            Try again
          </a>
        </Button>
        <Button variant="outline" asChild>
          <a href={`mailto:${SUPPORT_EMAIL}`}>
            <MailIcon className="size-4" aria-hidden />
            Contact support
          </a>
        </Button>
      </div>
    </div>
  );
}
