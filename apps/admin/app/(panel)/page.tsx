import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, FileQuestion, Globe2, Inbox, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const me = await requireUser();
  const [services, countries, posts, faqs, newInquiries, recent, activity] = await Promise.all([
    prisma.service.groupBy({ by: ["status"], _count: true }),
    prisma.country.groupBy({ by: ["status"], _count: true }),
    prisma.blogPost.groupBy({ by: ["status"], _count: true }),
    prisma.faq.count({ where: { status: "PUBLISHED" } }),
    prisma.inquiry.count({ where: { status: "NEW" } }),
    prisma.inquiry.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { createdAt: "desc" }, take: 6, select: { id: true, type: true, name: true, status: true, createdAt: true, service: true, preferredDate: true } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, select: { id: true, summary: true, createdAt: true, user: { select: { name: true } } } }),
  ]);
  const count = (rows: { status: string; _count: number }[]) => {
    const pub = rows.find(r => r.status === "PUBLISHED")?._count ?? 0, all = rows.reduce((n, r) => n + r._count, 0);
    return { pub, drafts: all - pub };
  };
  const tiles = [
    { label: "New requests", value: newInquiries, sub: "waiting in the inbox", href: "/inbox?status=NEW", icon: Inbox },
    { label: "Services", value: count(services).pub, sub: `${count(services).drafts} drafts`, href: "/services", icon: Wrench },
    { label: "Countries", value: count(countries).pub, sub: `${count(countries).drafts} drafts`, href: "/countries", icon: Globe2 },
    { label: "Blog posts", value: count(posts).pub, sub: `${count(posts).drafts} drafts`, href: "/blog", icon: BookOpen },
    { label: "FAQs", value: faqs, sub: "published", href: "/faqs", icon: FileQuestion },
  ];
  return (
    <>
      <PageHeader title={`Hello, ${me.name.split(" ")[0]}`} description="What's happening on the GoAbroadly website." />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {tiles.map(t => (
          <li key={t.label}>
            <Link href={t.href} className="block rounded-lg border bg-background p-4 shadow-xs transition hover:border-brand/50">
              <t.icon className="size-5 text-brand" aria-hidden="true" />
              <p className="mt-3 text-2xl font-semibold">{t.value}</p>
              <p className="text-sm font-medium">{t.label}</p>
              <p className="text-xs text-muted-foreground">{t.sub}</p>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between"><CardTitle>Latest requests</CardTitle><Link href="/inbox" className="text-sm text-brand hover:underline">Open inbox</Link></CardHeader>
          <CardContent>
            {recent.length === 0 ? <p className="text-sm text-muted-foreground">No requests yet. Consultation bookings and contact inquiries from the site appear here.</p> : (
              <ul className="divide-y">
                {recent.map(r => (
                  <li key={r.id}>
                    <Link href={`/inbox/${r.id}`} className="flex items-center gap-3 py-2.5 hover:bg-muted/40">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{r.name}</span>
                        <span className="block text-xs text-muted-foreground">{r.type === "CONSULTATION" ? "Consultation booking" : `Inquiry${r.service ? ` · ${r.service}` : ""}`} · {formatDateTime(r.createdAt)}</span>
                      </span>
                      {r.status === "NEW" && <Badge variant="info">New</Badge>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between"><CardTitle>Recent activity</CardTitle><Link href="/audit" className="text-sm text-brand hover:underline">Activity log</Link></CardHeader>
          <CardContent>
            {activity.length === 0 ? <p className="text-sm text-muted-foreground">No activity yet.</p> : (
              <ul className="divide-y">
                {activity.map(a => (
                  <li key={a.id} className="py-2.5 text-sm">
                    <span className="block">{a.summary}</span>
                    <span className="block text-xs text-muted-foreground">{a.user?.name ?? "Someone"} · {formatDateTime(a.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
