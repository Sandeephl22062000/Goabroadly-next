import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { SETTING_KEYS } from "@ga/shared/settings";
import { prisma } from "../db";
import type { Tx } from "../actions";

// The admin's link to the business's Google account, stored as one setting (SETTING_KEYS.googleConnection). The site
// never reads it. The refresh token is encrypted (AES-256-GCM, with a key derived from AUTH_SECRET), so a copy of the
// database alone can't be used to reach the Google account.

const connectionSchema = z.object({
  // "v1.<iv>.<tag>.<data>", base64url
  token: z.string(),
  // the Google account that signed in
  email: z.string().nullable(),
  // Business Profile resource names: "accounts/123" and "locations/456", once a location is chosen
  account: z.string().nullable(),
  location: z.string().nullable(),
  locationTitle: z.string().nullable(),
  connectedAt: z.iso.datetime(),
  lastSyncAt: z.iso.datetime().nullable(),
  // the last sync's error, shown on the screen until a sync works again
  lastError: z.string().nullable(),
});
export type GoogleConnection = z.infer<typeof connectionSchema>;

const KEY = SETTING_KEYS.googleConnection;

function key(): Buffer {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be set (at least 32 characters) to store the Google sign-in");
  return createHash("sha256").update(`ga-google-token:${secret}`).digest();
}

export function sealToken(token: string): string {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(token, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}

/** The refresh token, or null when it can't be opened (e.g. AUTH_SECRET changed: connect again). */
export function openToken(sealed: string): string | null {
  try {
    const [v, iv, tag, data] = sealed.split(".");
    if (v !== "v1" || !iv || !tag || !data) return null;
    const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([d.update(Buffer.from(data, "base64url")), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export async function readConnection(db: Pick<Tx, "setting"> = prisma): Promise<GoogleConnection | null> {
  const row = await db.setting.findUnique({ where: { key: KEY }, select: { value: true } });
  const r = connectionSchema.safeParse(row?.value);
  return r.success ? r.data : null;
}

export async function writeConnection(db: Pick<Tx, "setting">, c: GoogleConnection): Promise<void> {
  const value = connectionSchema.parse(c);
  await db.setting.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } });
}

export async function deleteConnection(db: Pick<Tx, "setting">): Promise<void> {
  await db.setting.deleteMany({ where: { key: KEY } });
}

/** What the audit log may show about a connection (never the token). */
export const connectionForAudit = (c: GoogleConnection | null) =>
  c && { email: c.email, account: c.account, location: c.location, locationTitle: c.locationTitle };
