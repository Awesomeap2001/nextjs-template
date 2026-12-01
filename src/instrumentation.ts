import { type Instrumentation } from "next";

// Server components, server actions and route handlers that throw past
// `withErrorHandler` (which captures its own 500s) land here.
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { captureError } = await import("@/server/error-tracking");
  const digest =
    typeof error === "object" && error && "digest" in error
      ? String(error.digest)
      : undefined;
  await captureError(error, {
    source: context.routeType,
    method: request.method,
    path: request.path,
    digest,
    metadata: {
      routePath: context.routePath,
      renderSource: context.renderSource,
    },
  });
};
