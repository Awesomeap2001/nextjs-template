"use client";

import * as React from "react";
import {
  RotateCcwSquareIcon,
  RotateCwSquareIcon,
  Undo2Icon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import Cropper from "react-easy-crop";
import { toast } from "sonner";

import { cropImageToFile, type CropArea } from "@/lib/image-crop";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

const DEFAULT_ASPECT_PRESETS = [
  { label: "1:1", value: 1 },
  { label: "4:3", value: 4 / 3 },
  { label: "3:2", value: 3 / 2 },
  { label: "16:9", value: 16 / 9 },
];

/**
 * Crop dialog for a just-picked image (pair with `ImageDropzone`). Opens
 * whenever `file` is set; "Save" crops client-side (canvas) and hands the
 * result to `onCropped`. `aspect` 1 + `circular` = avatar mode (fixed ratio);
 * rect mode also offers aspect presets. Zoom, 90° rotation and straightening
 * are built in.
 */
export function ImageCropDialog({
  file,
  aspect = 1,
  circular = false,
  title = "Crop image",
  onCropped,
  onClose,
}: {
  file: File | null;
  aspect?: number;
  circular?: boolean;
  title?: string;
  onCropped: (file: File) => void | Promise<void>;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!file} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Drag to reposition; zoom, rotate and straighten below.
          </DialogDescription>
        </DialogHeader>
        {file && (
          <CropperBody
            key={file.name + file.lastModified}
            file={file}
            aspect={aspect}
            circular={circular}
            onCropped={onCropped}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Child so each picked file mounts fresh (Radix unmounts on close). */
function CropperBody({
  file,
  aspect: initialAspect,
  circular,
  onCropped,
}: {
  file: File;
  aspect: number;
  circular: boolean;
  onCropped: (file: File) => void | Promise<void>;
}) {
  // Blob URL must be created inside the effect (not useMemo): StrictMode
  // re-runs effects after cleanup, and only an effect body can recreate the
  // URL its cleanup revoked — otherwise Cropper points at a dead blob.
  const [src, setSrc] = React.useState<string | null>(null);
  React.useEffect(() => {
    const url = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing an external resource's lifetime, not derived state
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const [crop, setCrop] = React.useState({ x: 0, y: 0 });
  const [zoom, setZoom] = React.useState(1);
  // Google-Photos-style split: quarter turns from the buttons + fine
  // straighten from the slider, summed into what the cropper renders.
  const [quarterTurns, setQuarterTurns] = React.useState(0);
  const [straighten, setStraighten] = React.useState(0);
  const [aspect, setAspect] = React.useState(initialAspect);
  const [area, setArea] = React.useState<CropArea | null>(null);
  const [saving, setSaving] = React.useState(false);

  const rotation = quarterTurns * 90 + straighten;
  // What the readout shows: full turns collapse back to 0–359°.
  const displayRotation = ((rotation % 360) + 360) % 360;
  const isDirty = zoom !== 1 || rotation !== 0 || crop.x !== 0 || crop.y !== 0;

  const resetRotation = () => {
    setQuarterTurns(0);
    setStraighten(0);
  };

  const reset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    resetRotation();
    setAspect(initialAspect);
  };

  const onSave = async () => {
    if (!area || !src) return;
    setSaving(true);
    try {
      await onCropped(await cropImageToFile(src, area, rotation, file.name));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not crop image");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="bg-muted relative h-72 overflow-hidden rounded-md">
        {src && (
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
            rotation={rotation}
            aspect={aspect}
            cropShape={circular ? "round" : "rect"}
            showGrid={!circular}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, areaPixels) => setArea(areaPixels)}
          />
        )}
      </div>

      <div className="grid gap-3">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground w-20 shrink-0 text-xs">
            Zoom
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Zoom out"
            className="size-7"
            disabled={zoom <= MIN_ZOOM}
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP))}
          >
            <ZoomOutIcon className="size-4" />
          </Button>
          <input
            type="range"
            aria-label="Zoom"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="accent-primary w-full"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Zoom in"
            className="size-7"
            disabled={zoom >= MAX_ZOOM}
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP))}
          >
            <ZoomInIcon className="size-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-muted-foreground w-20 shrink-0 text-xs">
            Straighten
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Rotate 90° counter-clockwise"
            className="size-7"
            onClick={() => setQuarterTurns((q) => (q + 3) % 4)}
          >
            <RotateCcwSquareIcon className="size-4" />
          </Button>
          <input
            type="range"
            aria-label="Straighten"
            min={-45}
            max={45}
            step={1}
            value={straighten}
            onChange={(e) => setStraighten(Number(e.target.value))}
            className="accent-primary w-full"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Rotate 90° clockwise"
            className="size-7"
            onClick={() => setQuarterTurns((q) => (q + 1) % 4)}
          >
            <RotateCwSquareIcon className="size-4" />
          </Button>
          <button
            type="button"
            title="Reset rotation"
            aria-label="Reset rotation"
            disabled={rotation === 0}
            onClick={resetRotation}
            className="text-muted-foreground hover:text-foreground w-10 shrink-0 cursor-pointer text-right text-xs tabular-nums disabled:cursor-default"
          >
            {displayRotation}°
          </button>
        </div>

        {!circular && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground w-20 shrink-0 text-xs">
              Aspect
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DEFAULT_ASPECT_PRESETS.map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  size="sm"
                  variant={aspect === preset.value ? "secondary" : "outline"}
                  className={cn(
                    "h-7 px-2.5 text-xs",
                    aspect === preset.value && "border-primary border",
                  )}
                  onClick={() => setAspect(preset.value)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>

      <DialogFooter className="gap-2 sm:justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={!isDirty || saving}
          onClick={reset}
        >
          <Undo2Icon />
          Reset
        </Button>
        <div className="flex gap-2">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={saving}>
              Cancel
            </Button>
          </DialogClose>
          <Button type="button" onClick={onSave} disabled={saving || !area}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}
