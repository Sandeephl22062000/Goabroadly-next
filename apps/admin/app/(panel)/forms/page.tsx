import type { Metadata } from "next";
import Link from "next/link";
import { readConsultationTimes, SETTING_KEYS } from "@ga/shared/settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { TimeSlots } from "./time-slots";

export const metadata: Metadata = { title: "Website forms" };

// The choices the website's forms offer. Countries and services follow what is published; the time slots are set here.
export default async function WebsiteForms() {
  await requireUser();
  const [times, countries, services] = await Promise.all([
    prisma.setting.findUnique({ where: { key: SETTING_KEYS.consultationTimes }, select: { value: true } }),
    prisma.country.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, status: true } }),
    prisma.service.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, status: true } }),
  ]);
  const lists = [
    { title: "Countries", where: "the enquiry form's “Interested country” list", items: countries, href: "/countries", section: "Countries & guides" },
    { title: "Services", where: "the enquiry form's “Service type” list (and the letters in the Contact page's hero)", items: services, href: "/services", section: "Services" },
  ];
  return (
    <>
      <PageHeader title="Website forms" description="The choices the enquiry form and the consultation booking forms offer. The website accepts only these choices, so a form can't send anything else." />
      <Card>
        <CardHeader>
          <CardTitle>Consultation time slots</CardTitle>
          <CardDescription>The times visitors can pick when booking a free consultation, on the home page and the Free Assessment page. They are shown earliest first.</CardDescription>
        </CardHeader>
        <CardContent><TimeSlots times={readConsultationTimes(times?.value)} /></CardContent>
      </Card>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        {lists.map(l => {
          const live = l.items.filter(i => i.status === "PUBLISHED"), drafts = l.items.length - live.length;
          return (
            <Card key={l.title}>
              <CardHeader>
                <CardTitle>{l.title} offered</CardTitle>
                <CardDescription>
                  Every published item appears in {l.where}, in the same order as on the site. To add, remove or reorder one, publish, unpublish or reorder it in <Link href={l.href} className="text-brand-ink hover:underline">{l.section}</Link>.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {live.length === 0
                  ? <p className="rounded-xl border border-warn/40 bg-warn-bg p-3 text-sm text-warn">Nothing is published, so this list is empty and the enquiry form can&apos;t be sent.</p>
                  : <ul className="flex flex-wrap gap-1.5">{live.map(i => <li key={i.id} className="rounded-full border bg-background px-2.5 py-1 text-xs">{i.name}</li>)}</ul>}
                {drafts > 0 && <p className="mt-3 text-xs text-muted-foreground">{drafts} draft{drafts === 1 ? " isn't" : "s aren't"} offered.</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
