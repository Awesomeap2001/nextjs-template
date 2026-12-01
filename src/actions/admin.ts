"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import QRCode from "qrcode";

import {
  ADMIN_2FA_COOKIE,
  ADMIN_2FA_PENDING_MAX_AGE,
  ADMIN_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  APP_URL,
  ROUTES,
} from "@/constants";
import { can, PERMISSION_DENIED, roleCovers } from "@/constants/rbac";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { sendPasswordResetEmail } from "@/services/email";
import {
  createAdminSession,
  deleteAdminSession,
  deleteAdminSessions,
  getAdminSessionById,
} from "@/services/admin-session";
import {
  consumeAdminPasswordResetToken,
  createAdminPasswordResetToken,
} from "@/services/password-reset";
import { adminActor, anonymousActor, audit, diffFields } from "@/server/audit";
import { getAdminSession, requireAdmin } from "@/server/auth/admin";
import {
  signAdminPendingToken,
  signAdminToken,
  verifyAdminPendingToken,
} from "@/server/auth/admin-token";
import { fakePasswordCheck, verifyPassword } from "@/server/auth/password";
import {
  generateTotpSecret,
  totpKeyUri,
  verifyTotpCode,
} from "@/server/auth/totp";
import { decryptSecret, encryptSecret } from "@/server/crypto";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import {
  anyAdminExists,
  clearAdminTotp,
  createAdmin as createAdminRecord,
  deleteAdminById,
  enableAdminTotp,
  getAdminByEmail,
  getAdminById,
  isAdminEmailTaken,
  setAdminTotpSecret,
  updateAdmin as updateAdminRecord,
  updateAdminName,
  updateAdminPassword,
} from "@/services/admin";
import {
  adminCreateAdminSchema,
  adminLoginSchema,
  adminProfileSchema,
  adminTotpCodeSchema,
  adminUpdateAdminSchema,
  changeAdminPasswordSchema,
  disableAdminTotpSchema,
  newAdminSchema,
  type AdminCreateAdminInput,
  type AdminProfileInput,
  type AdminLoginInput,
  type AdminTotpCodeInput,
  type AdminUpdateAdminInput,
  type ChangeAdminPasswordInput,
  type DisableAdminTotpInput,
  type NewAdminInput,
} from "@/validations/admin";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordInput,
  type ResetPasswordInput,
} from "@/validations/auth";

export interface AdminActionState {
  error?: string;
  success?: string;
  /** Password accepted, but a TOTP code is required to finish signing in. */
  requiresTotp?: boolean;
}

/** Create a DB session for the admin and issue the cookie pointing at it. */
async function startAdminSession(admin: {
  id: string;
  email: string;
  role: string;
}) {
  const session = await createAdminSession(admin.id);
  if (!session) throw new Error("Could not create admin session");
  const token = await signAdminToken({ ...admin, sessionId: session.id });
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });
}

/** Sign in an admin against the separate `admins` table. */
export async function adminLogin(
  input: AdminLoginInput,
): Promise<AdminActionState> {
  const parsed = adminLoginSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { email } = parsed.data;
  if (!(await allowAuthAttempt("admin-login", email))) {
    logger.warn("Admin login rate limited", { email });
    await audit({
      action: "admin.login_failed",
      actor: anonymousActor(email),
      metadata: { reason: "rate_limited" },
    });
    return { error: RATE_LIMIT_MESSAGE };
  }

  const admin = await getAdminByEmail(email);
  if (!admin) {
    // Equalize timing with the real-verify path (no email enumeration).
    fakePasswordCheck(parsed.data.password);
    await audit({
      action: "admin.login_failed",
      actor: anonymousActor(email),
      metadata: { reason: "unknown_email" },
    });
    return { error: "Invalid email or password" };
  }
  if (!verifyPassword(parsed.data.password, admin.passwordHash)) {
    await audit({
      action: "admin.login_failed",
      actor: anonymousActor(email),
      target: { type: "admin", id: admin.id, label: admin.email },
      metadata: { reason: "bad_password" },
    });
    return { error: "Invalid email or password" };
  }

  // 2FA: password alone doesn't get a session — park a short-lived pending
  // token and ask for the authenticator code.
  if (admin.totpSecret && admin.totpEnabledAt) {
    const pending = await signAdminPendingToken(admin.id);
    (await cookies()).set(ADMIN_2FA_COOKIE, pending, {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      path: "/",
      maxAge: ADMIN_2FA_PENDING_MAX_AGE,
    });
    return { requiresTotp: true };
  }

  await startAdminSession({
    id: admin.id,
    email: admin.email,
    role: admin.role,
  });
  await audit({ action: "admin.login", actor: adminActor(admin) });
  redirect(ROUTES.admin);
}

