import NextAuth from "next-auth";
import { cache } from "react";

import { authConfig } from "./config";

const {
  auth: uncachedAuth,
  handlers,
  signIn,
  signOut,
  unstable_update: updateSession,
} = NextAuth(authConfig);

// On a server config error (e.g. UntrustedHost) Auth.js resolves to its error body, not null.
const auth = cache(async () => {
  const session = await uncachedAuth();
  return session?.user ? session : null;
});

export { auth, handlers, signIn, signOut, updateSession };
