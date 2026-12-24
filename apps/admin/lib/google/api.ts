import "server-only";
import { googleReviewPageSchema } from "@ga/shared/google-reviews";
import { env } from "../env";

// A small client for the parts of Google's APIs the reviews sync uses:
//   sign-in (OAuth 2.0)          accounts.google.com, oauth2.googleapis.com
//   accounts                     mybusinessaccountmanagement.googleapis.com/v1
//   locations (name, links)      mybusinessbusinessinformation.googleapis.com/v1
//   reviews and replies          mybusiness.googleapis.com/v4
// GOOGLE_API_BASE (testing only) sends every call to a stand-in server instead, as <base>/<host>/<path>.

export const GOOGLE_SCOPE = "https://www.googleapis.com/auth/business.manage";

const url = (host: string, path: string) => {
  const base = env().GOOGLE_API_BASE;
  return base ? `${base.replace(/\/$/, "")}/${host}${path}` : `https://${host}${path}`;
};

/** Google refused or failed; `message` is safe to show to an admin. */
export class GoogleError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function client() {
  const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret } = env();
  if (!id || !secret) throw new GoogleError("The Google sign-in isn't set up yet (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).", 0);
  return { id, secret };
}

export const googleConfigured = () => !!(env().GOOGLE_CLIENT_ID && env().GOOGLE_CLIENT_SECRET);

async function readError(res: Response): Promise<GoogleError> {
  let detail = "";
  try {
    const body = (await res.json()) as { error?: { message?: string; status?: string } | string; error_description?: string };
    detail = typeof body.error === "string" ? body.error_description || body.error : body.error?.message || body.error?.status || "";
  } catch { /* not JSON */ }
  const hint =
    res.status === 401 ? "Google no longer accepts this sign-in. Please connect the Google account again." :
    res.status === 403 ? "Google refused: the Business Profile APIs may not be approved or enabled for this project yet, or this account doesn't manage the profile." :
    res.status === 429 ? "Google's limit for API calls was reached. Please try again later." :
    `Google answered ${res.status}.`;
  return new GoogleError(detail ? `${hint} (${detail.slice(0, 200)})` : hint, res.status);
}

