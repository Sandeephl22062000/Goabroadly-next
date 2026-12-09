import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { loadGuide } from "@/lib/loaders";
import { requireUser } from "@/lib/session";
import { emptyGuide } from "@/lib/defaults";
import { GuideForm } from "../../guide-form";
import { CountryTabs } from "../../country-tabs";

export const metadata: Metadata = { title: "Study guide" };

export default async function EditGuide({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const [country, guide] = await Promise.all([prisma.country.findUnique({ where: { id }, select: { name: true, slug: true } }), loadGuide(id)]);
  if (!country) notFound();
  return (
    <>
      <PageHeader title={`${country.name}: study guide`} back={{ href: "/countries", label: "Countries & guides" }}
        description={guide ? undefined : "This country has no study guide yet. Fill it in and save to create one."} />
      <CountryTabs id={id} hasGuide={!!guide} />
      <GuideForm key={id} countryId={id} countryName={country.name} slug={country.slug} exists={!!guide} initial={guide ?? emptyGuide} webUrl={env().WEB_URL} />
    </>
  );
}
