import "server-only";
import type { CacheTag } from "@ga/shared/constants";
import { env } from "./env";

/**
 * Tells the public site to refresh the pages that use these tags. Returns false (and logs) if the site couldn't be
 * reached; the change is saved either way and the site picks it up within the hour.
 */
export async function revalidateWeb(tags: readonly CacheTag[]): Promise<boolean> {
  if (tags.length === 0) return true;
  const { WEB_URL, REVALIDATE_SECRET } = env();
  try {
    const res = await fetch(new URL("/api/revalidate", WEB_URL), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-revalidate-secret": REVALIDATE_SECRET },
      body: JSON.stringify({ tags: [...new Set(tags)] }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return true;
  } catch (err) {
    console.error("[revalidate] the public site could not be refreshed:", err instanceof Error ? err.message : err);
    return false;
  }
}
