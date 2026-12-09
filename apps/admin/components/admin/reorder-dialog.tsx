"use client";
// Drag the rows into a new order (or use the arrow buttons) and save it.
import { useState } from "react";
import { ArrowUpDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ListEditor } from "@/components/form/list-editor";
import { useActionRunner } from "@/components/form/use-action-form";
import type { ActionResult } from "@/lib/action-types";

export type ReorderItem = { id: string; label: string; hint?: string };

export function ReorderDialog({ title, description, items, onSave, triggerLabel = "Reorder" }: {
  title: string; description: string; items: ReorderItem[]; onSave: (ids: string[]) => Promise<ActionResult>; triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState(items);
  const { pending, run } = useActionRunner();
  return (
    <Dialog open={open} onOpenChange={o => { setOpen(o); if (o) setOrder(items); }}>
      <DialogTrigger asChild><Button variant="outline" size="sm"><ArrowUpDown />{triggerLabel}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
        <ListEditor<ReorderItem> value={order} onChange={setOrder} create={() => ({ id: "", label: "" })} addLabel="" fixed
          itemLabel={i => order[i]?.label ?? `item ${i + 1}`}
          renderItem={item => <div className="py-1.5 text-sm"><span className="font-medium">{item.label}</span>{item.hint && <span className="ml-2 text-xs text-muted-foreground">{item.hint}</span>}</div>} />
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="brand" disabled={pending} onClick={async () => {
            await run(() => onSave(order.map(o => o.id)));
            setOpen(false);
          }}>{pending && <Loader2 className="animate-spin" />}Save order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
