import { env } from "@/lib/env";
import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";
import { getMediaUrl } from "@/server/storage";
import {
  IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  saveImage,
} from "@/services/media";

/** Cover + inline editor images. Returns the key (stored on the post) and its URL (for display). */
export const POST = withAdminHandler(async (req) => {
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw HttpError.badRequest("No file provided");
  if (!IMAGE_MIME_TYPES.includes(file.type))
    throw HttpError.badRequest("Unsupported image type");
  if (file.size > MAX_IMAGE_SIZE_BYTES)
    throw HttpError.badRequest(
      `Image must be under ${env.STORAGE_MAX_FILE_SIZE_MB}MB`,
    );

  let key: string;
  try {
    key = await saveImage(Buffer.from(await file.arrayBuffer()), "blog");
  } catch {
    throw HttpError.badRequest("Could not process image");
  }

  return apiSuccess({ key, url: getMediaUrl(key) }, "Image uploaded", 201);
}, "blog.manage");
