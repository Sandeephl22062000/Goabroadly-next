import "server-only";
import { z } from "zod";

// Server settings for the admin app, read once and checked.
const schema = z.object({
  // the public site: preview links point here and revalidation calls go to WEB_URL/api/revalidate
  WEB_URL: z.url().default("http://localhost:3000"),
  REVALIDATE_SECRET: z.string().min(32, "REVALIDATE_SECRET must be at least 32 characters (the same value as in apps/web)"),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
  IP_HASH_SALT: z.string().min(16).default("goabroadly-admin-dev-salt"),
});

export type AdminEnv = z.infer<typeof schema>;
let cached: AdminEnv | undefined;
export function env(): AdminEnv {
  cached ??= schema.parse(Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== "")));
  return cached;
}
