import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { formatPostDate } from "@ga/shared/constants";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { PostsTable } from "./posts-table";

export const metadata: Metadata = { title: "Blog posts" };

export default async function Posts() {
  await requireUser();
  const rows = await prisma.blogPost.findMany({
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    select: { id: true, title: true, slug: true, status: true, publishedAt: true, updatedAt: true, category: { select: { name: true } }, stage: { select: { name: true } } },
  });
  return (
    <>
      <PageHeader title="Blog posts" description="Newest first, as on /blog. Posts with the same date: the most recently created first."
        actions={<>
          <Button asChild variant="outline"><Link href="/blog/topics">Topics & stages</Link></Button>
          <Button asChild variant="brand"><Link href="/blog/new"><Plus />New post</Link></Button>
        </>} />
      <PostsTable webUrl={env().WEB_URL} rows={rows.map(r => ({
        id: r.id, title: r.title, slug: r.slug, status: r.status, date: r.publishedAt.toISOString(), dateLabel: formatPostDate(r.publishedAt),
        topic: r.category.name, stage: r.stage.name, updatedAt: r.updatedAt.toISOString(),
      }))} />
    </>
  );
}