/** Step 2 of a 2FA login: exchange the pending cookie + TOTP code for a session. */
export async function adminVerifyTotp(
  input: AdminTotpCodeInput,
): Promise<AdminActionState> {
  const parsed = adminTotpCodeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const cookieStore = await cookies();
  const pending = cookieStore.get(ADMIN_2FA_COOKIE)?.value;
  const adminId = pending ? await verifyAdminPendingToken(pending) : null;
  if (!adminId) {
    return { error: "Your sign-in expired. Please enter your password again." };
  }

  if (!(await allowAuthAttempt("admin-totp", adminId))) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const admin = await getAdminById(adminId);
  const secret = admin?.totpSecret ? decryptSecret(admin.totpSecret) : null;
  if (!admin || !secret) {
    return { error: "Two-factor authentication is not set up." };
  }
  if (!verifyTotpCode(secret, parsed.data.code)) {
    // Password was right: a stream of these means someone holds the password.
    await audit({
      action: "admin.totp_failed",
      actor: anonymousActor(admin.email),
      target: { type: "admin", id: admin.id, label: admin.email },
    });
    return { error: "Invalid code. Try again." };
  }

  cookieStore.delete(ADMIN_2FA_COOKIE);
  await startAdminSession({
    id: admin.id,
    email: admin.email,
    role: admin.role,
  });
  await audit({
    action: "admin.login",
    actor: adminActor(admin),
    metadata: { twoFactor: true },
  });
  redirect(ROUTES.admin);
}

/**
 * Create the very first admin. Only works while the `admins` table is empty,
 * so it can't be abused to self-promote once the panel is set up.
 */
export async function bootstrapAdmin(
  input: NewAdminInput,
): Promise<AdminActionState> {
  if (await anyAdminExists()) {
    return { error: "An admin already exists. Please sign in." };
  }

  const parsed = newAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const admin = await createAdminRecord({ ...parsed.data, role: "superadmin" });
  if (!admin) return { error: "Could not create admin" };

  await startAdminSession(admin);
  await audit({
    action: "admin.bootstrap",
    actor: adminActor(admin),
    target: { type: "admin", id: admin.id, label: admin.email },
  });
  redirect(ROUTES.admin);
}

/** Step 1: email an admin reset link. Never reveals whether the email exists. */
export async function requestAdminPasswordReset(
  input: ForgotPasswordInput,
): Promise<AdminActionState> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (!(await allowAuthAttempt("admin-password-reset", parsed.data.email))) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const admin = await getAdminByEmail(parsed.data.email);
  await audit({
    action: "admin.password_reset_request",
    actor: anonymousActor(parsed.data.email),
    target: admin
      ? { type: "admin", id: admin.id, label: admin.email }
      : undefined,
    metadata: { accountFound: !!admin },
  });
  if (admin) {
    const token = await createAdminPasswordResetToken(admin.id);
    const resetUrl = `${APP_URL}${ROUTES.adminResetPassword}?token=${token}`;
    try {
      await sendPasswordResetEmail(admin.email, {
        name: admin.name,
        resetUrl,
      });
    } catch (err) {
      logger.warn("Admin password-reset email failed", err);
    }
  }

  return {
    success:
      "If an admin account exists for that email, a reset link is on its way.",
  };
}

