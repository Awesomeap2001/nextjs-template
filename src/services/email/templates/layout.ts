import { APP_NAME } from "@/constants";

/** Escape user-supplied values before interpolating them into email HTML. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Shared HTML shell for all emails. Uses inline styles only — most email
 * clients strip `<style>` blocks and external CSS.
 */
export function emailLayout({
  heading,
  body,
}: {
  heading: string;
  body: string;
}): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <div style="max-width:560px;margin:0 auto;padding:32px 16px;">
      <div style="background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;padding:32px;">
        <h1 style="margin:0 0 16px;font-size:20px;">${heading}</h1>
        ${body}
      </div>
      <p style="text-align:center;color:#71717a;font-size:12px;margin-top:24px;">
        © ${APP_NAME}
      </p>
    </div>
  </body>
</html>`;
}
