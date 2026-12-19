"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, RotateCcw, X } from "lucide-react";
import { clockFromSlot, slotFromClock } from "@ga/shared/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActionRunner } from "@/components/form/use-action-form";
import { saveConsultationTimes } from "./actions";

/** The consultation time slots, edited as time inputs (stored as "09:30 AM", the format the forms send). */
export function TimeSlots({ times }: { times: string[] }) {
  const router = useRouter();
  const start = times.map(clockFromSlot);
  const [clocks, setClocks] = useState<string[]>(start);
  const [error, setError] = useState("");
  const { pending, run } = useActionRunner();
  const changed = clocks.join() !== start.join();

  const save = async () => {
    setError("");
    const slots = clocks.map(slotFromClock);
    if (slots.some(s => s === null)) { setError("Fill in every time, or remove the empty ones."); return; }
    const r = await run(async () => {
      const res = await saveConsultationTimes({ times: slots as string[] });
      if (!res.ok) setError(res.fieldErrors?.times ?? Object.values(res.fieldErrors ?? {})[0] ?? res.error);
      return res;
    });
    // saved sorted, earliest first
    if (r) { setClocks(r.data.map(clockFromSlot)); router.refresh(); }
  };

  return (
    <div className="grid gap-3">
      <ul className="flex flex-wrap gap-2">
        {clocks.map((c, i) => (
          <li key={i} className="flex items-center gap-1 rounded-xl border bg-background p-1 pl-2">
            <Input type="time" step={300} value={c} aria-label={`Time slot ${i + 1}`} className="h-8 w-30 border-0 px-1 shadow-none"
              onChange={e => setClocks(l => l.map((x, j) => (j === i ? e.target.value : x)))} />
            <Button size="icon" variant="ghost" className="size-7" aria-label={`Remove time slot ${i + 1}`} disabled={clocks.length <= 1}
              onClick={() => setClocks(l => l.filter((_, j) => j !== i))}><X /></Button>
          </li>
        ))}
      </ul>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={clocks.length >= 24} onClick={() => setClocks(l => [...l, ""])}><Plus />Add time slot</Button>
        <Button size="sm" variant="brand" disabled={pending || !changed} onClick={save}><Check />Save time slots</Button>
        {changed && <Button size="sm" variant="ghost" onClick={() => { setClocks(start); setError(""); }}><RotateCcw />Undo changes</Button>}
      </div>
    </div>
  );
}
