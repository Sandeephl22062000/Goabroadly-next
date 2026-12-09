import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { env } from "@/lib/env";
import { loadService } from "@/lib/loaders";
import { requireUser } from "@/lib/session";
import { ServiceForm } from "../service-form";

export const metadata: Metadata = { title: "Edit service" };

export default async function EditService({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params, s = await loadService(id);
  if (!s) notFound();
  return (
    <>
      <PageHeader title={s.name} back={{ href: "/services", label: "Services" }} />
      <ServiceForm key={id} id={id} initial={s} webUrl={env().WEB_URL} />
    </>
  );
}
