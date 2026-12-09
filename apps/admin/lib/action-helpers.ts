// Small pure helpers for server actions (no server-only imports, so they can be unit tested on their own).
import type { z } from "zod";
import type { Prisma } from "@ga/db";

/** A value for a Json column: a JSON round trip drops `undefined` fields (optional keys), so the result is plain JSON. */
export const asJson = (v: unknown): Prisma.InputJsonValue => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;

/** Zod issues as { "field.path": "message" } (the first message per field). */
export function fieldErrorsOf(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = i.path.map(String).join(".") || "_form";
    out[k] ??= i.message;
  }
  return out;
}

/** The keys whose values changed between two versions of a row, as { key: [before, after] }. */
export function diffOf(before: Record<string, unknown> | null, after: Record<string, unknown> | null): Record<string, [unknown, unknown]> {
  const out: Record<string, [unknown, unknown]> = {};
  const skip = new Set(["updatedAt", "createdAt", "passwordHash"]);
  for (const k of new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])) {
    if (skip.has(k)) continue;
    const a = before?.[k], b = after?.[k];
    if (JSON.stringify(a) !== JSON.stringify(b)) out[k] = [a ?? null, b ?? null];
  }
  return out;
}
