// What every server action answers (safe to import from client components). The forms show `message` (or `error`)
// as a toast and put `fieldErrors` under the fields; `warning` says the change was saved but the public site could
// not be refreshed right away.
export type ActionResult<T = null> =
  | { ok: true; data: T; message: string; warning?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
