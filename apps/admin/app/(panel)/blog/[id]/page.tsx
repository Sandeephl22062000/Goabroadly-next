import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { blogOptions } from "@/lib/blog-options";
import { env } from "@/lib/env";
import { loadPost } from "@/lib/loaders";
import { requireUser } from "@/lib/session";
import { PostForm } from "../post-form";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const [p, { categories, stages }] = await Promise.all([loadPost(id), blogOptions()]);
  if (!p) notFound();
  return (
    <>
      <PageHeader title={p.title} back={{ href: "/blog", label: "Blog posts" }} />
      <PostForm key={id} id={id} initial={p} categories={categories} stages={stages} webUrl={env().WEB_URL} />
    </>
  );
}
