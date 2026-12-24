import "server-only";
import { CACHE_TAGS } from "@ga/shared/constants";
import { toReviewRow, type ReviewRow, type ReviewSummary } from "@ga/shared/google-reviews";
import { SETTING_KEYS } from "@ga/shared/settings";
import { prisma } from "../db";
import type { AuditEntry, Tx } from "../actions";
import { revalidateWeb } from "../revalidate";
import { accessToken, getLocation, GoogleError, listAllReviews } from "./api";
import { openToken, readConnection, writeConnection, type GoogleConnection } from "./connection";

// The reviews sync, in two steps so no database transaction waits on Google:
//   fetchReviews()  reads every review of the chosen location from Google (and its overall rating and links);
//   applyReviews()  writes them inside the caller's transaction: adds new ones, updates edited ones, removes those
//                   deleted on Google (keeping our `hidden` flag), and stores the profile summary the site shows.
// "Sync now" runs applyReviews() through mutate() (the signed-in user is audited); the scheduled sync
// (app/api/google/sync) runs syncFromSchedule(), audited as the system.

export type Fetched = { rows: ReviewRow[]; summary: ReviewSummary; skipped: number };
export type SyncCounts = { added: number; updated: number; removed: number; total: number; skipped: number };

/** The saved connection and a fresh access token for it. */
export async function connected(): Promise<{ conn: GoogleConnection; token: string }> {
  const conn = await readConnection();
  if (!conn) throw new GoogleError("No Google account is connected.", 0);
  const refresh = openToken(conn.token);
  if (!refresh) throw new GoogleError("The saved Google sign-in can't be read any more (the admin's AUTH_SECRET changed?). Please connect again.", 0);
  return { conn, token: await accessToken(refresh) };
}

/** The same, once a business location has been chosen. */
export async function signedIn(): Promise<{ conn: GoogleConnection & { account: string; location: string }; token: string }> {
  const { conn, token } = await connected();
  if (!conn.account || !conn.location) throw new GoogleError("Choose the business location to read reviews from first.", 0);
  return { conn: { ...conn, account: conn.account, location: conn.location }, token };
}

export async function fetchReviews(): Promise<Fetched> {
  const { conn, token } = await signedIn();
  const [list, loc] = await Promise.all([listAllReviews(token, conn.account, conn.location), getLocation(token, conn.location)]);
  const rows: ReviewRow[] = [];
  for (const raw of list.reviews) { const row = toReviewRow(raw); if (row) rows.push(row); }
  return {
    rows, skipped: list.reviews.length - rows.length,
    summary: {
      averageRating: Math.min(5, Math.max(0, list.averageRating)), totalReviewCount: Math.max(list.totalReviewCount, rows.length),
      profileUrl: loc.mapsUri, writeReviewUrl: loc.newReviewUri, title: loc.title, syncedAt: new Date().toISOString(),
    },
  };
}

export async function applyReviews(tx: Tx, f: Fetched): Promise<{ counts: SyncCounts; audit: AuditEntry }> {
  const existing = new Set((await tx.googleReview.findMany({ select: { googleId: true } })).map(r => r.googleId));
  const now = new Date();
  for (const row of f.rows) {
    await tx.googleReview.upsert({ where: { googleId: row.googleId }, create: { ...row, syncedAt: now }, update: { ...row, syncedAt: now } });
  }
  const seen = f.rows.map(r => r.googleId);
  const removed = (await tx.googleReview.deleteMany({ where: { googleId: { notIn: seen } } })).count;
  await tx.setting.upsert({ where: { key: SETTING_KEYS.googleReviews }, create: { key: SETTING_KEYS.googleReviews, value: f.summary }, update: { value: f.summary } });
  const conn = await readConnection(tx);
  if (conn) await writeConnection(tx, { ...conn, lastSyncAt: f.summary.syncedAt, lastError: null });
  const added = seen.filter(id => !existing.has(id)).length;
  const counts = { added, updated: seen.length - added, removed, total: seen.length, skipped: f.skipped };
  return {
    counts,
    audit: { action: "sync", entityType: "GoogleReview", summary: `Synced Google reviews: ${added} new, ${removed} removed, ${seen.length} in all`, diff: counts },
  };
}

/** Keeps a failed sync's reason on the connection, for the screen. */
export async function noteSyncError(err: unknown): Promise<string> {
  const message = err instanceof GoogleError ? err.message : "The sync failed unexpectedly. Please try again.";
  if (!(err instanceof GoogleError)) console.error("[google sync]", err);
  try {
    const conn = await readConnection();
    if (conn) await writeConnection(prisma, { ...conn, lastError: message });
  } catch { /* the message is still returned */ }
  return message;
}

/** The scheduled sync: no user, so it's audited as the system. */
export async function syncFromSchedule(): Promise<SyncCounts> {
  const fetched = await fetchReviews();
  const counts = await prisma.$transaction(async tx => {
    const { counts, audit } = await applyReviews(tx, fetched);
    await tx.auditLog.create({ data: { userId: null, action: audit.action, entityType: audit.entityType, summary: `${audit.summary} (scheduled)`, diff: counts } });
    return counts;
  }, { timeout: 60_000 });
  await revalidateWeb([CACHE_TAGS.reviews]);
  return counts;
}
