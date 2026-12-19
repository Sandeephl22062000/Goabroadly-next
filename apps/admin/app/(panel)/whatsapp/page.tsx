import type { Metadata } from "next";
import { SETTING_KEYS } from "@ga/shared/settings";
import { readWhatsApp } from "@ga/shared/whatsapp";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { WhatsAppForm } from "./whatsapp-form";

export const metadata: Metadata = { title: "WhatsApp button" };

export default async function WhatsAppPage() {
  await requireUser();
  const stored = await prisma.setting.findUnique({ where: { key: SETTING_KEYS.whatsapp }, select: { value: true } });
  return (
    <>
      <PageHeader title="WhatsApp button" description="How visitors reach the team on WhatsApp from the home page." />
      <WhatsAppForm initial={readWhatsApp(stored?.value)} webUrl={env().WEB_URL} />
    </>
  );
}
