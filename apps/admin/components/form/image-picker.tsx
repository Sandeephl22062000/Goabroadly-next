"use client";
// Picks an image from the media library (or uploads a new one) and keeps its id.
import { useEffect, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { listMedia, type MediaItem } from "@/app/(panel)/media/actions";
import { uploadImage } from "./upload";

export function ImagePicker({ value, onChange }: { value: string | null; onChange: (id: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [busy, setBusy] = useState(false);

  // load the library the first time it's needed (also to show the chosen image's thumbnail)
  useEffect(() => {
    if (items || (!open && !value)) return;
    listMedia().then(setItems).catch(() => toast.error("Could not load the media library."));
  }, [open, value, items]);

  const chosen = items?.find(m => m.id === value) ?? null;

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    const m = await uploadImage(file);
    setBusy(false);
    if (m) {
      setItems(list => [m, ...(list ?? [])]);
      onChange(m.id);
      setOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      {value ? (
        <div className="relative">
          {chosen
            ? <img src={chosen.url} alt={chosen.alt} className="h-16 w-28 rounded-xl border object-cover" />
            : <div className="grid h-16 w-28 place-items-center rounded-xl border bg-muted text-xs text-muted-foreground">Loading…</div>}
          <button type="button" onClick={() => onChange(null)} aria-label="Remove image"
            className="absolute -right-2 -top-2 rounded-full border bg-background p-0.5 shadow hover:text-destructive"><X className="size-3.5" /></button>
        </div>
      ) : <div className="grid h-16 w-28 place-items-center rounded-xl border border-dashed border-input text-xs text-muted-foreground">No image</div>}
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}><ImagePlus />{value ? "Change" : "Choose image"}</Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Choose an image</DialogTitle>
            <DialogDescription>JPG, PNG, WebP or AVIF, up to 5 MB. Uploads are added to the media library.</DialogDescription>
          </DialogHeader>
          <label className="flex w-fit cursor-pointer items-center gap-2 rounded-xl border border-input px-3.5 py-2 text-sm transition-colors hover:border-primary hover:bg-accent">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
            {busy ? "Uploading…" : "Upload new image"}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy}
              onChange={e => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {!items ? <p className="text-sm text-muted-foreground">Loading…</p> : items.length === 0 ? (
            <p className="text-sm text-muted-foreground">The library is empty. Upload the first image.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {items.map(m => (
                <li key={m.id}>
                  <button type="button" onClick={() => { onChange(m.id); setOpen(false); }}
                    className={`block w-full overflow-hidden rounded-xl border-2 text-left ${m.id === value ? "border-brand" : "border-transparent hover:border-input"}`}>
                    <img src={m.url} alt={m.alt} className="aspect-video w-full bg-muted object-cover" />
                    <span className="block truncate px-1 py-0.5 text-xs text-muted-foreground">{m.alt || m.originalName}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