/** Step 2: validate the token and set the new admin password. */
export async function resetAdminPassword(
  input: ResetPasswordInput,
): Promise<AdminActionState> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Keyed by token, not email: slows down brute-forcing token values.
  if (
    !(await allowAuthAttempt(
      "admin-reset-confirm",
      parsed.data.token.slice(0, 16),
    ))
  ) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const adminId = await consumeAdminPasswordResetToken(parsed.data.token);
  if (!adminId) {
    return { error: "This reset link is invalid or has expired." };
  }

  await updateAdminPassword(adminId, parsed.data.password);
  // Kill every open session — a stolen one dies the moment the owner resets.
  await deleteAdminSessions(adminId);
  logger.info("Admin password reset via email link, sessions revoked", {
    adminId,
  });
  const admin = await getAdminById(adminId);
  await audit({
    action: "admin.password_reset",
    actor: admin ? adminActor(admin) : anonymousActor(),
    target: { type: "admin", id: adminId, label: admin?.email },
  });
  return { success: "Your password has been reset. You can now sign in." };
}

export async function adminLogout() {
  // Delete the DB row, not just the cookie — a copied token dies too.
  const session = await getAdminSession();
  if (session) {
    await deleteAdminSession(session.sessionId);
    await audit({ action: "admin.logout", actor: adminActor(session) });
  }
  (await cookies()).delete(ADMIN_COOKIE);
  redirect(ROUTES.adminLogin);
}

export async function createAdmin(
  input: AdminCreateAdminInput,
): Promise<AdminActionState> {
  const session = await requireAdmin();
  if (!can(session, "admins.manage")) return { error: PERMISSION_DENIED };

  const parsed = adminCreateAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  if (!roleCovers(session.role, parsed.data.role)) {
    return { error: "You can't grant a role with more access than your own" };
  }

  if (await isAdminEmailTaken(parsed.data.email)) {
    return { error: "An admin with that email already exists" };
  }

  const admin = await createAdminRecord(parsed.data);
  if (admin) {
    await audit({
      action: "admin.create",
      actor: adminActor(session),
      target: { type: "admin", id: admin.id, label: admin.email },
      metadata: { role: admin.role },
    });
  }
  return { success: `Admin "${parsed.data.email}" created` };
}

/** Blank password keeps the current one. */
export async function updateAdmin(
  input: AdminUpdateAdminInput,
): Promise<AdminActionState> {
  const session = await requireAdmin();
  if (!can(session, "admins.manage")) return { error: PERMISSION_DENIED };

  const parsed = adminUpdateAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const target = await getAdminById(parsed.data.id);
  if (!target) return { error: "Admin not found" };
  if (
    !roleCovers(session.role, target.role) ||
    !roleCovers(session.role, parsed.data.role)
  ) {
    return { error: "You can't manage a role with more access than your own" };
  }

  // Demoting yourself could lock the panel out of superadmins entirely.
  if (parsed.data.id === session.id && parsed.data.role !== session.role) {
    return { error: "You cannot change your own role" };
  }

  if (await isAdminEmailTaken(parsed.data.email, parsed.data.id)) {
    return { error: "An admin with that email already exists" };
  }

  let password: string | undefined;
  if (parsed.data.password) password = parsed.data.password;

  await updateAdminRecord(parsed.data.id, {
    name: parsed.data.name,
    email: parsed.data.email,
    role: parsed.data.role,
    password,
  });

  // Password change revokes the target's sessions; when the target is the
  // caller, spare their current session so they aren't logged out mid-request.
  if (password) {
    await deleteAdminSessions(
      parsed.data.id,
      parsed.data.id === session.id ? session.sessionId : undefined,
    );
  }

  await audit({
    action: "admin.update",
    actor: adminActor(session),
    target: { type: "admin", id: target.id, label: target.email },
    metadata: {
      changes: diffFields(target, parsed.data, ["name", "email", "role"]),
      ...(password && { passwordSet: true }),
    },
  });
  return { success: "Admin updated" };
}

/**
 * Change the signed-in admin's own password. Requires the current password, so
 * a hijacked open session can't lock the owner out. The version bump revokes
 * every session — including this one, so we re-issue the caller's cookie.
 */
