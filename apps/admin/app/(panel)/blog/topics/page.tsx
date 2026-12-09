import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { TopicsEditor } from "./topics-editor";

export const metadata: Metadata = { title: "Blog topics & stages" };

export default async function Topics() {
  await requireUser();
  const [cats, stages] = await Promise.all([
    prisma.blogCategory.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true, _count: { select: { posts: true } } } }),
    prisma.blogStage.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, description: true, _count: { select: { posts: true } } } }),
  ]);
  return (
    <>
      <PageHeader title="Blog topics & stages" back={{ href: "/blog", label: "Blog posts" }}
        description="Topics are the filter buttons on /blog. Stages are the steps of the “Read along your journey” path." />
      <TopicsEditor
        categories={cats.map(c => ({ id: c.id, name: c.name, slug: c.slug, posts: c._count.posts }))}
        stages={stages.map(s => ({ id: s.id, name: s.name, description: s.description, posts: s._count.posts }))} />
    </>
  );
}
