import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { type DefaultSession, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Discord from "next-auth/providers/discord";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";

import { ROUTES, USER_SESSION_MAX_AGE } from "@/constants";
import { anonymousActor, audit, userActor } from "@/server/audit";
import { db } from "@/server/db";
import { notify } from "@/server/notifications";
import { getMediaUrl } from "@/server/storage";
import {
  accounts,
  sessions,
  users,
  verificationTokens,
} from "@/server/db/schema";
import { getUserByEmail } from "@/services/user";
import {
  createUserSession,
  deleteUserSession,
  getValidUserSession,
} from "@/services/user-session";
import { credentialsSchema } from "@/validations/auth";
import { isOAuthProviderEnabled } from "./oauth";
import { fakePasswordCheck, verifyPassword } from "./password";

/**
 * Module augmentation for `next-auth` types. Allows us to add custom properties to the `session`
 * object and keep type safety.
 *
 * @see https://next-auth.js.org/getting-started/typescript#module-augmentation
 */
declare module "next-auth" {
  interface Session extends DefaultSession {
    /** Server-side session token (`sessions` row) backing this JWT. */
    sessionId?: string;
    user: {
      id: string;
      /** Admin id when this session was minted by admin impersonation. */
      impersonatedBy?: string;
      // ...other properties
      // role: UserRole;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    impersonatedBy?: string;
    /** Points at a `sessions` row — the row is the source of truth. */
    sid?: string;
    /** Unix seconds of the last successful row check (trust-window anchor). */
    sidCheckedAt?: number;
  }
}

/**
 * How long (seconds) the signed JWT is trusted between `sessions`-row checks.
 * Auth0/Clerk-style trade: ~99% fewer auth DB reads, revocation lag capped at
 * this window. Sensitive actions re-fetch the user in the action itself.
 */
const SESSION_CHECK_WINDOW = 60 * 5;

/**
 * Options for NextAuth.js used to configure adapters, providers, callbacks, etc.
 *
 * @see https://next-auth.js.org/configuration/options
 */
export const authConfig = {
  providers: [
    Credentials({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (raw) => {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await getUserByEmail(email);
        if (!user?.passwordHash) {
          // Equalize timing with the real-verify path (no email enumeration).
          fakePasswordCheck(password);
          await audit({
            action: "user.login_failed",
            actor: anonymousActor(email),
            target: user
              ? { type: "user", id: user.id, label: user.email }
              : undefined,
            metadata: { reason: user ? "no_password" : "unknown_email" },
          });
          return null;
        }
        if (!verifyPassword(password, user.passwordHash)) {
          await audit({
            action: "user.login_failed",
            actor: anonymousActor(email),
            target: { type: "user", id: user.id, label: user.email },
            metadata: { reason: "bad_password" },
          });
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
    /**
     * OAuth providers are registered only when their env vars are set (see
     * `oauth.ts`) — the sign-in buttons follow the same list, so an unset
     * provider simply doesn't exist. Credentials come from the AUTH_<P>_ID /
     * AUTH_<P>_SECRET env vars NextAuth v5 reads by default. Add a provider =
     * add it to `oauth.ts` + this trio.
     */
    ...(isOAuthProviderEnabled("google") ? [Google] : []),
    ...(isOAuthProviderEnabled("github") ? [GitHub] : []),
    ...(isOAuthProviderEnabled("discord") ? [Discord] : []),
  ],
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  // The Credentials provider requires JWT-based sessions. The JWT is only a
  // signed pointer though — a `sessions` row backs it (see the jwt callback).
  session: { strategy: "jwt", maxAge: USER_SESSION_MAX_AGE },
  pages: {
    signIn: ROUTES.signIn,
  },
  events: {
    // Covers credentials and OAuth alike; impersonation mints its cookie directly and never lands here.
    signIn: async ({ user, account }) => {
      if (!user.id) return;
      await audit({
        action: "user.login",
        actor: userActor({ id: user.id, email: user.email }),
        metadata: { method: account?.provider ?? "credentials" },
      });
    },
    // Fires only when the adapter creates a user, i.e. a first OAuth sign-in.
    createUser: async ({ user }) => {
      if (!user.id) return;
      await audit({
        action: "user.signup",
        actor: userActor({ id: user.id, email: user.email }),
        metadata: { method: "oauth" },
      });
      await notify(user.id, "account.welcome");
    },
    // Delete the DB row, not just the cookie — a copied token dies too.
    signOut: async (message) => {
      if (!("token" in message) || !message.token) return;
      const { sid, sub, email, impersonatedBy } = message.token;
      if (sid) await deleteUserSession(sid);
      if (sub && !impersonatedBy) {
        await audit({
          action: "user.logout",
          actor: userActor({ id: sub, email }),
        });
      }
    },
  },
  callbacks: {
    // At sign-in: persist the user id and create the backing `sessions` row
    // the JWT points at (`sid`). `name`/`email` are populated by NextAuth's
    // defaults. On `update()` (e.g. after a profile edit) refresh the mutable
    // fields so the cookie — and anything reading `auth()` like the header —
    // reflects the new value without re-login. Every other invocation
    // validates the row: missing/expired row (or soft-deleted user) returns
    // `null` (= session invalid) — that's what makes password change/reset
    // and "sign out other devices" actually revoke otherwise unrevokable JWTs.
    jwt: async ({ token, user, trigger, session }) => {
      const now = Math.floor(Date.now() / 1000);
      if (user) {
        if (!user.id) return null;
        token.sub = user.id;
        token.sid = await createUserSession(user.id);
        token.sidCheckedAt = now;
        return token;
      }
      if (trigger === "update" && session && typeof session === "object") {
        const next = session as { user?: { name?: unknown } };
        if (typeof next.user?.name === "string") token.name = next.user.name;
      }
      if (!token.sub || !token.sid) return null;
      // Inside the trust window the signature alone is proof — zero DB.
      // (RSC requests can't persist the re-armed claim; worst case they
      // re-check until a route handler/action request writes the cookie.)
      if ((token.sidCheckedAt ?? 0) + SESSION_CHECK_WINDOW > now) return token;
      const valid = await getValidUserSession(token.sid);
      if (valid?.userId !== token.sub) return null;
      // The row check already joined the user — refresh the mutable claims,
      // so name/avatar edits reach the cookie within the trust window.
      token.name = valid.name;
      token.picture = valid.image;
      token.sidCheckedAt = now;
      return token;
    },
    // Expose the user id (and the impersonation marker, when present) on the
    // session for the client/server.
    session: ({ session, token }) => {
      if (token.sub) session.user.id = token.sub;
      // Token may carry a storage key (credentials/impersonation sign-in) —
      // the client always gets a full URL. Absolute (OAuth) URLs pass through.
      session.user.image = getMediaUrl(session.user.image);
      if (token.sid) session.sessionId = token.sid;
      if (token.impersonatedBy) {
        session.user.impersonatedBy = token.impersonatedBy;
        // Surface the real token expiry (30 min) instead of the default
        // session maxAge, so the overlay countdown is truthful.
        if (token.exp) {
          session.expires = new Date(
            token.exp * 1000,
          ).toISOString() as typeof session.expires;
        }
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
