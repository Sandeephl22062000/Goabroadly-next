import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Role } from "@ga/db";
import { auth } from "./auth";
import { prisma } from "./db";

export type CurrentUser = { id: string; name: string; email: string; role: Role; mustChangePassword: boolean };

/**
 * The signed-in user, checked against the database on every request: a deactivated account, or a session from
 * before a password reset or role change (tokenVersion), counts as signed out. Null when not signed in.
 */
export const currentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, isActive: true, tokenVersion: true, mustChangePassword: true },
  });
  if (!user || !user.isActive || user.tokenVersion !== session.user.tv) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, mustChangePassword: user.mustChangePassword };
});

export const isSuperAdmin = (u: { role: Role }) => u.role === "SUPER_ADMIN";

// After an admin resets someone's password, that person must choose their own before doing anything else:
// every page and action refuses until then, except the account page (allowPasswordChange).
type Opts = { allowPasswordChange?: boolean };

/** For pages: the signed-in user, or a redirect to the login page (or home, when the role isn't enough). */
export async function requireUser(role?: Role, opts: Opts = {}): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword && !opts.allowPasswordChange) redirect("/account?must=1");
  if (role === "SUPER_ADMIN" && !isSuperAdmin(user)) redirect("/");
  return user;
}

export class AuthError extends Error {}

/** For server actions and route handlers: throws instead of redirecting. */
export async function assertUser(role?: Role, opts: Opts = {}): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) throw new AuthError("Your session has ended. Please sign in again.");
  if (user.mustChangePassword && !opts.allowPasswordChange) throw new AuthError("Please choose a new password first (My account).");
  if (role === "SUPER_ADMIN" && !isSuperAdmin(user)) throw new AuthError("Only a super admin can do this.");
  return user;
}
