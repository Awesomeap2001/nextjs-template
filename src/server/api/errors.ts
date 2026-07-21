/**
 * Error carrying an HTTP status. Throw one (directly or via `HttpError`) from a
 * route or service; `withErrorHandler` turns it into an `apiError` envelope with
 * the right status. Mirrors express' `http-errors` pattern.
 */
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    /** Optional detail attached to the response `data` (e.g. field errors). */
    public readonly details: unknown = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Factories for the common HTTP errors — `throw HttpError.notFound()`. */
export const HttpError = {
  badRequest: (message = "Bad request", details?: unknown) =>
    new ApiError(400, message, details),
  unauthorized: (message = "Unauthorized") => new ApiError(401, message),
  forbidden: (message = "Forbidden") => new ApiError(403, message),
  notFound: (message = "Not found") => new ApiError(404, message),
  conflict: (message = "Conflict") => new ApiError(409, message),
  tooManyRequests: (message = "Too many requests") =>
    new ApiError(429, message),
  unprocessable: (message = "Unprocessable entity", details?: unknown) =>
    new ApiError(422, message, details),
  internal: (message = "Internal server error") => new ApiError(500, message),
};
