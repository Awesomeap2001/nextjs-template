"use client";

import * as React from "react";
import { ImageUpIcon, Loader2Icon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ImageCropDialog } from "@/components/image-crop-dialog";
import { ImageDropzone } from "@/components/image-dropzone";

import { uploadBlogImage } from "./use-blog-posts";

export function PostCoverField({
  url,
  onChange,
  maxImageSizeMb,
}: {
  url: string | null;
  onChange: (cover: { key: string; url: string } | null) => void;
  maxImageSizeMb: number;
}) {
  const [picked, setPicked] = React.useState<File | null>(null);
  const [replacing, setReplacing] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  async function upload(file: File) {
    setUploading(true);
    try {
      onChange(await uploadBlogImage(file));
      setPicked(null);
      setReplacing(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      {url && !replacing ? (
        <div className="space-y-2">
          <div className="relative overflow-hidden rounded-lg border">
            {/* eslint-disable-next-line @next/next/no-img-element -- runtime storage URLs; next/image needs remotePatterns */}
            <img
              src={url}
              alt="Cover"
              className="aspect-video w-full object-cover"
            />
            {uploading && (
              <div className="bg-background/70 absolute inset-0 grid place-items-center">
                <Loader2Icon className="size-5 animate-spin" />
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => setReplacing(true)}
            >
              <ImageUpIcon />
              Replace
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => onChange(null)}
            >
              <Trash2Icon />
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <ImageDropzone
            maxSizeMb={maxImageSizeMb}
            onFileSelected={setPicked}
            disabled={uploading}
            className="py-6"
          />
          {replacing && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => setReplacing(false)}
            >
              Keep current cover
            </Button>
          )}
        </div>
      )}

      <ImageCropDialog
        file={picked}
        aspect={16 / 9}
        title="Crop cover image"
        onCropped={upload}
        onClose={() => setPicked(null)}
      />
    </>
  );
}
