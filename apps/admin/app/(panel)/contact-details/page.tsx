import type { Metadata } from "next";
import { readContactDetails } from "@ga/shared/contact";
import { SETTING_KEYS } from "@ga/shared/settings";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact details" };

export default async function ContactDetailsPage() {
  await requireUser();
  const stored = await prisma.setting.findUnique({ where: { key: SETTING_KEYS.contactDetails }, select: { value: true } });
  return (
    <>
      <PageHeader title="Contact details" description="The phone number and email address visitors see across the website." />
      <ContactForm initial={readContactDetails(stored?.value)} webUrl={env().WEB_URL} />
    </>
  );
}