/** Self-service profile edit (topbar menu). Name only — email is immutable. */
export async function updateAdminProfile(
  input: AdminProfileInput,
): Promise<AdminActionState> {
  const session = await requireAdmin();

  const parsed = adminProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const before = await getAdminById(session.id);
  await updateAdminName(session.id, parsed.data.name);
  await audit({
    action: "admin.profile_update",
    actor: adminActor(session),
    target: { type: "admin", id: session.id, label: session.email },
    metadata: before
      ? { changes: diffFields(before, parsed.data, ["name"]) }
      : undefined,
  });
  return { success: "Profile updated" };
}

export async function changeAdminPassword(
  input: ChangeAdminPasswordInput,
): Promise<AdminActionState> {
  const session = await requireAdmin();

  const parsed = changeAdminPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const admin = await getAdminById(session.id);
  if (!admin) return { error: "Admin account not found" };

  if (!verifyPassword(parsed.data.currentPassword, admin.passwordHash)) {
    logger.warn("Admin password change rejected: wrong current password", {
      adminId: admin.id,
    });
    return { error: "Current password is incorrect" };
  }

  await updateAdminPassword(admin.id, parsed.data.newPassword);
  // Revoke everywhere except this session — the caller stays signed in.
  await deleteAdminSessions(admin.id, session.sessionId);
  logger.info("Admin password changed, other sessions revoked", {
    adminId: admin.id,
  });
  await audit({
    action: "admin.password_change",
    actor: adminActor(session),
    target: { type: "admin", id: admin.id, label: admin.email },
  });

  return { success: "Password changed. Other sessions have been signed out." };
}

/**
 * Revoke one session from the sessions page. Own sessions always; other
 * admins' only with `admins.manage` over their role. The current session is refused — that's logout.
 */
export async function revokeAdminSession(
  sessionId: string,
): Promise<AdminActionState> {
  const current = await requireAdmin();

  if (sessionId === current.sessionId) {
    return { error: "This is your current session — log out instead" };
  }

  const target = await getAdminSessionById(sessionId);
  if (!target) return { error: "Session not found" };
  if (target.adminId !== current.id) {
    const owner = await getAdminById(target.adminId);
    if (
      !can(current, "admins.manage") ||
      !owner ||
      !roleCovers(current.role, owner.role)
    ) {
      return { error: PERMISSION_DENIED };
    }
  }

  await deleteAdminSession(sessionId);
  logger.info("Admin session revoked", {
    adminId: current.id,
    targetAdminId: target.adminId,
    sessionId,
  });
  const ownEmail =
    target.adminId === current.id
      ? current.email
      : (await getAdminById(target.adminId))?.email;
  await audit({
    action: "admin.session_revoke",
    actor: adminActor(current),
    target: { type: "admin", id: target.adminId, label: ownEmail },
    metadata: { sessionId },
  });
  return { success: "Session revoked" };
}

/** Revoke all of the caller's sessions except the current one. */
export async function revokeOtherAdminSessions(): Promise<AdminActionState> {
  const current = await requireAdmin();

  await deleteAdminSessions(current.id, current.sessionId);
  logger.info("Admin revoked their other sessions", { adminId: current.id });
  await audit({
    action: "admin.sessions_revoke_others",
    actor: adminActor(current),
    target: { type: "admin", id: current.id, label: current.email },
  });
  return { success: "Signed out everywhere else" };
}

export interface TotpSetupState extends AdminActionState {
  /** Base32 secret for manual entry into the authenticator app. */
  secret?: string;
  /** otpauth:// URI (QR payload) for the same secret. */
  uri?: string;
  /** The same URI as a scannable QR code (PNG data URL). */
  qr?: string;
}

/**
 * Start 2FA setup for the signed-in admin: mint a secret and return it for
 * enrollment. Not enabled until `confirmAdminTotpSetup` proves a valid code.
 */
