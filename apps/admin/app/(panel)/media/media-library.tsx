"use client";
import { useState } from "react";
import { Check, Copy, ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { uploadImage } from "@/components/form/upload";
import { useActionRunner } from "@/components/form/use-action-form";
import { deleteMedia, updateMediaAlt, type MediaItem } from "./actions";

const kb = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

export function MediaLibrary({ initial }: { initial: MediaItem[] }) {
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState(false);
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    for (const f of Array.from(files)) {
      const m = await uploadImage(f);
      if (m) setItems(list => [m, ...list]);
    }
    setBusy(false);
  };
  return (
    <div className="grid gap-4">
      <label className={cn(buttonVariants({ variant: "brand" }), "w-fit focus-within:outline-2 focus-within:outline-ring")}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}{busy ? "Uploading…" : "Upload images"}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy} onChange={e => { void onFiles(e.target.files); e.target.value = ""; }} />
      </label>
      {items.length === 0 ? <p className="rounded-2xl border border-dashed border-input bg-card/60 p-10 text-center text-sm text-muted-foreground">No images yet.</p> : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(m => <Tile key={m.id} item={m} onDeleted={() => setItems(list => list.filter(x => x.id !== m.id))} />)}
        </ul>
      )}
    </div>
  );
}

function Tile({ item, onDeleted }: { item: MediaItem; onDeleted: () => void }) {
  const [alt, setAlt] = useState(item.alt);
  const [saved, setSaved] = useState(item.alt);
  const { pending, run } = useActionRunner();
  const copy = async () => {
    try { await navigator.clipboard.writeText(item.publicUrl); toast.success("Address copied"); } catch { toast.error("Could not copy. The address is " + item.publicUrl); }
  };
  return (
    <li className="overflow-hidden rounded-2xl border bg-card shadow-lift">
      <img src={item.url} alt={item.alt} className="aspect-video w-full bg-muted object-cover" />
      <div className="grid gap-2 p-3">
        <p className="truncate text-sm font-medium" title={item.originalName}>{item.originalName}</p>
        <p className="text-xs text-muted-foreground">{item.width && item.height ? `${item.width}×${item.height} · ` : ""}{kb(item.size)} · {item.uses ? `used on ${item.uses} page${item.uses === 1 ? "" : "s"}` : "not used"}</p>
        <div className="flex gap-2">
          <Input value={alt} onChange={e => setAlt(e.target.value)} placeholder="Alt text: what the image shows" aria-label={`Alt text for ${item.originalName}`} />
          <Button size="icon" variant="outline" aria-label="Save alt text" disabled={pending || alt === saved}
            onClick={async () => { if (await run(() => updateMediaAlt({ id: item.id, alt }))) setSaved(alt); }}><Check /></Button>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={copy}><Copy />Copy address</Button>
          <ConfirmButton title="Delete this image?" disabled={item.uses > 0}
            description={item.uses > 0 ? "It's in use; remove it from those pages first." : "The file is deleted from the server. This can't be undone."}
            onConfirm={async () => { if (await run(() => deleteMedia({ id: item.id }))) onDeleted(); }} />
        </div>
      </div>
    </li>
  );
}
