import "server-only";
import { z } from "zod";

// Server settings for the admin app, read once and checked.
const schema = z.object({
  // the public site: preview links point here and revalidation calls go to WEB_URL/api/revalidate
  WEB_URL: z.url().default("http://localhost:3000"),
  REVALIDATE_SECRET: z.string().min(32, "REVALIDATE_SECRET must be at least 32 characters (the same value as in apps/web)"),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
  IP_HASH_SALT: z.string().min(16).default("goabroadly-admin-dev-salt"),
  // ── Google reviews (optional: the Google reviews screen explains what is missing) ──
  // the OAuth client from Google Cloud (APIs & Services → Credentials, type "Web application")
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  // the scheduled sync calls POST /api/google/sync with "Authorization: Bearer <this>"; at least 32 characters
  GOOGLE_SYNC_SECRET: z.string().min(32, "GOOGLE_SYNC_SECRET must be at least 32 characters").optional(),
  // testing only: a stand-in for Google's servers (lib/google/api.ts sends every call there); never set in production
  GOOGLE_API_BASE: z.url().optional(),
  // this admin's own public address (e.g. https://admin.example.com); used for Google's sign-in redirect, which
  // otherwise comes from the request's host
  AUTH_URL: z.url().optional(),
});

export type AdminEnv = z.infer<typeof schema>;
let cached: AdminEnv | undefined;
export function env(): AdminEnv {
  cached ??= schema.parse(Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== "")));
  return cached;
}
