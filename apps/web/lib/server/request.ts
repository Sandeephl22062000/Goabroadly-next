import "server-only";
import { createHash } from "node:crypto";
import { env } from "./env";

/** The visitor's IP as the proxy in front of the app reports it (falls back to "unknown" in local development). */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

/** IPs are only stored and compared as a salted hash. */
export const hashIp = (ip: string): string => createHash("sha256").update(`${env().IP_HASH_SALT}:${ip}`).digest("hex").slice(0, 32);

/**
 * True when a browser POST comes from this site. Browsers always send Origin on cross-site POSTs, so a request
 * carrying another site's Origin is refused (blocks other sites posting into our forms with a visitor's browser).
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Reads a JSON body of at most `maxBytes`; null if it is missing, too big or not JSON. */
export async function readJson(req: Request, maxBytes = 16_384): Promise<unknown> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/** The site page a form was sent from, from the Referer (the home page is shown in a frame at /landing.html). */
export function sourcePage(req: Request, fallback: string): string {
  try {
    const ref = req.headers.get("referer");
    if (!ref) return fallback;
    const p = new URL(ref).pathname;
    return p === "/landing.html" ? "/" : p.slice(0, 200);
  } catch {
    return fallback;
  }
}
