import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { ServicesTable } from "./services-table";

export const metadata: Metadata = { title: "Services" };

export default async function Services() {
  await requireUser();
  const rows = await prisma.service.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true, stage: true, stageOrder: true, status: true, updatedAt: true, _count: { select: { faqs: true } } },
  });
  return (
    <>
      <PageHeader title="Services" description="The panels on /services, also listed in the header menu and the footer."
        actions={<Button asChild variant="brand"><Link href="/services/new"><Plus />New service</Link></Button>} />
      <ServicesTable webUrl={env().WEB_URL}
        rows={rows.map(r => ({ id: r.id, name: r.name, slug: r.slug, stage: r.stage, stageOrder: r.stageOrder, status: r.status, faqs: r._count.faqs, updatedAt: r.updatedAt.toISOString() }))} />
    </>
  );
}
