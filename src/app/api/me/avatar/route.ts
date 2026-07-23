import { env } from "@/lib/env";
import { apiSuccess, HttpError, withErrorHandler } from "@/server/api";
import { auth } from "@/server/auth";
import { getMediaUrl } from "@/server/storage";
import {
  deleteImage,
  IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  saveImage,
} from "@/services/media";
import { getUserById, updateUserImage } from "@/services/user";

/** Session-guarded (browser) route — 401 JSON, never a redirect. */
async function requireUser() {
  const session = await auth();
  const user = session?.user ? await getUserById(session.user.id) : null;
  if (!user) throw HttpError.unauthorized();
  return user;
}

export const POST = withErrorHandler(async (req) => {
  const user = await requireUser();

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

  await updateUserImage(user.id, key);
  await deleteImage(user.image);

  return apiSuccess({ url: getMediaUrl(key) }, "Avatar updated");
});

export const DELETE = withErrorHandler(async () => {
  const user = await requireUser();

  await updateUserImage(user.id, null);
  await deleteImage(user.image);

  return apiSuccess(null, "Avatar removed");
});
