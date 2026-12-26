import type { Metadata } from "next";
import { headers } from "next/headers";
import { CheckCircle2, CircleAlert, ExternalLink, Link2 } from "lucide-react";
import { formatRating, readReviewSummary } from "@ga/shared/google-reviews";
import { SETTING_KEYS } from "@ga/shared/settings";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { withBase } from "@/lib/base-path";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { googleConfigured, GoogleError, listAccounts, listLocations } from "@/lib/google/api";
import { readConnection } from "@/lib/google/connection";
import { callbackUrl, originFrom } from "@/lib/google/origin";
import { connected } from "@/lib/google/sync";
import { isSuperAdmin, requireUser } from "@/lib/session";
import { ConnectionActions, LocationPicker, ReviewList, SyncButton, type LocationChoice } from "./google-reviews-client";

export const metadata: Metadata = { title: "Google reviews" };

const NOTICES: Record<string, { ok: boolean; text: string }> = {
  connected: { ok: true, text: "Google account connected." },
  role: { ok: false, text: "Only a super admin can connect the Google account." },
  setup: { ok: false, text: "The Google sign-in isn't set up yet: see the steps below." },
  denied: { ok: false, text: "The Google sign-in was cancelled, so nothing was connected." },
  state: { ok: false, text: "That Google sign-in had expired or didn't start here. Please press Connect again." },
  exchange: { ok: false, text: "Google didn't complete the sign-in. Check the client ID, secret and redirect address below, then try again." },
};

