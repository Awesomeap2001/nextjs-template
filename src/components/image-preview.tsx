"use client";

import * as React from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  ExternalLinkIcon,
  RotateCwIcon,
  XIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export interface PreviewImage {
  src: string;
  alt?: string;
  caption?: string;
}

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const SCALE_STEP = 0.5;

/**
 * Full-screen image lightbox on the app's Radix Dialog primitives. Single
 * image or gallery (`images` + `startIndex`): arrows/counter appear for >1.
 *
 * Interactions: wheel & double-click zoom, drag to pan when zoomed, toolbar
 * (zoom, rotate, download, open in tab), keyboard (←/→ navigate, +/- zoom,
 * 0 reset, Esc close), click empty space to close.
 */
export function ImagePreviewDialog({
  images,
  startIndex = 0,
  open,
  onOpenChange,
}: {
  images: PreviewImage[];
  startIndex?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 bg-black/90 duration-150 supports-backdrop-filter:backdrop-blur-sm" />
        <DialogPrimitive.Content
          className="data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 flex flex-col outline-none"
          // The stage is the click-to-close surface; default outside-close
          // would also fire from toolbar clicks bubbling through the portal.
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogPrimitive.Title className="sr-only">
            Image preview
          </DialogPrimitive.Title>
          {open && (
            <Lightbox
              key={startIndex}
              images={images}
              startIndex={startIndex}
              onClose={() => onOpenChange(false)}
            />
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function Lightbox({
  images,
  startIndex,
  onClose,
}: {
  images: PreviewImage[];
  startIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = React.useState(
    Math.min(Math.max(startIndex, 0), images.length - 1),
  );
  const image = images[index];
  const many = images.length > 1;

  const prev = React.useCallback(
    () => setIndex((i) => (i - 1 + images.length) % images.length),
    [images.length],
  );
  const next = React.useCallback(
    () => setIndex((i) => (i + 1) % images.length),
    [images.length],
  );

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (many && e.key === "ArrowLeft") prev();
      if (many && e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [many, prev, next]);

  if (!image) return null;

  return (
    <>
      {/* Stage remounts per image so zoom/pan/rotation reset on navigate. */}
      <Stage key={image.src} image={image} onClose={onClose} many={many} />

      {many && (
        <>
          <div className="absolute top-4 left-4 z-10 rounded-full bg-black/50 px-3 py-1 text-xs font-medium text-white tabular-nums backdrop-blur-sm">
            {index + 1} / {images.length}
          </div>
          <LightboxButton
            aria-label="Previous image"
            className="absolute top-1/2 left-3 z-10 size-10 -translate-y-1/2"
            onClick={prev}
          >
            <ChevronLeftIcon className="size-6" />
          </LightboxButton>
          <LightboxButton
            aria-label="Next image"
            className="absolute top-1/2 right-3 z-10 size-10 -translate-y-1/2"
            onClick={next}
          >
            <ChevronRightIcon className="size-6" />
          </LightboxButton>
        </>
      )}
    </>
  );
}

function LightboxButton({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        "rounded-full bg-black/50 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white",
        className,
      )}
      {...props}
    />
  );
}

function Stage({
  image,
  many,
  onClose,
}: {
  image: PreviewImage;
  many: boolean;
  onClose: () => void;
}) {
  const [scale, setScale] = React.useState(1);
  const [rotation, setRotation] = React.useState(0);
  const [offset, setOffset] = React.useState({ x: 0, y: 0 });
  const [loaded, setLoaded] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const dragRef = React.useRef<{
    pointerX: number;
    pointerY: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const clampScale = (value: number) =>
    Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));

  const zoomTo = (value: number) => {
    const nextScale = clampScale(value);
    setScale(nextScale);
    if (nextScale === 1) setOffset({ x: 0, y: 0 });
  };
  const reset = () => {
    setScale(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "+" || e.key === "=")
        setScale((s) => clampScale(s + SCALE_STEP));
      if (e.key === "-") zoomTo(scale - SCALE_STEP);
      if (e.key === "0") reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale]);

  const onPointerDown = (e: React.PointerEvent<HTMLImageElement>) => {
    if (scale <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLImageElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setOffset({
      x: drag.offsetX + (e.clientX - drag.pointerX),
      y: drag.offsetY + (e.clientY - drag.pointerY),
    });
  };
  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const download = async () => {
    try {
      const response = await fetch(image.src);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = image.src.split("/").pop() ?? "image";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      // Cross-origin without CORS — best effort: open it instead.
      window.open(image.src, "_blank", "noopener");
    }
  };

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      // Close only on true backdrop clicks, not clicks on the image/controls.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onWheel={(e) => zoomTo(scale - Math.sign(e.deltaY) * SCALE_STEP)}
    >
      {!loaded && <Spinner className="absolute size-8 text-white" />}

      {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary runtime URLs (local driver + S3), next/image needs preconfigured remotePatterns */}
      <img
        src={image.src}
        alt={image.alt ?? ""}
        draggable={false}
        onLoad={() => setLoaded(true)}
        onDoubleClick={() => zoomTo(scale > 1 ? 1 : 2)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={cn(
          "max-h-[calc(100svh-7rem)] max-w-[calc(100vw-2rem)] object-contain select-none",
          !dragging && "transition-transform duration-150",
          scale > 1
            ? dragging
              ? "cursor-grabbing"
              : "cursor-grab"
            : "cursor-zoom-in",
          !loaded && "opacity-0",
        )}
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale}) rotate(${rotation}deg)`,
        }}
      />

      <div className="absolute top-4 right-4 z-10 flex items-center gap-1 rounded-full bg-black/50 p-1 backdrop-blur-sm">
        <LightboxButton
          aria-label="Zoom out"
          className="size-8 bg-transparent"
          disabled={scale <= MIN_SCALE}
          onClick={() => zoomTo(scale - SCALE_STEP)}
        >
          <ZoomOutIcon className="size-4" />
        </LightboxButton>
        <button
          type="button"
          title="Reset zoom"
          aria-label="Reset zoom"
          onClick={reset}
          className="w-12 cursor-pointer text-center text-xs font-medium text-white tabular-nums"
        >
          {Math.round(scale * 100)}%
        </button>
        <LightboxButton
          aria-label="Zoom in"
          className="size-8 bg-transparent"
          disabled={scale >= MAX_SCALE}
          onClick={() => zoomTo(scale + SCALE_STEP)}
        >
          <ZoomInIcon className="size-4" />
        </LightboxButton>
        <div className="mx-0.5 h-4 w-px bg-white/20" />
        <LightboxButton
          aria-label="Rotate 90°"
          className="size-8 bg-transparent"
          onClick={() => setRotation((r) => r + 90)}
        >
          <RotateCwIcon className="size-4" />
        </LightboxButton>
        <LightboxButton
          aria-label="Download image"
          className="size-8 bg-transparent"
          onClick={download}
        >
          <DownloadIcon className="size-4" />
        </LightboxButton>
        <LightboxButton
          aria-label="Open in new tab"
          className="size-8 bg-transparent"
          onClick={() => window.open(image.src, "_blank", "noopener")}
        >
          <ExternalLinkIcon className="size-4" />
        </LightboxButton>
        <div className="mx-0.5 h-4 w-px bg-white/20" />
        <DialogPrimitive.Close asChild>
          <LightboxButton aria-label="Close" className="size-8 bg-transparent">
            <XIcon className="size-4" />
          </LightboxButton>
        </DialogPrimitive.Close>
      </div>

      {(image.caption ?? image.alt) && (
        <div
          className={cn(
            "absolute bottom-4 left-1/2 z-10 max-w-[80vw] -translate-x-1/2 truncate rounded-full bg-black/50 px-4 py-1.5 text-sm text-white backdrop-blur-sm",
            many && "bottom-14",
          )}
        >
          {image.caption ?? image.alt}
        </div>
      )}
    </div>
  );
}
