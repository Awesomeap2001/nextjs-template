import sharp from "sharp";
import { v7 as uuidv7 } from "uuid";

import { IMAGE_MIME_TYPES } from "@/constants";
import { env } from "@/lib/env";
import { storage } from "@/server/storage";

/**
 * Media upload pipeline. Every image is re-encoded to WebP (quality + size
 * caps from env) before it hits storage — originals never land on disk/S3.
 */

export { IMAGE_MIME_TYPES };

export const MAX_IMAGE_SIZE_BYTES = env.STORAGE_MAX_FILE_SIZE_MB * 1024 * 1024;

/**
 * Compress `input` to WebP and store it under `folder/`. Returns the storage
 * key (what goes in the DB) — map through `getMediaUrl` before sending to the
 * client. Throws if the buffer isn't a decodable image.
 */
export async function saveImage(input: Buffer, folder: string) {
  const webp = await sharp(input, { animated: true })
    // Bake EXIF orientation in — re-encoding strips the metadata carrying it.
    .rotate()
    .resize({
      width: env.STORAGE_IMAGE_MAX_DIMENSION,
      height: env.STORAGE_IMAGE_MAX_DIMENSION,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: env.STORAGE_IMAGE_QUALITY })
    .toBuffer();

  const key = `${folder}/${uuidv7()}.webp`;
  await storage.put(key, webp, "image/webp");
  return key;
}

/** Delete a stored image. External URLs (OAuth avatars) aren't ours — no-op. */
export async function deleteImage(key: string | null | undefined) {
  if (!key || /^https?:\/\//i.test(key)) return;
  await storage.delete(key);
}
