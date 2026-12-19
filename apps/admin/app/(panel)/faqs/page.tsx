import type { Metadata } from "next";
import Link from "next/link";
import { FAQ_SCOPE_LABEL } from "@ga/shared/constants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { HomeFaqs } from "./home-faqs";

export const metadata: Metadata = { title: "FAQs" };

export default async function Faqs() {
  await requireUser();
  const [home, others] = await Promise.all([
    prisma.faq.findMany({ where: { scope: "HOME" }, orderBy: { sortOrder: "asc" }, select: { id: true, question: true, answer: true, status: true } }),
    prisma.faq.findMany({
      where: { scope: { not: "HOME" } }, orderBy: [{ scope: "asc" }, { sortOrder: "asc" }],
      select: { id: true, scope: true, question: true, service: { select: { id: true, name: true } }, country: { select: { id: true, name: true } }, guide: { select: { countryId: true, country: { select: { name: true } } } } },
    }),
  ]);
  const owner = (f: (typeof others)[number]) =>
    f.service ? { name: f.service.name, href: `/services/${f.service.id}` }
      : f.country ? { name: f.country.name, href: `/countries/${f.country.id}` }
        : f.guide ? { name: `${f.guide.country.name} guide`, href: `/countries/${f.guide.countryId}/guide` } : { name: "—", href: "" };
  return (
    <>
      <PageHeader title="FAQs" description="The questions on the home page. Each service, country and study guide has its own FAQs, edited on that item." />
      <HomeFaqs items={home} />
      <Card className="mt-8">
        <CardHeader><CardTitle>FAQs on other pages</CardTitle><CardDescription>{others.length} questions. Open the item to edit them.</CardDescription></CardHeader>
        <CardContent>
          <ul className="divide-y text-sm">
            {others.map(f => {
              const o = owner(f);
              return (
                <li key={f.id} className="flex items-baseline gap-3 py-2">
                  <span className="w-24 shrink-0 text-xs text-muted-foreground">{FAQ_SCOPE_LABEL[f.scope]}</span>
                  <span className="min-w-0 flex-1">{f.question}</span>
                  {o.href && <Link href={o.href} className="shrink-0 text-brand-ink hover:underline">{o.name}</Link>}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
