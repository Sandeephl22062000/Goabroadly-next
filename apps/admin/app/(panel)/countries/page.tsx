import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { CountriesTable } from "./countries-table";

export const metadata: Metadata = { title: "Countries & guides" };

export default async function Countries() {
  await requireUser();
  const rows = await prisma.country.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true, region: true, status: true, updatedAt: true, guide: { select: { id: true, status: true, sortOrder: true } } },
  });
  return (
    <>
      <PageHeader title="Countries & study guides" description="Destinations on /countries (each with its own page) and the optional study guides on /study-abroad."
        actions={<Button asChild variant="brand"><Link href="/countries/new"><Plus />New country</Link></Button>} />
      <CountriesTable webUrl={env().WEB_URL} rows={rows.map(r => ({
        id: r.id, name: r.name, slug: r.slug, region: r.region, status: r.status, updatedAt: r.updatedAt.toISOString(),
        guide: r.guide ? { id: r.guide.id, status: r.guide.status, sortOrder: r.guide.sortOrder } : null,
      }))} />
    </>
  );
}
