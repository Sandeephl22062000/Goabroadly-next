import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { kindOf, REQUEST_KINDS, type RequestKind } from "@/lib/request-kinds";
import { refOf } from "@/lib/reports/common";
import { requireUser } from "@/lib/session";
import { formatDateTime, formatDay } from "@/lib/utils";
import { RequestActions } from "./request-actions";

/** One enquiry or booking (/enquiries/[id], /bookings/[id]); the other kind's address sends it to its own module. */
export async function RequestDetailPage({ kind, params }: { kind: RequestKind; params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const r = await prisma.inquiry.findUnique({ where: { id: (await params).id } });
  if (!r) notFound();
  if (kindOf(r.type) !== kind) redirect(`${REQUEST_KINDS[kindOf(r.type)].path}/${r.id}`);
  const k = REQUEST_KINDS[kind];
  const rows: [string, ReactNode][] = [
    ["Name", r.name],
    ["Email", <a key="e" href={`mailto:${r.email}`} className="text-brand-ink hover:underline">{r.email}</a>],
    ["Phone", <a key="p" href={`tel:${r.phone.replace(/\s+/g, "")}`} className="text-brand-ink hover:underline">{r.phone}</a>],
    ...(kind === "bookings"
      ? [["Preferred date", r.preferredDate ? formatDay(r.preferredDate) : "—"], ["Preferred time", r.preferredTime ?? "—"], ["Notes", r.notes || "—"]] as [string, string][]
      : [["Country", r.country ?? "—"], ["Service", r.service ?? "—"], ["Message", r.message ?? "—"]] as [string, string][]),
    ["Received", formatDateTime(r.createdAt)],
    ["Sent from", r.sourcePage],
    ["Reference", <span key="r" className="font-mono text-muted-foreground">{refOf(r)}</span>],
  ];
  return (
    <>
      <PageHeader title={k.oneTitle} back={{ href: k.path, label: k.title }}
        actions={<RequestActions kind={kind} id={r.id} status={r.status} canDelete={me.role === "SUPER_ADMIN"} />} />
      <dl className="grid max-w-3xl gap-0 overflow-hidden rounded-2xl border bg-card shadow-lift">
        {rows.map(([label, v]) => (
          <div key={label} className="grid gap-1 border-b p-4 last:border-0 sm:grid-cols-[10rem_1fr]">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="whitespace-pre-wrap text-sm">{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
