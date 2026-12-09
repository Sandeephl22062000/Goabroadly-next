import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { type z } from "zod";
import { Prisma, type Role } from "@ga/db";
import type { CacheTag } from "@ga/shared/constants";
import { prisma } from "./db";
import { env } from "./env";
import { revalidateWeb } from "./revalidate";
import { assertUser, AuthError, type CurrentUser } from "./session";
import type { ActionResult } from "./action-types";

export type { ActionResult };

export type Tx = Prisma.TransactionClient;
export type AuditEntry = { action: string; entityType: string; entityId?: string | null; summary: string; diff?: unknown };
type RunResult<T> = { data: T; audit: AuditEntry | AuditEntry[]; message: string; tags?: readonly CacheTag[] };

/** A value for a Json column: a JSON round trip drops `undefined` fields (optional keys), so the result is plain JSON. */
export const asJson = (v: unknown): Prisma.InputJsonValue => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;

/** A rule broken by the request itself (e.g. "you can't deactivate yourself"); its message is shown as is. */
export class ActionError extends Error {
  constructor(message: string, readonly fieldErrors?: Record<string, string>) {
    super(message);
  }
}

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

async function auditIp(): Promise<string | null> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip");
  return ip ? createHash("sha256").update(`${env().IP_HASH_SALT}:${ip}`).digest("hex").slice(0, 32) : null;
}

/**
 * Runs one change the admin way: checks the session (and role), validates the input with Zod, writes inside a
 * transaction together with its audit-log entry, then asks the public site to refresh the affected pages.
 */
export async function mutate<S extends z.ZodType, T = null>(opts: {
  role?: Role;
  schema: S;
  input: unknown;
  tags: readonly CacheTag[];
  run: (data: z.output<S>, ctx: { tx: Tx; user: CurrentUser }) => Promise<RunResult<T>>;
}, sessionOpts: { allowPasswordChange?: boolean } = {}): Promise<ActionResult<T>> {
  try {
    const user = await assertUser(opts.role, sessionOpts);
    const parsed = opts.schema.safeParse(opts.input);
    if (!parsed.success) return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error) };
    const ip = await auditIp();

    const result = await prisma.$transaction(async tx => {
      const r = await opts.run(parsed.data, { tx, user });
      const entries = Array.isArray(r.audit) ? r.audit : [r.audit];
      await tx.auditLog.createMany({
        data: entries.map(e => ({
          userId: user.id, action: e.action, entityType: e.entityType, entityId: e.entityId ?? null, summary: e.summary.slice(0, 500), ip,
          diff: e.diff === undefined ? undefined : (JSON.parse(JSON.stringify(e.diff)) as Prisma.InputJsonValue),
        })),
      });
      return r;
    });

    const refreshed = await revalidateWeb([...opts.tags, ...(result.tags ?? [])]);
    return {
      ok: true, data: result.data, message: result.message,
      ...(refreshed ? {} : { warning: "Saved, but the public site could not be refreshed right now. It will update within the hour." }),
    };
  } catch (err) {
    return toFailure(err);
  }
}

/** Turns a thrown error into a failure the forms can show. */
export function toFailure(err: unknown): { ok: false; error: string; fieldErrors?: Record<string, string> } {
  if (err instanceof AuthError || err instanceof ActionError) {
    return { ok: false, error: err.message, ...(err instanceof ActionError && err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}) };
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const target = (err.meta?.target as string[] | string | undefined) ?? [];
      const field = (Array.isArray(target) ? target : [target]).find(t => t !== "id") ?? "slug";
      return { ok: false, error: `That ${field} is already used. Please choose another.`, fieldErrors: { [field]: "Already used" } };
    }
    if (err.code === "P2025") return { ok: false, error: "This item no longer exists. It may have been deleted by someone else." };
    if (err.code === "P2003") return { ok: false, error: "This item is still used elsewhere, so it can't be changed this way." };
  }
  console.error("[admin action]", err);
  return { ok: false, error: "Something went wrong. Please try again." };
}
