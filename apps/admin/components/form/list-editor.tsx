"use client";
// A list of items the editor can add to, remove from and reorder by dragging (or with the arrow buttons, for
// keyboard users). Used for every list inside a content row: paragraphs, benefits, steps, FAQs, sections...
import { useId, useRef, useState, type ReactNode } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

let nextKey = 0;
const newKey = () => `k${++nextKey}`;

export function ListEditor<T>({ value, onChange, create, renderItem, addLabel, itemLabel, error, max = 50, fixed = false }: {
  value: T[];
  onChange: (next: T[]) => void;
  create: () => T;
  renderItem: (item: T, update: (next: T) => void, index: number) => ReactNode;
  addLabel: string;
  itemLabel: (index: number) => string;
  error?: string;
  max?: number;
  /** reorder only: no adding or removing rows */
  fixed?: boolean;
}) {
  // stable keys for the rows (the items themselves may be plain strings)
  const keys = useRef<string[]>([]);
  if (keys.current.length !== value.length) keys.current = value.map((_, i) => keys.current[i] ?? newKey());
  const [, rerender] = useState(0);
  const dndId = useId();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    keys.current = arrayMove(keys.current, from, to);
    onChange(arrayMove(value, from, to));
    rerender(n => n + 1);
  };
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    move(keys.current.indexOf(String(e.active.id)), keys.current.indexOf(String(e.over.id)));
  };
  const remove = (i: number) => {
    keys.current = keys.current.filter((_, k) => k !== i);
    onChange(value.filter((_, k) => k !== i));
  };
  const add = () => {
    keys.current = [...keys.current, newKey()];
    onChange([...value, create()]);
  };

  return (
    <div className="grid gap-2">
      {/* a stable id: dnd-kit's own counter differs between the server render and the browser */}
      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={keys.current} strategy={verticalListSortingStrategy}>
          {value.map((item, i) => (
            <Row key={keys.current[i]} id={keys.current[i] ?? String(i)} label={itemLabel(i)} first={i === 0} last={i === value.length - 1}
              onUp={() => move(i, i - 1)} onDown={() => move(i, i + 1)} onRemove={fixed ? undefined : () => remove(i)}>
              {renderItem(item, next => onChange(value.map((v, k) => (k === i ? next : v))), i)}
            </Row>
          ))}
        </SortableContext>
      </DndContext>
      {value.length === 0 && <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Nothing here yet.</p>}
      {!fixed && (
        <div>
          <Button type="button" variant="outline" size="sm" onClick={add} disabled={value.length >= max}><Plus />{addLabel}</Button>
        </div>
      )}
      {error && <p className="text-xs font-medium text-destructive" role="alert">{error}</p>}
    </div>
  );
}

function Row({ id, label, first, last, onUp, onDown, onRemove, children }: {
  id: string; label: string; first: boolean; last: boolean; onUp: () => void; onDown: () => void; onRemove?: () => void; children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex gap-2 rounded-xl border bg-muted/40 p-2.5 ${isDragging ? "relative z-10 border-primary shadow-lift" : ""}`}>
      <div className="flex flex-col items-center gap-0.5 pt-1">
        <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Drag to reorder ${label}`}
          className="cursor-grab rounded p-1 text-muted-foreground hover:bg-accent active:cursor-grabbing"><GripVertical className="size-4" /></button>
        <button type="button" onClick={onUp} disabled={first} aria-label={`Move ${label} up`} className="rounded p-0.5 text-muted-foreground hover:bg-accent disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
        <button type="button" onClick={onDown} disabled={last} aria-label={`Move ${label} down`} className="rounded p-0.5 text-muted-foreground hover:bg-accent disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
      {onRemove && <button type="button" onClick={onRemove} aria-label={`Remove ${label}`} className="self-start rounded p-1.5 text-muted-foreground hover:bg-danger-bg hover:text-destructive"><Trash2 className="size-4" /></button>}
    </div>
  );
}