const when = (iso: string | Date) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export default async function GoogleReviewsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams, superAdmin = isSuperAdmin(user);
  const notice = NOTICES[sp.error ?? (sp.connected ? "connected" : "")];
  const origin = originFrom(await headers());
  const [conn, summaryRow, reviews] = await Promise.all([
    readConnection(),
    prisma.setting.findUnique({ where: { key: SETTING_KEYS.googleReviews }, select: { value: true } }),
    prisma.googleReview.findMany({ orderBy: { postedAt: "desc" } }),
  ]);
  const summary = readReviewSummary(summaryRow?.value);
  const configured = googleConfigured();
  const shown = reviews.filter(r => !r.hidden).length;

  // connected, but no location chosen yet: offer the ones this Google account manages
  let choices: LocationChoice[] | null = null, choiceError: string | null = null;
  if (conn && !conn.location && superAdmin) {
    try {
      const { token } = await connected();
      choices = [];
      for (const a of await listAccounts(token)) {
        for (const l of await listLocations(token, a.name)) choices.push({ account: a.name, accountName: a.accountName, location: l.name, title: l.title });
      }
    } catch (err) {
      choiceError = err instanceof GoogleError ? err.message : "Google couldn't be reached. Please reload the page.";
    }
  }

  return (
    <>
      <PageHeader title="Google reviews" description="Reviews from the GoAbroadly Google profile, copied here by a sync and shown on the website's Student reviews page. Hide any you don't want shown; replies are posted on Google." />

      {notice && (
        <p role="status" className={`mb-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${notice.ok ? "border-ok/40 bg-ok-bg text-ok" : "border-warn/40 bg-warn-bg text-warn"}`}>
          {notice.ok ? <CheckCircle2 className="size-4" /> : <CircleAlert className="size-4" />}{notice.text}
        </p>
      )}

      <div className="grid gap-6">
        {!configured && <SetupSteps redirect={callbackUrl(origin)} />}

        <Card>
          <CardHeader>
            <CardTitle>Google account</CardTitle>
            <CardDescription>
              {conn ? <>Connected{conn.email ? <> as <b className="text-foreground">{conn.email}</b></> : null} on {when(conn.connectedAt)}.</> : "Not connected. Sign in with the Google account that manages the GoAbroadly Business Profile."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {!conn && (superAdmin
              ? <div><Button asChild variant="brand" className={configured ? undefined : "pointer-events-none opacity-50"}><a href={configured ? withBase("/api/google/connect") : undefined} aria-disabled={!configured}><Link2 />Connect Google account</a></Button></div>
              : <p className="text-sm text-muted-foreground">Ask a super admin to connect the Google account.</p>)}

            {conn && !conn.location && (superAdmin
              ? choiceError
                ? <p className="rounded-xl border border-warn/40 bg-warn-bg px-4 py-3 text-sm text-warn">{choiceError}</p>
                : choices && choices.length === 0
                  ? <p className="text-sm text-muted-foreground">This Google account doesn&apos;t manage any business location. Connect the account that owns the GoAbroadly profile.</p>
                  : choices && <LocationPicker choices={choices} />
              : <p className="text-sm text-muted-foreground">A super admin needs to choose the business location.</p>)}

            {conn?.location && (
              <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-3">
                <div><dt className="text-xs text-muted-foreground">Location</dt><dd className="font-medium">{conn.locationTitle ?? conn.location}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Last sync</dt><dd className="font-medium">{conn.lastSyncAt ? when(conn.lastSyncAt) : "Not yet"}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Scheduled sync</dt><dd className="font-medium">{env().GOOGLE_SYNC_SECRET ? "Set up (needs a scheduler to call it)" : "Off (GOOGLE_SYNC_SECRET not set)"}</dd></div>
              </dl>
            )}
            {conn?.lastError && <p className="flex items-start gap-2 rounded-xl border border-warn/40 bg-warn-bg px-4 py-3 text-sm text-warn"><CircleAlert className="mt-0.5 size-4 shrink-0" />Last sync failed: {conn.lastError}</p>}
            <div className="flex flex-wrap gap-2">
              {conn?.location && <SyncButton />}
              {superAdmin && (conn || reviews.length > 0) && <ConnectionActions connected={!!conn} copied={reviews.length} />}
            </div>
          </CardContent>
        </Card>

        {summary && (
          <Card>
            <CardHeader>
              <CardTitle>On Google</CardTitle>
              <CardDescription>As Google reports it for the whole profile, at the last sync. The website shows these figures.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-x-10 gap-y-4">
              <p><span className="text-3xl font-semibold">{formatRating(summary.averageRating)}</span><span className="ml-1 text-sm text-muted-foreground">out of 5</span></p>
              <p><span className="text-3xl font-semibold">{summary.totalReviewCount.toLocaleString("en-IN")}</span><span className="ml-1 text-sm text-muted-foreground">reviews</span></p>
              <p className="text-sm text-muted-foreground">{shown} shown on the website, {reviews.length - shown} hidden</p>
              {summary.profileUrl && <Button asChild variant="outline" size="sm"><a href={summary.profileUrl} target="_blank" rel="noopener noreferrer"><ExternalLink />Open on Google</a></Button>}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">Reviews <Badge variant="secondary">{reviews.length}</Badge></CardTitle>
            <CardDescription>Newest first. Reviews with no written comment are kept for the rating but not shown on the website.</CardDescription>
          </CardHeader>
          <CardContent>
            {reviews.length === 0
              ? <p className="text-sm text-muted-foreground">No reviews copied yet{conn?.location ? ": press Sync now." : "."}</p>
              : <ReviewList canReply={!!conn?.location} reviews={reviews.map(r => ({
                  id: r.id, authorName: r.authorName, authorPhoto: r.authorPhoto, rating: r.rating, comment: r.comment, reply: r.reply, hidden: r.hidden,
                  posted: when(r.postedAt), edited: r.editedAt.getTime() - r.postedAt.getTime() > 60_000 ? when(r.editedAt) : null,
                }))} />}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function SetupSteps({ redirect }: { redirect: string }) {
  return (
    <Card className="border-warn/40">
      <CardHeader>
        <CardTitle>Set up the Google sign-in</CardTitle>
        <CardDescription>Done once, by whoever manages the GoAbroadly Business Profile and the server.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="grid list-decimal gap-2 pl-5 text-sm">
          <li>In Google Cloud Console, create a project and send Google the <b>Business Profile API access request</b> (approval can take a few days to weeks).</li>
          <li>Once approved, enable <b>My Business Account Management API</b>, <b>My Business Business Information API</b> and <b>Google My Business API</b>.</li>
          <li>Under APIs &amp; Services → Credentials, create an <b>OAuth client ID</b> of type <b>Web application</b>, with this authorised redirect URI:
            <code className="mt-1 block w-fit rounded-lg bg-secondary px-2 py-1 text-xs">{redirect}</code></li>
          <li>Put its client ID and secret in the admin&apos;s environment as <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code>, then restart the admin.</li>
          <li>Optional, for a sync every few hours: set <code>GOOGLE_SYNC_SECRET</code> (32+ random characters) and have a scheduler POST to <code>{redirect.replace(/callback$/, "sync")}</code> with the header <code>Authorization: Bearer &lt;secret&gt;</code>.</li>
        </ol>
      </CardContent>
    </Card>
  );
}
