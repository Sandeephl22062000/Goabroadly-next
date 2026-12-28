import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

// Every page needs a signed-in user (the `authorized` callback in lib/auth.config.ts); signed-out visitors are sent to
// /login. This is the first gate only: each page and server action checks the user again in the database.
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  // public/brand holds the logos, which the login page shows before anyone has signed in; api/google/sync is the
  // scheduled reviews sync, which checks its own secret (app/api/google/sync/route.ts)
  matcher: ["/((?!api/auth|api/google/sync|_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|brand/).*)"],
};