export async function beginAdminTotpSetup(): Promise<TotpSetupState> {
  const session = await requireAdmin();

  const admin = await getAdminById(session.id);
  if (!admin) return { error: "Admin account not found" };
  if (admin.totpEnabledAt) {
    return { error: "Two-factor authentication is already enabled." };
  }

  const secret = generateTotpSecret();
  await setAdminTotpSecret(admin.id, encryptSecret(secret));

  const uri = totpKeyUri(secret, admin.email);
  const qr = await QRCode.toDataURL(uri, { margin: 1, width: 320 });
  return { secret, uri, qr };
}

/** Finish 2FA setup by proving the authenticator produces valid codes. */
export async function confirmAdminTotpSetup(
  input: AdminTotpCodeInput,
): Promise<AdminActionState> {
  const session = await requireAdmin();

  const parsed = adminTotpCodeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const admin = await getAdminById(session.id);
  const secret = admin?.totpSecret ? decryptSecret(admin.totpSecret) : null;
  if (!admin || !secret) return { error: "Start the 2FA setup first." };
  if (admin.totpEnabledAt) {
    return { error: "Two-factor authentication is already enabled." };
  }
  if (!verifyTotpCode(secret, parsed.data.code)) {
    return { error: "Invalid code. Try again." };
  }

  await enableAdminTotp(admin.id);
  logger.info("Admin 2FA enabled", { adminId: admin.id });
  await audit({
    action: "admin.totp_enable",
    actor: adminActor(session),
    target: { type: "admin", id: admin.id, label: admin.email },
  });
  return { success: "Two-factor authentication enabled." };
}

/** Disable your own 2FA. Requires the password — a hijacked session can't. */
export async function disableAdminTotp(
  input: DisableAdminTotpInput,
): Promise<AdminActionState> {
  const session = await requireAdmin();

  const parsed = disableAdminTotpSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const admin = await getAdminById(session.id);
  if (!admin) return { error: "Admin account not found" };
  if (!verifyPassword(parsed.data.password, admin.passwordHash)) {
    return { error: "Password is incorrect" };
  }

  await clearAdminTotp(admin.id);
  logger.info("Admin 2FA disabled", { adminId: admin.id });
  await audit({
    action: "admin.totp_disable",
    actor: adminActor(session),
    target: { type: "admin", id: admin.id, label: admin.email },
  });
  return { success: "Two-factor authentication disabled." };
}

/** Lockout recovery: remove another admin's 2FA. */
export async function resetAdminTotp(id: string): Promise<AdminActionState> {
  const current = await requireAdmin();
  if (!can(current, "admins.manage")) return { error: PERMISSION_DENIED };
  if (id === current.id) {
    return { error: "Disable your own 2FA from the account menu" };
  }

  const target = await getAdminById(id);
  if (!target) return { error: "Admin not found" };
  if (!roleCovers(current.role, target.role)) {
    return { error: PERMISSION_DENIED };
  }

  await clearAdminTotp(id);
  logger.info("Admin 2FA reset by another admin", {
    adminId: current.id,
    targetId: id,
  });
  await audit({
    action: "admin.totp_reset",
    actor: adminActor(current),
    target: { type: "admin", id, label: target.email },
  });
  return { success: `Two-factor authentication reset for "${target.email}"` };
}

export async function deleteAdmin(id: string): Promise<AdminActionState> {
  const current = await requireAdmin();

  if (!can(current, "admins.manage")) {
    logger.warn("Admin without admins.manage attempted admin deletion", {
      adminId: current.id,
    });
    return { error: PERMISSION_DENIED };
  }

  if (id === current.id) {
    return { error: "You cannot delete your own account" };
  }

  const target = await getAdminById(id);
  if (!target) return { error: "Admin not found" };
  if (!roleCovers(current.role, target.role)) {
    return { error: PERMISSION_DENIED };
  }

  await deleteAdminById(id);
  logger.info("Admin deleted", { adminId: current.id, deletedId: id });
  await audit({
    action: "admin.delete",
    actor: adminActor(current),
    target: { type: "admin", id, label: target.email },
    metadata: { role: target.role },
  });
  return { success: `Admin "${target.email}" deleted` };
}
