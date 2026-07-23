import { apiSuccess, HttpError, withUserHandler } from "@/server/api";
import { getMediaUrl } from "@/server/storage";
import { getUserById } from "@/services/user";

/**
 * The signed-in user's profile — reference impl for a Bearer-guarded route:
 * `withUserHandler` verifies the access token (no DB), the handler then hits
 * the DB only for the data it actually needs.
 */
export const GET = withUserHandler(async (_req, _ctx, session) => {
  const user = await getUserById(session.userId);
  if (!user) throw HttpError.unauthorized();

  return apiSuccess({
    id: user.id,
    name: user.name,
    email: user.email,
    image: getMediaUrl(user.image),
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  });
});
