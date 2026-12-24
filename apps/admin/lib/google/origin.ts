import "server-only";
import { withBase } from "../base-path";
import { env } from "../env";

/**
 * This admin's address as the browser sees it (e.g. https://admin.example.com), for Google's sign-in redirect: AUTH_URL
 * when set, otherwise the request's forwarded host and protocol (behind a proxy or tunnel), otherwise its own URL.
 */
export function publicOrigin(req: Request): string {
  return originFrom(req.headers, new URL(req.url));
}

/** The same from a page's request headers (next/headers). */
export function originFrom(h: Headers, own?: URL): string {
  const fixed = env().AUTH_URL;
  if (fixed) return new URL(fixed).origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim() || own?.protocol.replace(":", "") || "http";
  return host ? `${proto}://${host}` : own?.origin ?? "http://localhost:3001";
}

/** Where Google sends the browser back after the consent page: register exactly this in Google Cloud. */
export const callbackUrl = (origin: string) => `${origin}${withBase("/api/google/callback")}`;

/** An admin page's full address, for redirects from route handlers. */
export const pageUrl = (origin: string, path: string) => `${origin}${withBase(path)}`;

export const STATE_COOKIE = "ga-google-state";
