import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { REQUEST_KINDS, type RequestKind } from "@/lib/request-kinds";
import { filterQs, flatParams, requestQuery, requestWhere } from "@/lib/requests";
import { requireUser } from "@/lib/session";
import { RequestList } from "./request-list";

const PAGE_SIZE = 25;
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The list page of /enquiries and /bookings: filters from the address, one page of rows, and the report links. */
export async function RequestListPage({ kind, searchParams }: { kind: RequestKind; searchParams: SearchParams }) {
  await requireUser();
  const k = REQUEST_KINDS[kind];
  const f = requestQuery.parse(flatParams(await searchParams));
  const where = requestWhere(kind, f);
  const [total, rows] = await Promise.all([
    prisma.inquiry.count({ where }),
    prisma.inquiry.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (f.page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: { id: true, status: true, name: true, email: true, phone: true, service: true, country: true, message: true, preferredDate: true, preferredTime: true, notes: true, createdAt: true },
    }),
  ]);
  const qs = filterQs(f);
  return (
    <>
      <PageHeader title={k.title} description={k.description} />
      <RequestList kind={kind} filters={f} total={total} pageSize={PAGE_SIZE} exportBase={`${k.path}/export?${qs ? `${qs}&` : ""}format=`}
        rows={rows.map(({ message, notes, createdAt, preferredDate, ...r }) => ({
          ...r, createdAt: createdAt.toISOString(), preferredDate: preferredDate?.toISOString() ?? null,
          // a line of the message or notes for the list (the full text is on the request's page)
          excerpt: (kind === "enquiries" ? message : notes)?.replace(/\s+/g, " ").trim().slice(0, 140) || null,
        }))} />
    </>
  );
}
