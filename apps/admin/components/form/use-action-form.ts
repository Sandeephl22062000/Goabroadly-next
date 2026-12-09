"use client";
import { useTransition } from "react";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/action-types";

/**
 * Calls a server action and reports back: a toast for the outcome, and field errors placed under their fields.
 * Resolves to { data } on success and to undefined on failure (so `if (await run(...))` means "it worked").
 */
export function useActionRunner<F extends FieldValues = FieldValues>(setError?: UseFormSetError<F>) {
  const [pending, start] = useTransition();
  const run = <T,>(action: () => Promise<ActionResult<T>>): Promise<{ data: T } | undefined> =>
    new Promise(resolve => {
      start(async () => {
        try {
          const r = await action();
          if (r.ok) {
            if (r.warning) toast.warning(r.message, { description: r.warning });
            else toast.success(r.message);
            resolve({ data: r.data });
          } else {
            toast.error(r.error);
            if (setError && r.fieldErrors) for (const [k, m] of Object.entries(r.fieldErrors)) setError(k as Path<F>, { type: "server", message: m });
            resolve(undefined);
          }
        } catch {
          toast.error("The server could not be reached. Please try again.");
          resolve(undefined);
        }
      });
    });
  return { pending, run };
}
