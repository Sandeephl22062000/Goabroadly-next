import "server-only";
import { NextResponse } from "next/server";
import { type z } from "zod";
import { rateLimit } from "@ga/db/rate-limit";
import { HONEYPOT_FIELD } from "@ga/shared/constants";
import { firstIssue } from "@ga/shared/forms";
import { clientIp, hashIp, isSameOrigin, readJson } from "./request";

// Each visitor (by hashed IP) may send 5 requests per 10 minutes, across both forms.
const LIMIT = 5, WINDOW_MS = 10 * 60_000;

export type FormError = { error: string; fieldErrors?: Record<string, string> };

/**
 * The steps every public form post goes through: same-origin check, JSON body, validation, honeypot, rate limit.
 * Calls `save` with the checked data; answers the way the home page's booking form expects ({ error } on failure).
 */
export async function handleFormPost<S extends z.ZodType>(
  req: Request,
  schema: S,
  save: (data: z.output<S>, ipHash: string) => Promise<void>,
): Promise<NextResponse> {
  if (!isSameOrigin(req)) return NextResponse.json<FormError>({ error: "This form can only be sent from our website." }, { status: 403 });
  const body = await readJson(req);
  if (!body || typeof body !== "object") return NextResponse.json<FormError>({ error: "Please check the form and try again." }, { status: 400 });

  // a filled-in hidden field means a bot: say thanks and keep nothing
  const trap = (body as Record<string, unknown>)[HONEYPOT_FIELD];
  if (typeof trap === "string" && trap.trim() !== "") return NextResponse.json({ ok: true }, { status: 201 });

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) {
      const k = String(i.path[0] ?? "");
      if (k && !fieldErrors[k]) fieldErrors[k] = i.message;
    }
    return NextResponse.json<FormError>({ error: firstIssue(parsed.error), fieldErrors }, { status: 422 });
  }

  const ipHash = hashIp(clientIp(req.headers));
  const limit = await rateLimit(`form:${ipHash}`, LIMIT, WINDOW_MS);
  if (!limit.ok) {
    return NextResponse.json<FormError>(
      { error: "Too many requests from your connection. Please try again in a few minutes, or call us." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  try {
    await save(parsed.data, ipHash);
  } catch (err) {
    console.error("[forms] could not save a request:", err);
    return NextResponse.json<FormError>({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
