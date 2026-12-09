"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { useActionRunner } from "@/components/form/use-action-form";
import { deleteInquiry, markOpened, setInquiryStatus } from "../actions";

export function InquiryActions({ id, status, canDelete }: { id: string; status: "NEW" | "READ" | "ARCHIVED"; canDelete: boolean }) {
  const router = useRouter();
  const { pending, run } = useActionRunner();
  const opened = useRef(false);
  // opening a new request marks it read
  useEffect(() => {
    if (status !== "NEW" || opened.current) return;
    opened.current = true;
    void markOpened({ id }).then(r => { if (r.ok) router.refresh(); });
  }, [id, status, router]);
  const set = async (s: "NEW" | "READ" | "ARCHIVED") => { if (await run(() => setInquiryStatus({ ids: [id], status: s }))) router.refresh(); };
  return (
    <>
      <Button variant="outline" size="sm" disabled={pending} onClick={() => set("NEW")}><Mail />Mark unread</Button>
      {status === "ARCHIVED"
        ? <Button variant="outline" size="sm" disabled={pending} onClick={() => set("READ")}><ArchiveRestore />Back to inbox</Button>
        : <Button variant="outline" size="sm" disabled={pending} onClick={() => set("ARCHIVED")}><Archive />Archive</Button>}
      {canDelete && (
        <ConfirmButton title="Delete this request?" description="It is removed for good, for example when someone asks for their data to be deleted. Archive it instead to keep a record."
          onConfirm={async () => { if (await run(() => deleteInquiry({ id }))) router.push("/inbox"); }} />
      )}
    </>
  );
}
