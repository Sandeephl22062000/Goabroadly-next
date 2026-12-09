import type { Metadata } from "next";
import { dateToDay } from "@ga/shared/constants";
import { PageHeader } from "@/components/admin/page-header";
import { blogOptions } from "@/lib/blog-options";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { emptyPost } from "@/lib/defaults";
import { PostForm } from "../post-form";

export const metadata: Metadata = { title: "New post" };

export default async function NewPost() {
  await requireUser();
  const { categories, stages } = await blogOptions();
  return (
    <>
      <PageHeader title="New blog post" back={{ href: "/blog", label: "Blog posts" }} />
      <PostForm id={null} initial={emptyPost(categories[0]?.value ?? "", stages[0]?.value ?? "", dateToDay(new Date()))} categories={categories} stages={stages} webUrl={env().WEB_URL} />
    </>
  );
}
