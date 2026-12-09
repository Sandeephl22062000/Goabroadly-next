import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { loadCountry } from "@/lib/loaders";
import { requireUser } from "@/lib/session";
import { CountryForm } from "../country-form";
import { CountryTabs } from "../country-tabs";

export const metadata: Metadata = { title: "Edit country" };

export default async function EditCountry({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const [c, guide] = await Promise.all([loadCountry(id), prisma.studyGuide.findUnique({ where: { countryId: id }, select: { id: true } })]);
  if (!c) notFound();
  return (
    <>
      <PageHeader title={c.name} back={{ href: "/countries", label: "Countries & guides" }} />
      <CountryTabs id={id} hasGuide={!!guide} />
      <CountryForm key={id} id={id} initial={c} webUrl={env().WEB_URL} />
    </>
  );
}