async function form(path: string, body: Record<string, string>): Promise<Record<string, unknown>> {
  const res = await fetch(url("oauth2.googleapis.com", path), {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body), cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw await readError(res);
  return (await res.json()) as Record<string, unknown>;
}

// ── sign-in ──

/** Google's consent page. `prompt=consent` makes Google send a refresh token every time. */
export function consentUrl(redirectUri: string, state: string): string {
  const q = new URLSearchParams({
    client_id: client().id, redirect_uri: redirectUri, response_type: "code", scope: `${GOOGLE_SCOPE} openid email`,
    access_type: "offline", prompt: "consent", include_granted_scopes: "true", state,
  });
  return url("accounts.google.com", `/o/oauth2/v2/auth?${q}`);
}

/** Trades the code from the consent page for tokens; the refresh token is what the sync keeps. */
export async function exchangeCode(code: string, redirectUri: string): Promise<{ refreshToken: string; accessToken: string; email: string | null }> {
  const { id, secret } = client();
  const t = await form("/token", { code, client_id: id, client_secret: secret, redirect_uri: redirectUri, grant_type: "authorization_code" });
  if (typeof t.refresh_token !== "string" || typeof t.access_token !== "string") throw new GoogleError("Google didn't send a lasting sign-in. Please try connecting again.", 0);
  return { refreshToken: t.refresh_token, accessToken: t.access_token, email: emailOf(t.id_token) };
}

// the signed-in account's email, from the ID token Google just sent us over TLS (only shown on the screen)
function emailOf(idToken: unknown): string | null {
  if (typeof idToken !== "string") return null;
  try {
    const claims = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8")) as { email?: unknown };
    return typeof claims.email === "string" ? claims.email : null;
  } catch {
    return null;
  }
}

export async function accessToken(refreshToken: string): Promise<string> {
  const { id, secret } = client();
  const t = await form("/token", { refresh_token: refreshToken, client_id: id, client_secret: secret, grant_type: "refresh_token" });
  if (typeof t.access_token !== "string") throw new GoogleError("Google didn't send an access token.", 0);
  return t.access_token;
}

/** Signs this app out of the Google account (best effort: the link is removed here either way). */
export async function revoke(refreshToken: string): Promise<void> {
  try { await form("/revoke", { token: refreshToken }); } catch { /* already revoked or expired */ }
}

// ── Business Profile ──

async function call<T>(token: string, host: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url(host, path), {
    ...init, headers: { Authorization: `Bearer ${token}`, ...(init.body ? { "Content-Type": "application/json" } : {}) }, cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw await readError(res);
  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}

export type GoogleAccount = { name: string; accountName: string };
export type GoogleLocation = { name: string; title: string; mapsUri: string | null; newReviewUri: string | null };

export async function listAccounts(token: string): Promise<GoogleAccount[]> {
  const out: GoogleAccount[] = [];
  let page = "";
  for (let i = 0; i < 20; i++) {
    const r = await call<{ accounts?: { name: string; accountName?: string }[]; nextPageToken?: string }>(
      token, "mybusinessaccountmanagement.googleapis.com", `/v1/accounts?pageSize=20${page ? `&pageToken=${encodeURIComponent(page)}` : ""}`);
    for (const a of r.accounts ?? []) out.push({ name: a.name, accountName: a.accountName ?? a.name });
    if (!r.nextPageToken) break;
    page = r.nextPageToken;
  }
  return out;
}

type RawLocation = { name: string; title?: string; metadata?: { mapsUri?: string; newReviewUri?: string } };
const toLocation = (l: RawLocation): GoogleLocation => ({ name: l.name, title: l.title ?? l.name, mapsUri: l.metadata?.mapsUri ?? null, newReviewUri: l.metadata?.newReviewUri ?? null });

export async function listLocations(token: string, account: string): Promise<GoogleLocation[]> {
  const out: GoogleLocation[] = [];
  let page = "";
  for (let i = 0; i < 20; i++) {
    const r = await call<{ locations?: RawLocation[]; nextPageToken?: string }>(token, "mybusinessbusinessinformation.googleapis.com",
      `/v1/${account}/locations?readMask=name,title,metadata&pageSize=100${page ? `&pageToken=${encodeURIComponent(page)}` : ""}`);
    out.push(...(r.locations ?? []).map(toLocation));
    if (!r.nextPageToken) break;
    page = r.nextPageToken;
  }
  return out;
}

export async function getLocation(token: string, location: string): Promise<GoogleLocation> {
  return toLocation(await call<RawLocation>(token, "mybusinessbusinessinformation.googleapis.com", `/v1/${location}?readMask=name,title,metadata`));
}

/** Every review of the location (50 a page, newest first), with Google's overall rating and count. */
export async function listAllReviews(token: string, account: string, location: string) {
  const reviews: unknown[] = [];
  let averageRating = 0, totalReviewCount = 0, page = "";
  for (let i = 0; i < 200; i++) {                       // up to 10,000 reviews
    const raw = await call<unknown>(token, "mybusiness.googleapis.com",
      `/v4/${account}/${location}/reviews?pageSize=50&orderBy=updateTime%20desc${page ? `&pageToken=${encodeURIComponent(page)}` : ""}`);
    const r = googleReviewPageSchema.parse(raw);
    reviews.push(...r.reviews);
    if (i === 0) { averageRating = r.averageRating ?? 0; totalReviewCount = r.totalReviewCount ?? 0; }
    if (!r.nextPageToken) return { reviews, averageRating, totalReviewCount };
    page = r.nextPageToken;
  }
  throw new GoogleError("This profile has more reviews than the sync reads at once.", 0);
}

export async function putReply(token: string, account: string, location: string, reviewId: string, comment: string): Promise<void> {
  await call(token, "mybusiness.googleapis.com", `/v4/${account}/${location}/reviews/${encodeURIComponent(reviewId)}/reply`, { method: "PUT", body: JSON.stringify({ comment }) });
}

export async function deleteReply(token: string, account: string, location: string, reviewId: string): Promise<void> {
  await call(token, "mybusiness.googleapis.com", `/v4/${account}/${location}/reviews/${encodeURIComponent(reviewId)}/reply`, { method: "DELETE" });
}
