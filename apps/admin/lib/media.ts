import "server-only";
import { env } from "./env";
import { withBase } from "@/lib/base-path";

// How a media library row is shown in the admin: preview URL (served by the admin), public URL (served by the site),
// and how many pages use it as their share image.
export type MediaItem = {
  id: string; url: string; publicUrl: string; path: string; alt: string; originalName: string; mimeType: string;
  size: number; width: number | null; height: number | null; createdAt: string; uses: number;
};

export const selectMedia = {
  id: true, path: true, alt: true, originalName: true, mimeType: true, size: true, width: true, height: true, createdAt: true,
  _count: { select: { countries: true, guides: true, posts: true } },
} as const;

type MediaRow = {
  id: string; path: string; alt: string; originalName: string; mimeType: string; size: number; width: number | null; height: number | null; createdAt: Date;
  _count: { countries: number; guides: number; posts: number };
};
export async function toMediaItem(m: MediaRow): Promise<MediaItem> {
  return {
    id: m.id, path: m.path, alt: m.alt, originalName: m.originalName, mimeType: m.mimeType, size: m.size, width: m.width, height: m.height,
    createdAt: m.createdAt.toISOString(), url: withBase(`/uploads/${m.path}`), publicUrl: new URL(`/uploads/${m.path}`, env().WEB_URL).toString(),
    uses: m._count.countries + m._count.guides + m._count.posts,
  };
}

