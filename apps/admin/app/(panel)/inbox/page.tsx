import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { inboxQuery, inboxWhere } from "@/lib/inbox";
import { requireUser } from "@/lib/session";
import { InboxList } from "./inbox-list";

export const metadata: Metadata = { title: "Inbox" };
const PAGE_SIZE = 25;

export default async function Inbox({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const f = inboxQuery.parse(Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])));
  const where = inboxWhere(f);
  const [total, rows] = await Promise.all([
    prisma.inquiry.count({ where }),
    prisma.inquiry.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (f.page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: { id: true, type: true, status: true, name: true, email: true, phone: true, service: true, country: true, preferredDate: true, preferredTime: true, createdAt: true },
    }),
  ]);
  const exportQs = new URLSearchParams(Object.entries({ type: f.type ?? "", status: f.status, q: f.q ?? "" }).filter(([, v]) => v)).toString();
  return (
    <>
      <PageHeader title="Inbox" description="Consultation bookings and contact inquiries sent through the website." />
      <InboxList filters={f} total={total} pageSize={PAGE_SIZE} exportHref={`/inbox/export?${exportQs}`} canDelete={me.role === "SUPER_ADMIN"}
        rows={rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString(), preferredDate: r.preferredDate?.toISOString() ?? null }))} />
    </>
  );
}
