import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { emptyCountry } from "@/lib/defaults";
import { CountryForm } from "../country-form";

export const metadata: Metadata = { title: "New country" };

export default async function NewCountry() {
  await requireUser();
  return (
    <>
      <PageHeader title="New country" back={{ href: "/countries", label: "Countries & guides" }} />
      <CountryForm id={null} initial={emptyCountry} webUrl={env().WEB_URL} />
    </>
  );
}
