"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus, X } from "lucide-react";
import { slugify } from "@ga/shared/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ReorderDialog } from "@/components/admin/reorder-dialog";
import { useActionRunner } from "@/components/form/use-action-form";
import type { ActionResult } from "@/lib/action-types";
import { deleteCategory, deleteStage, reorderCategories, reorderStages, saveCategory, saveStage } from "../actions";

type Cat = { id: string; name: string; slug: string; posts: number };
type Stage = { id: string; name: string; description: string; posts: number };

export function TopicsEditor({ categories, stages }: { categories: Cat[]; stages: Stage[] }) {
  const router = useRouter();
  const after = (r: ActionResult) => { if (r.ok) router.refresh(); return r; };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div><CardTitle>Topics</CardTitle><CardDescription>Each post has one topic.</CardDescription></div>
          <ReorderDialog title="Topic order" description="The order of the filter buttons on /blog." items={categories.map(c => ({ id: c.id, label: c.name }))} onSave={async ids => after(await reorderCategories({ ids }))} />
        </CardHeader>
        <CardContent className="grid gap-2">
          {categories.map(c => <Editable key={c.id} a={c.name} b={c.slug} bLabel="Slug" posts={c.posts}
            onSave={(name, slug) => saveCategory({ id: c.id, name, slug })} onDelete={() => deleteCategory({ id: c.id })} />)}
          <Adder label="Add topic" bLabel="Slug" deriveB={slugify} onSave={(name, slug) => saveCategory({ id: null, name, slug })} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div><CardTitle>Journey stages</CardTitle><CardDescription>Each post sits on one stage of the reading path.</CardDescription></div>
          <ReorderDialog title="Stage order" description="The order of the reading path on /blog." items={stages.map(s => ({ id: s.id, label: s.name }))} onSave={async ids => after(await reorderStages({ ids }))} />
        </CardHeader>
        <CardContent className="grid gap-2">
          {stages.map(s => <Editable key={s.id} a={s.name} b={s.description} bLabel="What it's about" posts={s.posts}
            onSave={(name, description) => saveStage({ id: s.id, name, description })} onDelete={() => deleteStage({ id: s.id })} />)}
          <Adder label="Add stage" bLabel="What it's about" onSave={(name, description) => saveStage({ id: null, name, description })} />
        </CardContent>
      </Card>
    </div>
  );
}

function Editable({ a, b, bLabel, posts, onSave, onDelete }: { a: string; b: string; bLabel: string; posts: number; onSave: (a: string, b: string) => Promise<ActionResult>; onDelete: () => Promise<ActionResult> }) {
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [va, setA] = useState(a), [vb, setB] = useState(b);
  const { pending, run } = useActionRunner();
  if (!edit) return (
    <div className="flex items-center gap-3 rounded-md border p-2.5">
      <div className="min-w-0 flex-1"><p className="text-sm font-medium">{a}</p><p className="truncate text-xs text-muted-foreground">{b} · {posts} post{posts === 1 ? "" : "s"}</p></div>
      <Button size="icon" variant="ghost" aria-label={`Edit ${a}`} onClick={() => setEdit(true)}><Pencil /></Button>
      <ConfirmButton size="icon" variant="ghost" ariaLabel={`Delete ${a}`} title={`Delete “${a}”?`} description={posts ? `${posts} post${posts === 1 ? " uses" : "s use"} it, so it can't be deleted until they're moved.` : "This can't be undone."}
        onConfirm={async () => { if (await run(onDelete)) router.refresh(); }}><X /></ConfirmButton>
    </div>
  );
  return (
    <div className="grid gap-2 rounded-md border p-2.5">
      <Input value={va} onChange={e => setA(e.target.value)} aria-label="Name" />
      <Input value={vb} onChange={e => setB(e.target.value)} aria-label={bLabel} placeholder={bLabel} />
      <div className="flex gap-2">
        <Button size="sm" variant="brand" disabled={pending} onClick={async () => { if (await run(() => onSave(va, vb))) { setEdit(false); router.refresh(); } }}><Check />Save</Button>
        <Button size="sm" variant="outline" onClick={() => { setA(a); setB(b); setEdit(false); }}>Cancel</Button>
      </div>
    </div>
  );
}

function Adder({ label, bLabel, deriveB, onSave }: { label: string; bLabel: string; deriveB?: (a: string) => string; onSave: (a: string, b: string) => Promise<ActionResult> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [va, setA] = useState(""), [vb, setB] = useState("");
  const { pending, run } = useActionRunner();
  if (!open) return <div><Button size="sm" variant="outline" onClick={() => setOpen(true)}><Plus />{label}</Button></div>;
  return (
    <div className="grid gap-2 rounded-md border border-dashed p-2.5">
      <Input value={va} onChange={e => setA(e.target.value)} onBlur={() => { if (deriveB && !vb) setB(deriveB(va)); }} placeholder="Name" aria-label="Name" />
      <Input value={vb} onChange={e => setB(e.target.value)} placeholder={bLabel} aria-label={bLabel} />
      <div className="flex gap-2">
        <Button size="sm" variant="brand" disabled={pending} onClick={async () => { if (await run(() => onSave(va, vb))) { setA(""); setB(""); setOpen(false); router.refresh(); } }}><Check />Add</Button>
        <Button size="sm" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}
