import { env } from "@/lib/env";
import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";
import { getMediaUrl } from "@/server/storage";
import { getAdminById, updateAdminImage } from "@/services/admin";
import {
  deleteImage,
  IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  saveImage,
} from "@/services/media";

/** Self-service admin avatar — mirrors `/api/me/avatar` for the admins table. */
export const POST = withAdminHandler(async (req, _ctx, session) => {
  const admin = await getAdminById(session.id);
  if (!admin) throw HttpError.unauthorized();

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
    key = await saveImage(Buffer.from(await file.arrayBuffer()), "avatars");
  } catch {
    throw HttpError.badRequest("Could not process image");
  }

  await updateAdminImage(admin.id, key);
  await deleteImage(admin.image);

  return apiSuccess({ url: getMediaUrl(key) }, "Avatar updated");
});

export const DELETE = withAdminHandler(async (_req, _ctx, session) => {
  const admin = await getAdminById(session.id);
  if (!admin) throw HttpError.unauthorized();

  await updateAdminImage(admin.id, null);
  await deleteImage(admin.image);

  return apiSuccess(null, "Avatar removed");
});
