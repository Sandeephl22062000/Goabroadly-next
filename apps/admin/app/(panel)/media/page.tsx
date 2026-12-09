import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { requireUser } from "@/lib/session";
import { listMedia } from "./actions";
import { MediaLibrary } from "./media-library";

export const metadata: Metadata = { title: "Media library" };

export default async function Media() {
  await requireUser();
  const items = await listMedia();
  return (
    <>
      <PageHeader title="Media library" description="Images for share previews (Open Graph). JPG, PNG, WebP or AVIF, up to 5 MB. Files are stored in the server's uploads folder." />
      <MediaLibrary initial={items} />
    </>
  );
}
