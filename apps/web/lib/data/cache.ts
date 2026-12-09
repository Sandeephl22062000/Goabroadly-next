import "server-only";
import { unstable_cache } from "next/cache";
import { type CacheTag } from "@ga/shared/constants";

// Every database read of the public site goes through here: cached under the content's tags, refreshed at once when
// the admin calls /api/revalidate for one of them, and at the latest after an hour (a safety net if that call failed).
const SAFETY_NET_SECONDS = 3600;

export function cached<A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string, tags: readonly CacheTag[]): (...args: A) => Promise<R> {
  return unstable_cache(fn, [key], { tags: [...tags], revalidate: SAFETY_NET_SECONDS });
}

/** The public URL of an uploaded image, for Open Graph tags. */
export const uploadUrl = (path: string): string => `/uploads/${path}`;
