"use client";

import * as React from "react";
import { ImageIcon, UploadIcon } from "lucide-react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";

import { IMAGE_MIME_TYPES } from "@/constants";
import { cn } from "@/lib/utils";

/**
 * Drag-and-drop (or click-to-browse) image picker. Validation happens here —
 * type + size rejects surface as toasts — the chosen `File` goes to
 * `onFileSelected` (typically into an `ImageCropDialog`).
 */
export function ImageDropzone({
  onFileSelected,
  maxSizeMb = 5,
  disabled,
  className,
}: {
  onFileSelected: (file: File) => void;
  maxSizeMb?: number;
  disabled?: boolean;
  className?: string;
}) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: Object.fromEntries(IMAGE_MIME_TYPES.map((type) => [type, []])),
    maxSize: maxSizeMb * 1024 * 1024,
    multiple: false,
    disabled,
    onDropAccepted: (files) => {
      if (files[0]) onFileSelected(files[0]);
    },
    onDropRejected: (rejections) => {
      const code = rejections[0]?.errors[0]?.code;
      toast.error(
        code === "file-too-large"
          ? `Image must be under ${maxSizeMb}MB`
          : "Unsupported image type",
      );
    },
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "border-muted-foreground/25 hover:border-muted-foreground/50 hover:bg-muted/50 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors",
        isDragActive && "border-primary bg-primary/5",
        disabled && "pointer-events-none opacity-50",
        className,
      )}
    >
      <input {...getInputProps()} />
      {isDragActive ? (
        <ImageIcon className="text-primary size-6" />
      ) : (
        <UploadIcon className="text-muted-foreground size-6" />
      )}
      <div className="text-sm">
        {isDragActive ? (
          <span className="text-primary font-medium">Drop the image here</span>
        ) : (
          <>
            <span className="font-medium">Drag &amp; drop</span>
            <span className="text-muted-foreground">
              {" "}
              an image, or click to browse
            </span>
          </>
        )}
      </div>
      <p className="text-muted-foreground text-xs">
        JPEG, PNG, WebP, GIF or AVIF — up to {maxSizeMb}MB
      </p>
    </div>
  );
}
