import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { withBase } from "@/lib/base-path";
import { consentUrl, googleConfigured } from "@/lib/google/api";
import { callbackUrl, pageUrl, publicOrigin, STATE_COOKIE } from "@/lib/google/origin";
import { currentUser, isSuperAdmin } from "@/lib/session";

// "Connect Google account": sends a super admin to Google's consent page, with a one-time state (kept in a short-lived
// cookie) that the callback checks, so only a sign-in started here can be completed.
export async function GET(req: Request) {
  const origin = publicOrigin(req);
  const user = await currentUser();
  if (!user || user.mustChangePassword || !isSuperAdmin(user)) return Response.redirect(pageUrl(origin, "/google-reviews?error=role"), 303);
  if (!googleConfigured()) return Response.redirect(pageUrl(origin, "/google-reviews?error=setup"), 303);
  const state = randomBytes(24).toString("base64url");
  (await cookies()).set(STATE_COOKIE, state, {
    httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), path: withBase("/api/google"), maxAge: 600,
  });
  return Response.redirect(consentUrl(callbackUrl(origin), state), 303);
}
