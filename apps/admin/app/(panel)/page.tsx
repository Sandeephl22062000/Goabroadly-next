import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, FileQuestion, Globe2, Inbox, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { countOf, kindOf, REQUEST_KINDS } from "@/lib/request-kinds";
import { requireUser } from "@/lib/session";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const me = await requireUser();
  const [services, countries, posts, faqs, newByType, recent, activity] = await Promise.all([
    prisma.service.groupBy({ by: ["status"], _count: true }),
    prisma.country.groupBy({ by: ["status"], _count: true }),
    prisma.blogPost.groupBy({ by: ["status"], _count: true }),
    prisma.faq.count({ where: { status: "PUBLISHED" } }),
    prisma.inquiry.groupBy({ by: ["type"], where: { status: "NEW" }, _count: true }),
    prisma.inquiry.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { createdAt: "desc" }, take: 6, select: { id: true, type: true, name: true, status: true, createdAt: true, service: true, preferredDate: true } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, select: { id: true, summary: true, createdAt: true, user: { select: { name: true } } } }),
  ]);
  const count = (rows: { status: string; _count: number }[]) => {
    const pub = rows.find(r => r.status === "PUBLISHED")?._count ?? 0, all = rows.reduce((n, r) => n + r._count, 0);
    return { pub, drafts: all - pub };
  };
  const newOf = (type: "CONTACT" | "CONSULTATION") => newByType.find(c => c.type === type)?._count ?? 0;
  const newEnquiries = newOf("CONTACT"), newBookings = newOf("CONSULTATION");
  const tiles = [
    {
      label: "New requests", value: newEnquiries + newBookings, sub: `${countOf("enquiries", newEnquiries)} · ${countOf("bookings", newBookings)}`,
      href: newEnquiries === 0 && newBookings > 0 ? "/bookings?status=NEW" : "/enquiries?status=NEW", icon: Inbox,
    },
    { label: "Services", value: count(services).pub, sub: `${count(services).drafts} drafts`, href: "/services", icon: Wrench },
    { label: "Countries", value: count(countries).pub, sub: `${count(countries).drafts} drafts`, href: "/countries", icon: Globe2 },
    { label: "Blog posts", value: count(posts).pub, sub: `${count(posts).drafts} drafts`, href: "/blog", icon: BookOpen },
    { label: "FAQs", value: faqs, sub: "published", href: "/faqs", icon: FileQuestion },
  ];
  return (
    <>
      <PageHeader title={`Hello, ${me.name.split(" ")[0]}`} description="What's happening on the GoAbroadly website." />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {tiles.map((t, i) => {
          // the first tile is the new requests: orange while some are waiting, like the website's call-to-action
          const hot = i === 0 && t.value > 0;
          return (
            <li key={t.label}>
              <Link href={t.href} className={cn("group relative block h-full overflow-hidden rounded-2xl border bg-card p-5 shadow-lift transition-[border-color,translate] duration-300 hover:-translate-y-0.5 hover:border-primary/60 max-sm:p-4",
                hot && "border-brand/50 hover:border-brand")}>
                <span aria-hidden="true" className={cn("absolute -right-10 -top-10 size-28 rounded-full blur-2xl", hot ? "bg-brand/20" : "bg-primary/15")} />
                <span className={cn("relative grid size-10 place-items-center rounded-xl", hot ? "bg-brand text-brand-foreground" : "bg-primary/15 text-glow")}>
                  <t.icon className="size-5" aria-hidden="true" />
                </span>
                <p className="relative mt-4 font-heading text-3xl font-semibold leading-none">{t.value}</p>
                <p className="relative mt-2 text-sm font-medium">{t.label}</p>
                <p className="relative text-xs text-muted-foreground">{t.sub}</p>
                <ArrowUpRight className="absolute right-4 top-4 size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between"><CardTitle>Latest requests</CardTitle>
            <span className="flex gap-3 text-sm font-medium">
              <Link href="/enquiries" className="text-brand-ink hover:underline">Enquiries</Link>
              <Link href="/bookings" className="text-brand-ink hover:underline">Bookings</Link>
            </span>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? <p className="text-sm text-muted-foreground">No requests yet. Enquiries and consultation bookings from the site appear here.</p> : (
              <ul className="divide-y">
                {recent.map(r => (
                  <li key={r.id}>
                    <Link href={`${REQUEST_KINDS[kindOf(r.type)].path}/${r.id}`} className="-mx-3 flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-accent">
                      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-glow">{r.name.trim().charAt(0).toUpperCase() || "?"}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{r.name}</span>
                        <span className="block text-xs text-muted-foreground">{r.type === "CONSULTATION" ? "Consultation booking" : `Enquiry${r.service ? ` · ${r.service}` : ""}`} · {formatDateTime(r.createdAt)}</span>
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
          <CardHeader className="flex-row items-center justify-between"><CardTitle>Recent activity</CardTitle><Link href="/audit" className="text-sm font-medium text-brand-ink hover:underline">Activity log</Link></CardHeader>
          <CardContent>
            {activity.length === 0 ? <p className="text-sm text-muted-foreground">No activity yet.</p> : (
              <ul className="divide-y">
                {activity.map(a => (
                  <li key={a.id} className="relative py-3 pl-5 text-sm before:absolute before:left-0 before:top-[18px] before:size-2 before:rounded-full before:bg-brand">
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
