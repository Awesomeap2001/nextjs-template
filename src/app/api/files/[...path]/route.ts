import { promises as fs } from "fs";

import { HttpError, withErrorHandler } from "@/server/api";
import { resolveLocalPath } from "@/server/storage";

const CONTENT_TYPES: Record<string, string> = {
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  avif: "image/avif",
};

/**
 * Serves locally stored uploads (STORAGE_DRIVER=local). Keys are unique
 * (UUIDv7) so responses cache forever. Unknown extensions download as
 * octet-stream — the browser never renders them (no stored XSS via upload).
 */
export const GET = withErrorHandler<{ params: Promise<{ path: string[] }> }>(
  async (_req, ctx) => {
    const { path: segments } = await ctx.params;
    const key = segments.join("/");
    const filePath = resolveLocalPath(key);
    if (!filePath) throw HttpError.notFound();

    const file = await fs.readFile(filePath).catch(() => null);
    if (!file) throw HttpError.notFound();

    const ext = key.split(".").pop()?.toLowerCase() ?? "";
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": CONTENT_TYPES[ext] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  },
);
