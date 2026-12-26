import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { noteSyncError, syncFromSchedule } from "@/lib/google/sync";

// The scheduled reviews sync. Something outside the app calls it every few hours (a cron job, Windows Task Scheduler,
// or a hosting provider's scheduler):  POST <admin>/api/google/sync  with  Authorization: Bearer <GOOGLE_SYNC_SECRET>.
// Off until GOOGLE_SYNC_SECRET is set. Not behind the sign-in (middleware.ts lets it through); the secret is the check.
export async function POST(req: Request) {
  const secret = env().GOOGLE_SYNC_SECRET;
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return Response.json({ error: "Not allowed" }, { status: 401 });
  }
  try {
    return Response.json({ ok: true, ...(await syncFromSchedule()) });
  } catch (err) {
    return Response.json({ ok: false, error: await noteSyncError(err) }, { status: 502 });
  }
}
