"use client";
import { useRouter } from "next/navigation";
import { Switch } from "@/components/ui/switch";
import { useActionRunner } from "@/components/form/use-action-form";
import type { ActionResult } from "@/lib/action-types";

type Status = "DRAFT" | "PUBLISHED";

/** Publish / unpublish straight from a list. */
export function StatusToggle({ id, status, name, action }: { id: string; status: Status; name: string; action: (input: { id: string; status: Status }) => Promise<ActionResult> }) {
  const router = useRouter();
  const { pending, run } = useActionRunner();
  const on = status === "PUBLISHED";
  return (
    <label className="inline-flex items-center gap-2 text-xs">
      <Switch checked={on} disabled={pending} aria-label={`${on ? "Unpublish" : "Publish"} ${name}`}
        onCheckedChange={async v => { if (await run(() => action({ id, status: v ? "PUBLISHED" : "DRAFT" }))) router.refresh(); }} />
      <span className={on ? "text-ok font-medium" : "text-muted-foreground"}>{on ? "Published" : "Draft"}</span>
    </label>
  );
}
