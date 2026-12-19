import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";
import { AuditFilters } from "./audit-filters";
import { DiffDetails } from "./diff-details";

export const metadata: Metadata = { title: "Activity log" };
const PAGE = 50;
const query = z.object({
  type: z.string().max(40).optional().catch(undefined),
  user: z.string().max(40).optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1).default(1),
});

export default async function Audit({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const f = query.parse(Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])));
  const where = { ...(f.type ? { entityType: f.type } : {}), ...(f.user ? { userId: f.user } : {}) };
  const [total, rows, types, users] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (f.page - 1) * PAGE, take: PAGE, include: { user: { select: { name: true } } } }),
    prisma.auditLog.findMany({ distinct: ["entityType"], select: { entityType: true }, orderBy: { entityType: "asc" } }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const link = (page: number) => `/audit?${new URLSearchParams({ ...(f.type ? { type: f.type } : {}), ...(f.user ? { user: f.user } : {}), page: String(page) })}`;
  return (
    <>
      <PageHeader title="Activity log" description="Every change made in this admin: who, what and when." />
      <AuditFilters types={types.map(t => t.entityType)} users={users} type={f.type} user={f.user} />
      <div className="mt-3 rounded-2xl border bg-card shadow-lift">
        <Table>
          <THead><tr><Th>When</Th><Th>Who</Th><Th>What</Th><Th>Changes</Th></tr></THead>
          <TBody>
            {rows.length === 0 ? <tr><Td colSpan={4} className="py-10 text-center text-muted-foreground">Nothing yet.</Td></tr> : rows.map(r => (
              <Tr key={r.id}>
                <Td className="whitespace-nowrap text-muted-foreground">{formatDateTime(r.createdAt)}</Td>
                <Td>{r.user?.name ?? "—"}</Td>
                <Td>{r.summary}<span className="block text-xs text-muted-foreground">{r.entityType} · {r.action}</span></Td>
                <Td>{r.diff ? <DiffDetails diff={r.diff} /> : <span className="text-muted-foreground">—</span>}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </div>
      <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
        <span>{total} entries</span>
        {pages > 1 && <div className="flex gap-3">
          {f.page > 1 && <Link href={link(f.page - 1)} className="hover:text-foreground">Previous</Link>}
          <span>Page {f.page} of {pages}</span>
          {f.page < pages && <Link href={link(f.page + 1)} className="hover:text-foreground">Next</Link>}
        </div>}
      </div>
    </>
  );
}
