import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { type DefaultSession, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { ROUTES } from "@/constants";
import { db } from "@/server/db";
import {
  accounts,
  sessions,
  users,
  verificationTokens,
} from "@/server/db/schema";
import { getUserByEmail } from "@/services/user";
import { credentialsSchema } from "@/validations/auth";
import { fakePasswordCheck, verifyPassword } from "./password";

/**
 * Module augmentation for `next-auth` types. Allows us to add custom properties to the `session`
 * object and keep type safety.
 *
 * @see https://next-auth.js.org/getting-started/typescript#module-augmentation
 */
declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      /** Admin id when this session was minted by admin impersonation. */
      impersonatedBy?: string;
      // ...other properties
      // role: UserRole;
    } & DefaultSession["user"];
  }

  // interface User {
  //   // ...other properties
  //   // role: UserRole;
  // }
}

declare module "next-auth/jwt" {
  interface JWT {
    impersonatedBy?: string;
  }
}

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
          return null;
        }
        if (!verifyPassword(password, user.passwordHash)) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
    /**
     * ...add more providers here (e.g. Discord, GitHub). OAuth providers will
     * use the Drizzle adapter below to persist accounts.
     *
     * @see https://next-auth.js.org/providers/github
     */
  ],
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  // The Credentials provider requires JWT-based sessions.
  session: { strategy: "jwt" },
  pages: {
    signIn: ROUTES.signIn,
  },
  callbacks: {
    // Persist the user id on the token at sign-in (jwt strategy). `name`/`email`
    // are populated by NextAuth's defaults. On `update()` (e.g. after a profile
    // edit) refresh the mutable fields so the cookie — and anything reading
    // `auth()` like the header — reflects the new value without re-login.
    jwt: ({ token, user, trigger, session }) => {
      if (user) token.sub = user.id;
      if (trigger === "update" && session && typeof session === "object") {
        const next = session as { user?: { name?: unknown } };
        if (typeof next.user?.name === "string") token.name = next.user.name;
      }
      return token;
    },
    // Expose the user id (and the impersonation marker, when present) on the
    // session for the client/server.
    session: ({ session, token }) => {
      if (token.sub) session.user.id = token.sub;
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
