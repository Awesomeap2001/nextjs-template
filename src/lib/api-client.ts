import axios, { type AxiosError } from "axios";

/**
 * Shared axios instance for **client-side** API calls (TanStack Query fetchers,
 * mutations). `baseURL: "/api"` is browser-relative, so every caller passes just
 * the resource path (e.g. `api.get("/admin/users")`) instead of repeating the
 * host + `/api` prefix. Server code should call services directly, not this.
 */
export const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

/**
 * Normalize errors so callers (and React Query's `error`) get a readable
 * `message`: prefer the route's `{ success, message, data }` envelope message,
 * else the axios message. Re-throws so query/mutation `onError` and `isError`
 * still fire.
 */
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    const message =
      error.response?.data?.message ?? error.message ?? "Request failed";
    return Promise.reject(new Error(message));
  },
);
