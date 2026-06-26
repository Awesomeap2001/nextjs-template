import { notFound } from "next/navigation";

/**
 * Catch-all for unknown `/admin/*` routes. Rendering inside the `(panel)`
 * layout and calling `notFound()` makes the admin 404 (`not-found.tsx`) show
 * within the admin shell instead of falling back to the public 404.
 */
export default function AdminCatchAll(): never {
  notFound();
}
