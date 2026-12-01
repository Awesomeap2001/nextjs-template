import { NextResponse } from "next/server";

/**
 * The single JSON shape EVERY `/api/*` route returns — success or failure.
 * `data` holds the payload on success, or optional error details (e.g. Zod
 * issues) on failure. Import the type on the client to type-unwrap responses.
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
}

/** Build a success envelope (2xx). */
export function apiSuccess<T>(data: T, message = "Success", status = 200) {
  return NextResponse.json<ApiResponse<T>>(
    { success: true, message, data },
    { status },
  );
}

/** Build an error envelope (non-2xx). `data` carries optional error details. */
export function apiError(message: string, status = 500, data: unknown = null) {
  return NextResponse.json<ApiResponse>(
    { success: false, message, data },
    { status },
  );
}

/**
 * File download — the one non-envelope success response. Errors before this
 * point still use the JSON envelope.
 */
export function csvResponse(csv: string, filename: string, truncated = false) {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      ...(truncated && { "X-Export-Truncated": "true" }),
    },
  });
}
