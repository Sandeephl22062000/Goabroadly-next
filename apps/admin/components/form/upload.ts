"use client";
import { toast } from "sonner";
import type { MediaItem } from "@/app/(panel)/media/actions";
import { withBase } from "@/lib/base-path";

const MAX_MB = 5;

/** Uploads one image to /api/media; returns the new library item, or undefined (after showing why). */
export async function uploadImage(file: File, alt = ""): Promise<MediaItem | undefined> {
  if (file.size > MAX_MB * 1024 * 1024) {
    toast.error(`That file is larger than ${MAX_MB} MB.`);
    return undefined;
  }
  const body = new FormData();
  body.append("file", file);
  body.append("alt", alt);
  try {
    const res = await fetch(withBase("/api/media"), { method: "POST", body });
    const out = (await res.json().catch(() => ({}))) as { item?: MediaItem; error?: string };
    if (!res.ok || !out.item) {
      toast.error(out.error ?? "The upload failed. Please try again.");
      return undefined;
    }
    toast.success("Image uploaded");
    return out.item;
  } catch {
    toast.error("The server could not be reached. Please try again.");
    return undefined;
  }
}
