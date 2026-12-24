import type { NextAuthConfig } from "next-auth";
import type {} from "next-auth/jwt";
import type { Role } from "@ga/db";
import { withBase } from "@/lib/base-path";

// The part of the Auth.js setup that also runs in middleware (no database, no bcrypt here).
// Sessions are JWTs in an httpOnly cookie; lib/session.ts re-checks the user in the database on every request.
export const SESSION_HOURS = 8;

export const authConfig = {
  // the Auth.js routes and pages carry the admin's base path, if it has one (lib/base-path.ts)
  basePath: withBase("/api/auth"),
  pages: { signIn: withBase("/login") },
  session: { strategy: "jwt", maxAge: SESSION_HOURS * 60 * 60 },
  trustHost: true,
  providers: [],
  callbacks: {
    // middleware: every page except the login page needs a signed-in user
    authorized({ auth, request }) {
      const signedIn = !!auth?.user;
      const onLogin = request.nextUrl.pathname === "/login";
      if (onLogin) return signedIn ? Response.redirect(new URL(withBase("/"), request.nextUrl)) : true;
      // API calls get an answer they can read, not a redirect to the login page
      if (!signedIn && request.nextUrl.pathname.startsWith("/api/")) return Response.json({ error: "Not signed in" }, { status: 401 });
      return signedIn;
    },
    jwt({ token, user }) {
      // on sign-in, keep what the session checks need; nothing else goes in the cookie
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.tv = user.tokenVersion;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      if (token.role) session.user.role = token.role;
      if (typeof token.tv === "number") session.user.tv = token.tv;
      return session;
    },
  },
} satisfies NextAuthConfig;

declare module "next-auth" {
  interface User {
    role: Role;
    tokenVersion: number;
  }
  interface Session {
    user: { id: string; name?: string | null; email?: string | null; role: Role; tv: number };
  }
}
declare module "next-auth/jwt" {
  interface JWT {
    role?: Role;
    tv?: number;
  }
}
