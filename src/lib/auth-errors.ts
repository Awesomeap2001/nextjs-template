/**
 * Auth.js redirects failed sign-ins to the sign-in page with `?error=<code>`.
 * Map known codes to user-facing copy; anything else gets the generic line —
 * the raw query value is never rendered.
 */
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  // Same email already has an account (usually email + password). Auth.js
  // refuses to auto-link on purpose: anyone could have registered that email
  // first, and linking would hand them the OAuth owner's account.
  OAuthAccountNotLinked:
    "An account with this email already exists. Sign in with the method you used before (e.g. email and password).",
  OAuthCallbackError:
    "Sign-in with that provider didn't complete. Please try again.",
  OAuthSignin: "Couldn't start sign-in with that provider. Please try again.",
  AccessDenied: "Access denied. You don't have permission to sign in.",
  Verification: "This sign-in link is invalid or has expired.",
  CredentialsSignin: "Invalid email or password.",
  Configuration: "Sign-in is temporarily unavailable. Please try again later.",
};

const DEFAULT_MESSAGE =
  "Something went wrong signing you in. Please try again.";

export function authErrorMessage(code: string | string[] | undefined) {
  if (!code) return null;
  const key = Array.isArray(code) ? code[0] : code;
  // Own keys only — `?error=constructor` must not resolve to Object.prototype members.
  return key && Object.hasOwn(AUTH_ERROR_MESSAGES, key)
    ? AUTH_ERROR_MESSAGES[key]
    : DEFAULT_MESSAGE;
}
