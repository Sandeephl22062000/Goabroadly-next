"use client";
import type { ReactNode } from "react";
import { ExternalLink, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

/** The bar at the bottom of every edit form: publish switch, preview link, save. */
export function SaveBar({ pending, dirty, previewUrl, status, extra }: { pending: boolean; dirty: boolean; previewUrl?: string | null; status?: ReactNode; extra?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-8 flex flex-wrap items-center gap-3 border-t bg-page/80 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
      {status}
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><span aria-hidden="true" className={dirty ? "size-2 rounded-full bg-brand" : "size-2 rounded-full bg-ok"} />{dirty ? "Unsaved changes" : "All changes saved"}</span>
      <div className="ml-auto flex items-center gap-2">
        {extra}
        {previewUrl && (
          <Button asChild variant="outline" size="sm">
            <a href={previewUrl} target="_blank" rel="noopener noreferrer"><ExternalLink />Preview on site</a>
          </Button>
        )}
        <Button type="submit" variant="brand" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <Save />}Save</Button>
      </div>
    </div>
  );
}
