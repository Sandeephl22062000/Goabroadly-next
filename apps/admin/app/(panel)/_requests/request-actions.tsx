"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { useActionRunner } from "@/components/form/use-action-form";
import { REQUEST_KINDS, type RequestKind, type RequestStatus } from "@/lib/request-kinds";
import { deleteInquiry, markOpened, setInquiryStatus } from "./actions";

export function RequestActions({ kind, id, status, canDelete }: { kind: RequestKind; id: string; status: RequestStatus; canDelete: boolean }) {
  const k = REQUEST_KINDS[kind];
  const router = useRouter();
  const { pending, run } = useActionRunner();
  const opened = useRef(false);
  // opening a new request marks it read
  useEffect(() => {
    if (status !== "NEW" || opened.current) return;
    opened.current = true;
    void markOpened({ id }).then(r => { if (r.ok) router.refresh(); });
  }, [id, status, router]);
  const set = async (s: RequestStatus) => { if (await run(() => setInquiryStatus({ kind, ids: [id], status: s }))) router.refresh(); };
  return (
    <>
      <Button variant="outline" size="sm" disabled={pending} onClick={() => set("NEW")}><Mail />Mark unread</Button>
      {status === "ARCHIVED"
        ? <Button variant="outline" size="sm" disabled={pending} onClick={() => set("READ")}><ArchiveRestore />Restore</Button>
        : <Button variant="outline" size="sm" disabled={pending} onClick={() => set("ARCHIVED")}><Archive />Archive</Button>}
      {canDelete && (
        <ConfirmButton title={`Delete this ${k.one}?`} description="It is removed for good, for example when someone asks for their data to be deleted. Archive it instead to keep a record."
          onConfirm={async () => { if (await run(() => deleteInquiry({ id }))) router.push(k.path); }} />
      )}
    </>
  );
}
