import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { emptyService } from "@/lib/defaults";
import { ServiceForm } from "../service-form";

export const metadata: Metadata = { title: "New service" };

export default async function NewService() {
  await requireUser();
  return (
    <>
      <PageHeader title="New service" back={{ href: "/services", label: "Services" }} />
      <ServiceForm id={null} initial={emptyService} webUrl={env().WEB_URL} />
    </>
  );
}
