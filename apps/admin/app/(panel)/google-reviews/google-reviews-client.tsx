"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquareReply, RefreshCw, Unlink } from "lucide-react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { useActionRunner } from "@/components/form/use-action-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { chooseLocation, clearReviews, disconnectGoogle, removeReply, saveReply, setReviewHidden, syncNow } from "./actions";

export type LocationChoice = { account: string; accountName: string; location: string; title: string };
export type ReviewItem = {
  id: string; authorName: string; authorPhoto: string | null; rating: number; comment: string; reply: string | null; hidden: boolean;
  posted: string; edited: string | null;
};

export function SyncButton() {
  const router = useRouter();
  const { pending, run } = useActionRunner();
  return (
    <Button type="button" variant="brand" disabled={pending} onClick={async () => { await run(syncNow); router.refresh(); }}>
      <RefreshCw className={pending ? "animate-spin" : undefined} />{pending ? "Syncing…" : "Sync now"}
    </Button>
  );
}

export function LocationPicker({ choices }: { choices: LocationChoice[] }) {
  const router = useRouter();
  const { pending, run } = useActionRunner();
  const [pick, setPick] = useState(0);
  const c = choices[pick];
  return (
    <form className="grid max-w-md gap-2" onSubmit={async e => {
      e.preventDefault();
      if (c && (await run(() => chooseLocation({ account: c.account, location: c.location })))) { await run(syncNow); router.refresh(); }
    }}>
      <Label htmlFor="gr-loc">Business location to read reviews from</Label>
      <Select id="gr-loc" value={pick} onChange={e => setPick(Number(e.target.value))}>
        {choices.map((l, i) => <option key={l.location} value={i}>{l.title} ({l.accountName})</option>)}
      </Select>
      <div><Button type="submit" disabled={pending || !c}>Use this location and sync</Button></div>
    </form>
  );
}

export function ConnectionActions({ connected, copied }: { connected: boolean; copied: number }) {
  const router = useRouter();
  const { pending, run } = useActionRunner();
  return (
    <>
      {connected && (
        <ConfirmButton title="Disconnect the Google account?" confirmLabel="Disconnect" disabled={pending}
          description="The sync stops and this app is signed out of the Google account. The reviews already copied stay on the website until you remove them."
          onConfirm={async () => { if (await run(disconnectGoogle)) router.refresh(); }}><Unlink />Disconnect</ConfirmButton>
      )}
      {!connected && copied > 0 && (
        <ConfirmButton title="Remove the copied reviews?" confirmLabel="Remove" disabled={pending}
          description={`All ${copied} reviews and the Google rating are removed from this admin and from the website. Nothing changes on Google.`}
          onConfirm={async () => { if (await run(clearReviews)) router.refresh(); }}>Remove copied reviews</ConfirmButton>
      )}
    </>
  );
}

const Stars = ({ n }: { n: number }) => (
  <span className="text-sm tracking-wider text-brand-ink" role="img" aria-label={`${n} out of 5 stars`}>{"★".repeat(n)}<span className="text-muted-foreground/40">{"★".repeat(5 - n)}</span></span>
);

export function ReviewList({ reviews, canReply }: { reviews: ReviewItem[]; canReply: boolean }) {
  return (
    <ul className="grid gap-3">
      {reviews.map(r => <Review key={r.id} r={r} canReply={canReply} />)}
    </ul>
  );
}

function Review({ r, canReply }: { r: ReviewItem; canReply: boolean }) {
  const router = useRouter();
  const { pending, run } = useActionRunner();
  return (
    <li className={`grid gap-2 rounded-xl border p-4 ${r.hidden ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={r.authorName} photo={r.authorPhoto} />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{r.authorName}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground"><Stars n={r.rating} />{r.posted}{r.edited && <span>(edited {r.edited})</span>}</p>
        </div>
        {!r.comment && <Badge variant="secondary">Rating only</Badge>}
        <label className="inline-flex items-center gap-2 text-xs">
          <Switch checked={!r.hidden} disabled={pending} aria-label={`${r.hidden ? "Show" : "Hide"} ${r.authorName}'s review on the website`}
            onCheckedChange={async v => { if (await run(() => setReviewHidden({ id: r.id, hidden: !v }))) router.refresh(); }} />
          <span className={r.hidden ? "text-muted-foreground" : "font-medium text-ok"}>{r.hidden ? "Hidden" : "On the website"}</span>
        </label>
      </div>
      {r.comment && <p className="whitespace-pre-line text-sm">{r.comment}</p>}
      {r.reply && (
        <div className="rounded-lg border-l-2 border-brand bg-secondary/50 px-3 py-2 text-sm">
          <p className="mb-0.5 text-xs font-medium text-muted-foreground">Your reply on Google</p>
          <p className="whitespace-pre-line">{r.reply}</p>
        </div>
      )}
      {canReply && (
        <div className="flex flex-wrap gap-2">
          <ReplyDialog r={r} />
          {r.reply && (
            <ConfirmButton title="Remove your reply?" confirmLabel="Remove reply" disabled={pending}
              description="The reply is deleted from the review on Google."
              onConfirm={async () => { if (await run(() => removeReply({ id: r.id }))) router.refresh(); }}>Remove reply</ConfirmButton>
          )}
        </div>
      )}
    </li>
  );
}

/** The reviewer's Google photo, or their initial when there is none or it can't be loaded. */
function Avatar({ name, photo }: { name: string; photo: string | null }) {
  const [broken, setBroken] = useState(false);
  return photo && !broken
    ? <img src={photo} alt="" width={36} height={36} referrerPolicy="no-referrer" onError={() => setBroken(true)} className="size-9 rounded-full object-cover" />
    : <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-secondary text-sm font-semibold">{name.slice(0, 1)}</span>;
}

function ReplyDialog({ r }: { r: ReviewItem }) {
  const router = useRouter();
  const { pending, run } = useActionRunner();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(r.reply ?? "");
  return (
    <Dialog open={open} onOpenChange={o => { setOpen(o); if (o) setText(r.reply ?? ""); }}>
      <DialogTrigger asChild><Button type="button" variant="outline" size="sm"><MessageSquareReply />{r.reply ? "Edit reply" : "Reply"}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{r.reply ? "Edit your reply" : "Reply"} to {r.authorName}</DialogTitle>
          <DialogDescription>Posted publicly on Google as GoAbroadly, under the review.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-3" onSubmit={async e => {
          e.preventDefault();
          if (await run(() => saveReply({ id: r.id, comment: text }))) { setOpen(false); router.refresh(); }
        }}>
          <Label htmlFor={`reply-${r.id}`} className="sr-only">Your reply</Label>
          <Textarea id={`reply-${r.id}`} rows={5} maxLength={4000} value={text} onChange={e => setText(e.target.value)} placeholder="Thank you for…" />
          <DialogFooter><Button type="submit" disabled={pending || !text.trim()}>{pending ? "Posting…" : "Post on Google"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
