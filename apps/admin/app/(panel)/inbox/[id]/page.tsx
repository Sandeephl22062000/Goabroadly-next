import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatDateTime, formatDay } from "@/lib/utils";
import { InquiryActions } from "./inquiry-actions";

export const metadata: Metadata = { title: "Request" };

export default async function InquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const r = await prisma.inquiry.findUnique({ where: { id: (await params).id } });
  if (!r) notFound();
  const rows: [string, ReactNode][] = [
    ["Name", r.name],
    ["Email", <a key="e" href={`mailto:${r.email}`} className="text-brand hover:underline">{r.email}</a>],
    ["Phone", <a key="p" href={`tel:${r.phone.replace(/\s+/g, "")}`} className="text-brand hover:underline">{r.phone}</a>],
    ...(r.type === "CONSULTATION"
      ? [["Preferred date", r.preferredDate ? formatDay(r.preferredDate) : "—"], ["Preferred time", r.preferredTime ?? "—"], ["Notes", r.notes || "—"]] as [string, string][]
      : [["Country", r.country ?? "—"], ["Service", r.service ?? "—"], ["Message", r.message ?? "—"]] as [string, string][]),
    ["Received", formatDateTime(r.createdAt)],
    ["Sent from", r.sourcePage],
  ];
  return (
    <>
      <PageHeader title={r.type === "CONSULTATION" ? "Consultation booking" : "Contact inquiry"} back={{ href: "/inbox", label: "Inbox" }}
        actions={<InquiryActions id={r.id} status={r.status} canDelete={me.role === "SUPER_ADMIN"} />} />
      <dl className="grid max-w-3xl gap-0 overflow-hidden rounded-lg border bg-background">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 border-b p-4 last:border-0 sm:grid-cols-[10rem_1fr]">
            <dt className="text-sm text-muted-foreground">{k}</dt>
            <dd className="whitespace-pre-wrap text-sm">{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
