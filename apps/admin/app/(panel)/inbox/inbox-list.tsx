"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Archive, Download, Mail, MailOpen, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { useActionRunner } from "@/components/form/use-action-form";
import { formatDateTime, formatDay } from "@/lib/utils";
import { setInquiryStatus } from "./actions";

type Row = {
  id: string; type: "CONTACT" | "CONSULTATION"; status: "NEW" | "READ" | "ARCHIVED"; name: string; email: string; phone: string;
  service: string | null; country: string | null; preferredDate: string | null; preferredTime: string | null; createdAt: string;
};
type Filters = { type?: string; status: string; q?: string; page: number };

export function InboxList({ rows, total, pageSize, filters, exportHref }: { rows: Row[]; total: number; pageSize: number; filters: Filters; exportHref: string; canDelete: boolean }) {
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  const [selected, setSelected] = useState<string[]>([]);
  const [q, setQ] = useState(filters.q ?? "");
  const { pending, run } = useActionRunner();
  const pages = Math.max(1, Math.ceil(total / pageSize));

  const go = (next: Record<string, string | undefined>) => {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v); else p.delete(k);
    if (!("page" in next)) p.delete("page");
    router.push(`${path}?${p.toString()}`);
    setSelected([]);
  };
  const bulk = async (status: "NEW" | "READ" | "ARCHIVED") => {
    if (await run(() => setInquiryStatus({ ids: selected, status }))) { setSelected([]); router.refresh(); }
  };
  const allOn = rows.length > 0 && selected.length === rows.length;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <form className="relative w-full max-w-xs" onSubmit={e => { e.preventDefault(); go({ q: q.trim() || undefined }); }}>
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Name, email or phone" aria-label="Search requests" className="pl-8" />
        </form>
        <Select aria-label="Type" className="w-auto" value={filters.type ?? ""} onChange={e => go({ type: e.target.value || undefined })}>
          <option value="">All types</option><option value="CONSULTATION">Consultation bookings</option><option value="CONTACT">Contact inquiries</option>
        </Select>
        <Select aria-label="Status" className="w-auto" value={filters.status} onChange={e => go({ status: e.target.value })}>
          <option value="open">Inbox (not archived)</option><option value="NEW">Unread</option><option value="READ">Read</option><option value="ARCHIVED">Archived</option><option value="all">Everything</option>
        </Select>
        <Button asChild variant="outline" size="sm" className="ml-auto"><a href={exportHref}><Download />Export CSV</a></Button>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border bg-background p-2 text-sm">
          <span className="px-1">{selected.length} selected</span>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("READ")}><MailOpen />Mark read</Button>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("NEW")}><Mail />Mark unread</Button>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("ARCHIVED")}><Archive />Archive</Button>
        </div>
      )}

      <div className="rounded-lg border bg-background">
        <Table>
          <THead><tr>
            <Th className="w-10"><input type="checkbox" aria-label="Select all on this page" checked={allOn} onChange={() => setSelected(allOn ? [] : rows.map(r => r.id))} /></Th>
            <Th>From</Th><Th>Request</Th><Th>Received</Th><Th>Status</Th>
          </tr></THead>
          <TBody>
            {rows.length === 0 ? <tr><Td colSpan={5} className="py-10 text-center text-muted-foreground">No requests here.</Td></tr> : rows.map(r => (
              <Tr key={r.id} className={r.status === "NEW" ? "font-medium" : undefined}>
                <Td><input type="checkbox" aria-label={`Select ${r.name}`} checked={selected.includes(r.id)} onChange={() => setSelected(s => (s.includes(r.id) ? s.filter(x => x !== r.id) : [...s, r.id]))} /></Td>
                <Td><Link href={`/inbox/${r.id}`} className="hover:underline">{r.name}</Link><span className="block text-xs font-normal text-muted-foreground">{r.email} · {r.phone}</span></Td>
                <Td className="font-normal">{r.type === "CONSULTATION"
                  ? <>Consultation{r.preferredDate && <span className="block text-xs text-muted-foreground">{formatDay(r.preferredDate)}, {r.preferredTime}</span>}</>
                  : <>Inquiry<span className="block text-xs text-muted-foreground">{[r.service, r.country].filter(Boolean).join(" · ")}</span></>}</Td>
                <Td className="font-normal text-muted-foreground">{formatDateTime(r.createdAt)}</Td>
                <Td>{r.status === "NEW" ? <Badge variant="info">New</Badge> : r.status === "READ" ? <Badge variant="secondary">Read</Badge> : <Badge variant="outline">Archived</Badge>}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{total} request{total === 1 ? "" : "s"}</span>
        {pages > 1 && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={filters.page <= 1} onClick={() => go({ page: String(filters.page - 1) })}>Previous</Button>
            <span>Page {filters.page} of {pages}</span>
            <Button variant="outline" size="sm" disabled={filters.page >= pages} onClick={() => go({ page: String(filters.page + 1) })}>Next</Button>
          </div>
        )}
      </div>
    </div>
  );
}
