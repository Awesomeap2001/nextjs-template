import { HttpError } from "@/server/api";
import { auth } from "@/server/auth";
import { getUserById } from "@/services/user";

/** Session-guarded (browser) routes — 401 JSON, never a redirect. */
export async function requireViewer() {
  const session = await auth();
  const user = session?.user ? await getUserById(session.user.id) : null;
  if (!user) throw HttpError.unauthorized();
  return { userId: user.id, since: user.createdAt };
}
