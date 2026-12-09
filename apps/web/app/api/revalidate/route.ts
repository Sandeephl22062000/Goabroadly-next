import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isCacheTag } from "@ga/shared/constants";
import { env } from "@/lib/server/env";
import { readJson } from "@/lib/server/request";

// The admin panel calls this after every change: { tags: ["services", ...] } with the shared secret in the
// x-revalidate-secret header. The pages that use those tags are rebuilt on their next visit.
const body = z.object({ tags: z.array(z.string().refine(isCacheTag, "Unknown cache tag")).min(1).max(10) });

function secretMatches(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const secret = env().REVALIDATE_SECRET;
  if (!secret) return NextResponse.json({ error: "Revalidation is not set up (REVALIDATE_SECRET)" }, { status: 503 });
  if (!secretMatches(req.headers.get("x-revalidate-secret"), secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = body.safeParse(await readJson(req, 2048));
  if (!parsed.success) return NextResponse.json({ error: "Expected { tags: string[] } with known tags" }, { status: 400 });
  const tags = [...new Set(parsed.data.tags)];
  for (const t of tags) revalidateTag(t);
  return NextResponse.json({ revalidated: tags, at: new Date().toISOString() });
}
