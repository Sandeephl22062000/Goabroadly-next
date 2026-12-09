"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ReorderDialog } from "@/components/admin/reorder-dialog";
import { StatusToggle } from "@/components/admin/status-toggle";
import { useActionRunner } from "@/components/form/use-action-form";
import { deleteHomeFaq, reorderHomeFaqs, saveHomeFaq, setHomeFaqStatus } from "./actions";

type Item = { id: string; question: string; answer: string; status: "DRAFT" | "PUBLISHED" };

export function HomeFaqs({ items }: { items: Item[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-2xl rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          The home page&apos;s chat bot answers its topic buttons with these questions <b>by position</b> (1: how long it takes, 2: requirements,
          3: scholarships, 4: the free flight ticket, 5: countries, 6: refused visas). Keep that order, or the buttons give the wrong answers.
        </p>
        <ReorderDialog title="Question order" description="The order on the home page." items={items.map(i => ({ id: i.id, label: i.question }))}
          onSave={async ids => { const r = await reorderHomeFaqs({ ids }); if (r.ok) router.refresh(); return r; }} />
      </div>
      <ol className="grid gap-2">
        {items.map((f, i) => <Row key={f.id} item={f} no={i + 1} />)}
      </ol>
      {adding ? <Editor onDone={() => setAdding(false)} /> : <div><Button variant="outline" size="sm" onClick={() => setAdding(true)}><Plus />Add question</Button></div>}
    </div>
  );
}

function Row({ item, no }: { item: Item; no: number }) {
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const { run } = useActionRunner();
  if (edit) return <li><Editor item={item} onDone={() => setEdit(false)} /></li>;
  return (
    <li className="flex gap-3 rounded-md border bg-background p-3">
      <span className="w-6 shrink-0 text-sm font-semibold text-muted-foreground">{no}</span>
      <div className="min-w-0 flex-1"><p className="text-sm font-medium">{item.question}</p><p className="mt-1 text-sm text-muted-foreground">{item.answer}</p></div>
      <div className="flex shrink-0 items-start gap-1">
        <StatusToggle id={item.id} status={item.status} name={item.question} action={setHomeFaqStatus} />
        <Button size="icon" variant="ghost" aria-label="Edit question" onClick={() => setEdit(true)}><Pencil /></Button>
        <ConfirmButton size="icon" variant="ghost" ariaLabel={`Delete question: ${item.question}`} title="Delete this question?" description={item.question}
          onConfirm={async () => { if (await run(() => deleteHomeFaq({ id: item.id }))) router.refresh(); }}><X /></ConfirmButton>
      </div>
    </li>
  );
}

function Editor({ item, onDone }: { item?: Item; onDone: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState(item?.question ?? ""), [a, setA] = useState(item?.answer ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { pending, run } = useActionRunner();
  const save = async () => {
    setErrors({});
    const r = await run(async () => {
      const res = await saveHomeFaq({ id: item?.id ?? null, question: q, answer: a, status: item?.status ?? "PUBLISHED" });
      if (!res.ok && res.fieldErrors) setErrors(res.fieldErrors);
      return res;
    });
    if (r) { onDone(); router.refresh(); }
  };
  return (
    <div className="grid gap-2 rounded-md border border-brand/40 bg-background p-3">
      <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Question" aria-label="Question" aria-invalid={!!errors.question} />
      {errors.question && <p className="text-xs text-destructive">{errors.question}</p>}
      <Textarea value={a} onChange={e => setA(e.target.value)} placeholder="Answer" aria-label="Answer" rows={3} aria-invalid={!!errors.answer} />
      {errors.answer && <p className="text-xs text-destructive">{errors.answer}</p>}
      <div className="flex gap-2">
        <Button size="sm" variant="brand" disabled={pending} onClick={save}><Check />{item ? "Save" : "Add"}</Button>
        <Button size="sm" variant="outline" onClick={onDone}>Cancel</Button>
      </div>
    </div>
  );
}
