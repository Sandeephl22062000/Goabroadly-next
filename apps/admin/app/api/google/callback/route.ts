import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { withBase } from "@/lib/base-path";
import { prisma } from "@/lib/db";
import { exchangeCode, GoogleError, listAccounts, listLocations } from "@/lib/google/api";
import { connectionForAudit, readConnection, sealToken, writeConnection, type GoogleConnection } from "@/lib/google/connection";
import { callbackUrl, pageUrl, publicOrigin, STATE_COOKIE } from "@/lib/google/origin";
import { currentUser, isSuperAdmin } from "@/lib/session";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Google sends the browser back here after the consent page. The code is traded for a lasting (refresh) token, which is
// stored encrypted. When the account manages exactly one business location, it is chosen right away.
export async function GET(req: Request) {
  const origin = publicOrigin(req), back = (q: string) => Response.redirect(pageUrl(origin, `/google-reviews?${q}`), 303);
  const jar = await cookies(), expected = jar.get(STATE_COOKIE)?.value;
  jar.delete({ name: STATE_COOKIE, path: withBase("/api/google") });

  const user = await currentUser();
  if (!user || user.mustChangePassword || !isSuperAdmin(user)) return back("error=role");
  const q = new URL(req.url).searchParams, state = q.get("state") ?? "", code = q.get("code");
  if (q.get("error")) return back("error=denied");                 // the person pressed Cancel on Google's page
  if (!expected || !same(state, expected) || !code) return back("error=state");

  try {
    const t = await exchangeCode(code, callbackUrl(origin));
    // one account with one location: choose it now (the screen offers a choice otherwise)
    let account: string | null = null, location: string | null = null, locationTitle: string | null = null;
    try {
      const accounts = await listAccounts(t.accessToken);
      if (accounts.length === 1 && accounts[0]) {
        const locs = await listLocations(t.accessToken, accounts[0].name);
        if (locs.length === 1 && locs[0]) { account = accounts[0].name; location = locs[0].name; locationTitle = locs[0].title; }
      }
    } catch { /* not approved yet, or no profile: the screen says so */ }

    const before = await readConnection();
    const conn: GoogleConnection = {
      token: sealToken(t.refreshToken), email: t.email, account, location, locationTitle,
      connectedAt: new Date().toISOString(), lastSyncAt: null, lastError: null,
    };
    await prisma.$transaction(async tx => {
      await writeConnection(tx, conn);
      await tx.auditLog.create({ data: {
        userId: user.id, action: "connect", entityType: "Setting", entityId: "googleConnection",
        summary: `Connected the Google account${t.email ? ` ${t.email}` : ""} for reviews`,
        diff: JSON.parse(JSON.stringify({ before: connectionForAudit(before), after: connectionForAudit(conn) })),
      } });
    });
    return back("connected=1");
  } catch (err) {
    if (!(err instanceof GoogleError)) console.error("[google callback]", err);
    return back("error=exchange");
  }
}
