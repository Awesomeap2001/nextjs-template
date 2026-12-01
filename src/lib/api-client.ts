import axios, { type AxiosError } from "axios";

/**
 * Shared axios instance for **client-side** API calls (TanStack Query fetchers,
 * mutations). `baseURL: "/api"` is browser-relative, so every caller passes just
 * the resource path (e.g. `api.get("/admin/users")`) instead of repeating the
 * host + `/api` prefix. Server code should call services directly, not this.
 */
// No default Content-Type: axios sets `application/json` for object payloads
// by itself, and FormData needs the browser-set multipart boundary — a pinned
// JSON header would break uploads.
export const api = axios.create({
  baseURL: "/api",
});

/**
 * Normalize errors so callers (and React Query's `error`) get a readable
 * `message`: prefer the route's `{ success, message, data }` envelope message,
 * else the axios message. Re-throws so query/mutation `onError` and `isError`
 * still fire.
 */
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string } | Blob>) => {
    let data = error.response?.data;
    // `responseType: "blob"` downloads get their JSON error envelope as a Blob.
    if (data instanceof Blob && data.type.includes("json")) {
      data = JSON.parse(await data.text()) as { message?: string };
    }
    const message =
      (data && !(data instanceof Blob) ? data.message : undefined) ??
      error.message ??
      "Request failed";
    return Promise.reject(new Error(message));
  },
);

/**
 * Download a file route (e.g. a CSV export) through the shared client, so
 * auth errors surface as normal `Error`s. Returns whether the server capped
 * the export.
 */
export async function downloadFile(
  path: string,
  params?: Record<string, unknown>,
) {
  const response = await api.get<Blob>(path, { params, responseType: "blob" });
  const disposition = String(response.headers["content-disposition"] ?? "");
  const filename = /filename="([^"]+)"/.exec(disposition)?.[1] ?? "download";

  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { truncated: response.headers["x-export-truncated"] === "true" };
}
