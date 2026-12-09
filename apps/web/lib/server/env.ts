import "server-only";
import { z } from "zod";

// Server settings for the web app, read once and checked. Optional ones may be left out of .env.local.
const schema = z.object({
  SITE_URL: z.url().default("https://www.goabroadly.in"),
  REVALIDATE_SECRET: z.string().min(32, "REVALIDATE_SECRET must be at least 32 characters").optional(),
  IP_HASH_SALT: z.string().min(16, "IP_HASH_SALT must be at least 16 characters").default("goabroadly-dev-salt-change-me"),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  NOTIFY_EMAIL_TO: z.string().optional(),
});

export type ServerEnv = z.infer<typeof schema>;
let cached: ServerEnv | undefined;
export function env(): ServerEnv {
  // empty values in .env files count as "not set"
  cached ??= schema.parse(Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== "")));
  return cached;
}
